import { DEFAULT_WHAT_IF_PARAMS } from '../data/mockFinancialData';
import type {
  ConfirmedReceivable,
  FiscalProfile,
  MonthlyCashflowRecord,
  RecurringCommitment,
  WhatIfParams,
} from '../types/finance';
import { calculateTaxEstimate } from './financialEngine';

export interface SimulationChartPoint {
  month: string;
  kind: 'realized' | 'projected';
  income: number | null;
  expenses: number | null;
  baselineBalance: number | null;
  projectedBalance: number | null;
  p10: number | null;
  p90: number | null;
  confidenceRange: [number, number] | null;
  hasNegativeRisk: boolean;
}

export interface MonteCarloResult {
  points: SimulationChartPoint[];
  baselineEndBalance: number;
  simulatedEndBalance: number;
  endBalanceDelta: number;
  breachMonth: string | null;
  riskMonths: string[];
}

export interface MonteCarloInput {
  freeLiquidity: number;
  history: MonthlyCashflowRecord[];
  receivables: ConfirmedReceivable[];
  commitments: RecurringCommitment[];
  profile: FiscalProfile;
  whatIf: WhatIfParams;
  monthsAhead?: number;
  iterations?: number;
}

const MONTH_NAMES = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
];

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getBaseYearMonth(history: MonthlyCashflowRecord[]): { year: number; month: number } {
  const last = history[history.length - 1]?.month;
  if (last === 'Nov') return { year: 2026, month: 11 };
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

function getProjectedMonthLabel(
  base: { year: number; month: number },
  step: number
): { label: string; year: number; month: number } {
  const zeroBasedMonth = base.month - 1 + step;
  const year = base.year + Math.floor(zeroBasedMonth / 12);
  const monthIdx = ((zeroBasedMonth % 12) + 12) % 12;
  return {
    label: MONTH_NAMES[monthIdx],
    year,
    month: monthIdx + 1,
  };
}

function getReceivableAmountForMonth(
  receivables: ConfirmedReceivable[],
  targetYear: number,
  targetMonth: number
): number {
  let sum = 0;
  for (const r of receivables) {
    const parts = r.expectedDate.split('-');
    if (parts.length < 2) continue;
    const yr = Number(parts[0]);
    const mo = Number(parts[1]);
    if (yr === targetYear && mo === targetMonth) {
      sum += r.probability === 'confirmed' ? r.amount : r.amount * 0.7;
    }
  }
  return Math.round(sum);
}

function simulateSingleTrajectory(
  input: {
    freeLiquidity: number;
    history: MonthlyCashflowRecord[];
    receivables: ConfirmedReceivable[];
    commitments: RecurringCommitment[];
    profile: FiscalProfile;
    whatIf: WhatIfParams;
    monthsAhead: number;
    baseYM: { year: number; month: number };
  },
  sampleIncomeForStep?: (step: number) => { incomePJ: number; incomePF: number }
): number[] {
  const {
    freeLiquidity,
    history,
    receivables,
    commitments,
    profile,
    whatIf,
    monthsAhead,
    baseYM,
  } = input;

  const n = history.length;
  const avgIncomePJ =
    n > 0 ? history.reduce((acc, m) => acc + m.incomePJ, 0) / n : 0;
  const avgIncomePF =
    n > 0 ? history.reduce((acc, m) => acc + m.incomePF, 0) / n : 0;

  const commitmentsFixed = commitments
    .filter((c) => c.category === 'Fixos')
    .reduce((acc, c) => acc + c.amount, 0);
  const commitmentsVariable = commitments
    .filter((c) => c.category === 'Variáveis')
    .reduce((acc, c) => acc + c.amount, 0);

  const avgFixed =
    n > 0
      ? history.reduce((acc, m) => acc + m.fixedExpenses, 0) / n
      : commitmentsFixed;
  const avgVariable =
    n > 0
      ? history.reduce((acc, m) => acc + m.variableExpenses, 0) / n
      : commitmentsVariable;

  const balances: number[] = [];
  let running = freeLiquidity;

  for (let step = 1; step <= monthsAhead; step++) {
    const target = getProjectedMonthLabel(baseYM, step);
    const confirmedRec = getReceivableAmountForMonth(
      receivables,
      target.year,
      target.month
    );

    const sampled = sampleIncomeForStep
      ? sampleIncomeForStep(step)
      : { incomePJ: avgIncomePJ, incomePF: avgIncomePF };

    let grossPJ =
      confirmedRec > 0
        ? Math.max(confirmedRec, sampled.incomePJ * 0.65 + confirmedRec * 0.35)
        : sampled.incomePJ;
    let grossPF = sampled.incomePF;

    const incomeMult = Math.max(0, 1 + whatIf.incomeChangePercent / 100);
    grossPJ *= incomeMult;
    grossPF *= incomeMult;

    let extraExpense = 0;
    let extraInvestment = 0;
    let oneOffDelta = 0;
    let isSabbatical = false;

    for (const ev of whatIf.events) {
      if (step < ev.startMonth || step > ev.endMonth) continue;
      if (ev.kind === 'sabbatical') {
        isSabbatical = true;
      } else if (ev.kind === 'income_delta') {
        grossPJ += ev.monthlyAmount;
      } else if (ev.kind === 'expense_delta') {
        extraExpense += ev.monthlyAmount;
      } else if (ev.kind === 'investment_delta') {
        extraInvestment += ev.monthlyAmount;
      } else if (ev.kind === 'one_off' && step === ev.startMonth) {
        oneOffDelta += ev.monthlyAmount;
      }
    }

    if (isSabbatical) {
      grossPJ = 0;
      grossPF = 0;
    }

    grossPJ = Math.max(0, grossPJ);
    grossPF = Math.max(0, grossPF);

    const taxEst = calculateTaxEstimate(grossPJ, grossPF, 0, profile);
    const expenseMult = Math.max(0.4, 1 - whatIf.expenseCutPercent / 100);
    const outflow =
      (avgFixed + avgVariable) * expenseMult + extraExpense + taxEst.totalTax;

    const monthlyNet =
      grossPJ +
      grossPF -
      outflow +
      whatIf.monthlyContributionDelta +
      extraInvestment +
      oneOffDelta;

    running += monthlyNet;

    if (running > 0 && whatIf.monthlyYieldPercent > 0) {
      running = running * (1 + whatIf.monthlyYieldPercent / 100);
    }

    balances.push(Math.round(running));
  }

  return balances;
}

export function runMonteCarloProjection({
  freeLiquidity,
  history,
  receivables,
  commitments,
  profile,
  whatIf,
  monthsAhead = 6,
  iterations = 500,
}: MonteCarloInput): MonteCarloResult {
  const baseYM = getBaseYearMonth(history);
  const rng = mulberry32(42069);

  const avgFixed =
    history.length > 0
      ? history.reduce((acc, m) => acc + m.fixedExpenses, 0) / history.length
      : commitments
          .filter((c) => c.category === 'Fixos')
          .reduce((acc, c) => acc + c.amount, 0);
  const avgVariable =
    history.length > 0
      ? history.reduce((acc, m) => acc + m.variableExpenses, 0) / history.length
      : commitments
          .filter((c) => c.category === 'Variáveis')
          .reduce((acc, c) => acc + c.amount, 0);
  const safeMonthlyCost = Math.round(avgFixed + avgVariable * 0.75);

  const realizedPoints: SimulationChartPoint[] = history.map((m) => {
    const totalIncome = m.incomePJ + m.incomePF;
    const totalExpense = m.fixedExpenses + m.variableExpenses + m.taxReserve;
    return {
      month: m.month,
      kind: 'realized',
      income: totalIncome,
      expenses: totalExpense,
      baselineBalance: null,
      projectedBalance: null,
      p10: null,
      p90: null,
      confidenceRange: null,
      hasNegativeRisk: totalIncome < totalExpense,
    };
  });

  const baselinePath = simulateSingleTrajectory({
    freeLiquidity,
    history,
    receivables,
    commitments,
    profile,
    whatIf: { ...DEFAULT_WHAT_IF_PARAMS, monthlyYieldPercent: whatIf.monthlyYieldPercent },
    monthsAhead,
    baseYM,
  });

  const samplesByMonth: number[][] = Array.from({ length: monthsAhead }, () => []);

  for (let i = 0; i < iterations; i++) {
    const trajectory = simulateSingleTrajectory(
      {
        freeLiquidity,
        history,
        receivables,
        commitments,
        profile,
        whatIf,
        monthsAhead,
        baseYM,
      },
      () => {
        if (history.length === 0) {
          return { incomePJ: 0, incomePF: 0 };
        }
        const idx = Math.floor(rng() * history.length);
        const pick = history[idx];
        return { incomePJ: pick.incomePJ, incomePF: pick.incomePF };
      }
    );

    for (let stepIdx = 0; stepIdx < monthsAhead; stepIdx++) {
      samplesByMonth[stepIdx].push(trajectory[stepIdx]);
    }
  }

  let breachMonth: string | null = null;
  const riskMonths: string[] = [];

  const projectedPoints: SimulationChartPoint[] = samplesByMonth.map(
    (samples, stepIdx) => {
      const sorted = [...samples].sort((a, b) => a - b);
      const p10 = sorted[Math.floor(sorted.length * 0.1)];
      const p50 = sorted[Math.floor(sorted.length * 0.5)];
      const p90 = sorted[Math.floor(sorted.length * 0.9)];
      const { label } = getProjectedMonthLabel(baseYM, stepIdx + 1);

      const minSafeThreshold = Math.max(0, safeMonthlyCost * 1.5);
      const hasNegativeRisk = p10 < 0 || p50 < minSafeThreshold;

      if (hasNegativeRisk) {
        riskMonths.push(label);
        if (!breachMonth) {
          breachMonth = label;
        }
      }

      return {
        month: label,
        kind: 'projected',
        income: null,
        expenses: null,
        baselineBalance: baselinePath[stepIdx],
        projectedBalance: p50,
        p10,
        p90,
        confidenceRange: [p10, p90],
        hasNegativeRisk,
      };
    }
  );

  const baselineEndBalance = baselinePath[baselinePath.length - 1] ?? freeLiquidity;
  const simulatedEndBalance =
    projectedPoints[projectedPoints.length - 1]?.projectedBalance ?? freeLiquidity;

  return {
    points: [...realizedPoints, ...projectedPoints],
    baselineEndBalance,
    simulatedEndBalance,
    endBalanceDelta: simulatedEndBalance - baselineEndBalance,
    breachMonth,
    riskMonths,
  };
}
