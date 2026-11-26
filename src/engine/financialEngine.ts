import type { MonthlyCashflowRecord } from '../data/mockFinancialData';

export interface WhatIfParams {
  monthlyContributionDelta: number; // e.g., +500
  incomeChangePercent: number; // e.g., -20%
  expenseCutPercent: number; // e.g., 10%
}

export interface RunwayResult {
  months: number;
  days: number;
  safeMonthlyCost: number;
  guiltFreeSpend: number;
  status: 'safe' | 'caution' | 'hazard';
}

export interface CashflowChartPoint {
  month: string;
  kind: 'realized' | 'projected';
  income: number | null;
  expenses: number | null;
  projectedBalance: number | null;
  confidenceLow: number | null;
  confidenceHigh: number | null;
  confidenceRange: [number, number] | null;
  hasNegativeRisk: boolean;
}

export interface EfficiencyCategory {
  id: 'fixed' | 'variable' | 'investments';
  label: string;
  actualAmount: number;
  actualPercent: number;
  targetPercent: number;
  historicalCeilingPercent: number;
  exceedsCeiling: boolean;
}

const PROJECTED_MONTHS = ['Dez', 'Jan', 'Fev', 'Mar', 'Abr', 'Mai'];

export function formatBRL(value: number, showDecimals = false): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  });
}

export function calculateRunway(
  liquidNetWorth: number,
  history: MonthlyCashflowRecord[],
  params: WhatIfParams
): RunwayResult {
  const avgFixed =
    history.reduce((acc, m) => acc + m.fixedExpenses, 0) / history.length;
  const avgVariable =
    history.reduce((acc, m) => acc + m.variableExpenses, 0) / history.length;

  const expenseMultiplier = Math.max(0.4, 1 - params.expenseCutPercent / 100);
  const safeMonthlyCost = Math.round((avgFixed + avgVariable * 0.75) * expenseMultiplier);

  const rawMonths = safeMonthlyCost > 0 ? liquidNetWorth / safeMonthlyCost : 0;
  const months = Number(rawMonths.toFixed(1));
  const days = Math.round(rawMonths * 30);

  const avgIncome =
    history.reduce((acc, m) => acc + m.incomePJ + m.incomePF, 0) / history.length;
  const adjustedIncome = avgIncome * (1 + params.incomeChangePercent / 100);
  const avgTax =
    history.reduce((acc, m) => acc + m.taxReserve, 0) / history.length;
  const baseInvestments =
    history.reduce((acc, m) => acc + m.investments, 0) / history.length;

  const guiltFreeSpend = Math.max(
    0,
    Math.round(
      adjustedIncome -
        avgTax -
        avgFixed * expenseMultiplier -
        (baseInvestments + params.monthlyContributionDelta)
    )
  );

  let status: RunwayResult['status'] = 'safe';
  if (days < 90) status = 'hazard';
  else if (days < 180) status = 'caution';

  return {
    months,
    days,
    safeMonthlyCost,
    guiltFreeSpend,
    status,
  };
}

export function generateCashflowProjection(
  liquidNetWorth: number,
  history: MonthlyCashflowRecord[],
  params: WhatIfParams
): CashflowChartPoint[] {
  const incomes = history.map((m) => m.incomePJ + m.incomePF);
  const avgIncome = incomes.reduce((a, b) => a + b, 0) / incomes.length;

  const variance =
    incomes.reduce((acc, val) => acc + Math.pow(val - avgIncome, 2), 0) /
    incomes.length;
  const stdDev = Math.sqrt(variance);

  const avgOutflow =
    history.reduce(
      (acc, m) => acc + m.fixedExpenses + m.variableExpenses + m.taxReserve,
      0
    ) / history.length;

  const realizedPoints: CashflowChartPoint[] = history.map((m) => {
    const totalIncome = m.incomePJ + m.incomePF;
    const totalExpense = m.fixedExpenses + m.variableExpenses + m.taxReserve;
    return {
      month: m.month,
      kind: 'realized',
      income: totalIncome,
      expenses: totalExpense,
      projectedBalance: null,
      confidenceLow: null,
      confidenceHigh: null,
      confidenceRange: null,
      hasNegativeRisk: totalIncome < totalExpense,
    };
  });

  const adjustedIncome = avgIncome * (1 + params.incomeChangePercent / 100);
  const adjustedOutflow =
    avgOutflow * Math.max(0.4, 1 - params.expenseCutPercent / 100) +
    params.monthlyContributionDelta;

  const monthlyNetDelta = adjustedIncome - adjustedOutflow;
  let runningBalance = liquidNetWorth;

  const projectedPoints: CashflowChartPoint[] = PROJECTED_MONTHS.map(
    (month, index) => {
      const step = index + 1;
      runningBalance = Math.round(runningBalance + monthlyNetDelta);
      // Uncertainty widens over time based on income stdDev
      const uncertainty = Math.round(stdDev * 0.45 * Math.sqrt(step));
      const low = Math.round(runningBalance - uncertainty);
      const high = Math.round(runningBalance + uncertainty);

      return {
        month,
        kind: 'projected',
        income: null,
        expenses: null,
        projectedBalance: runningBalance,
        confidenceLow: low,
        confidenceHigh: high,
        confidenceRange: [low, high],
        hasNegativeRisk: low < 15000 || monthlyNetDelta < 0,
      };
    }
  );

  return [...realizedPoints, ...projectedPoints];
}

export function calculateEfficiencyMatrix(
  latest: MonthlyCashflowRecord,
  params: WhatIfParams
): EfficiencyCategory[] {
  const adjustedFixed = Math.round(
    latest.fixedExpenses * Math.max(0.4, 1 - params.expenseCutPercent / 100)
  );
  const adjustedVariable = Math.round(
    latest.variableExpenses * Math.max(0.4, 1 - params.expenseCutPercent / 100)
  );
  const adjustedInvestments = Math.max(
    0,
    Math.round(latest.investments + params.monthlyContributionDelta)
  );

  const totalAllocated = adjustedFixed + adjustedVariable + adjustedInvestments;
  const safeTotal = totalAllocated > 0 ? totalAllocated : 1;

  const fixedPct = Math.round((adjustedFixed / safeTotal) * 100);
  const variablePct = Math.round((adjustedVariable / safeTotal) * 100);
  const investPct = Math.max(0, 100 - fixedPct - variablePct);

  return [
    {
      id: 'fixed',
      label: 'Custos Fixos (Essenciais + PJ)',
      actualAmount: adjustedFixed,
      actualPercent: fixedPct,
      targetPercent: 50,
      historicalCeilingPercent: 54,
      exceedsCeiling: fixedPct > 54,
    },
    {
      id: 'variable',
      label: 'Variáveis & Estilo de Vida',
      actualAmount: adjustedVariable,
      actualPercent: variablePct,
      targetPercent: 30,
      historicalCeilingPercent: 32,
      exceedsCeiling: variablePct > 32,
    },
    {
      id: 'investments',
      label: 'Investimentos & Reserva',
      actualAmount: adjustedInvestments,
      actualPercent: investPct,
      targetPercent: 20,
      historicalCeilingPercent: 18, // minimum healthy floor for investments
      exceedsCeiling: investPct < 18,
    },
  ];
}
