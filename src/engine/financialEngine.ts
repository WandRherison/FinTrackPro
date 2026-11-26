import type {
  BankAccount,
  FiscalProfile,
  MonthlyCashflowRecord,
  RecurringCommitment,
  RunwayMode,
  Transaction,
  WhatIfParams,
} from '../types/finance';

export interface TaxEstimate {
  totalTax: number;
  taxLockboxAmount: number;
  effectiveRatePercent: number;
  meiLimitUtilizationPercent: number;
  factorRProLabore: number;
  alerts: string[];
}

export interface LiquiditySummary {
  immediatePF: number;
  immediatePJ: number;
  shortTermInvestments: number;
  illiquidAssets: number;
  creditCardInvoiceTotal: number;
  freeLiquidity: number;
  totalNetWorth: number;
}

export interface EqualizedProLaboreResult {
  meanNetIncome: number;
  stdDev: number;
  volatilityPercent: number;
  safeProLabore: number;
  bufferSuggestion: number;
}

export interface RunwayResult {
  months: number;
  days: number;
  safeMonthlyCost: number;
  guiltFreeSpend: number;
  status: 'safe' | 'caution' | 'hazard';
  taxEstimate: TaxEstimate;
  liquidity: LiquiditySummary;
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

export function formatBRL(value: number, showDecimals = false): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  });
}

export function calculateTaxEstimate(
  monthlyGrossPJ: number,
  monthlyGrossPF: number,
  deductiblePF: number,
  profile: FiscalProfile
): TaxEstimate {
  const alerts: string[] = [];
  let totalTax = 0;
  let meiLimitUtilizationPercent = 0;
  let factorRProLabore = 0;

  if (profile.regime === 'mei') {
    totalTax = Math.round(profile.meiMonthlyDas);
    const projectedAnnualPJ = monthlyGrossPJ * 12;
    meiLimitUtilizationPercent =
      profile.meiAnnualLimit > 0
        ? Math.round((projectedAnnualPJ / profile.meiAnnualLimit) * 100)
        : 0;
    if (meiLimitUtilizationPercent >= 80) {
      alerts.push(
        `Faturamento anualizado atingiu ${meiLimitUtilizationPercent}% do teto MEI (${formatBRL(profile.meiAnnualLimit)}).`
      );
    }
  } else if (profile.regime === 'simples_nacional') {
    const simplesTax = Math.round(monthlyGrossPJ * (profile.simplesRatePercent / 100));
    factorRProLabore = profile.factorREnabled ? Math.round(monthlyGrossPJ * 0.28) : 0;
    const inssProLabore = profile.factorREnabled ? Math.round(factorRProLabore * 0.11) : 0;
    totalTax = simplesTax + inssProLabore;
    if (profile.factorREnabled && monthlyGrossPJ > 0) {
      alerts.push(
        `Fator R ativo: mantenha pró-labore de ${formatBRL(factorRProLabore)}/mês para preservar alíquota do Anexo III.`
      );
    }
  } else {
    const taxableBase = Math.max(0, monthlyGrossPF - deductiblePF);
    let rawIrpf = 0;
    if (taxableBase <= 2259.2) {
      rawIrpf = 0;
    } else if (taxableBase <= 2826.65) {
      rawIrpf = taxableBase * 0.075 - 169.44;
    } else if (taxableBase <= 3751.05) {
      rawIrpf = taxableBase * 0.15 - 381.44;
    } else if (taxableBase <= 4664.68) {
      rawIrpf = taxableBase * 0.225 - 662.77;
    } else {
      rawIrpf = taxableBase * 0.275 - 896.0;
    }
    const irpf = Math.max(0, Math.round(rawIrpf));
    const inssAutonomo = Math.min(1557, Math.round(monthlyGrossPF * 0.2));
    totalTax = irpf + inssAutonomo;
    if (irpf > 0) {
      alerts.push(
        `Carnê-Leão: provisionar ${formatBRL(irpf)} de IRPF + ${formatBRL(inssAutonomo)} de INSS.`
      );
    }
  }

  const taxLockboxAmount = Math.max(0, totalTax);
  const totalGross = monthlyGrossPJ + monthlyGrossPF;
  const effectiveRatePercent =
    totalGross > 0 ? Number(((totalTax / totalGross) * 100).toFixed(1)) : 0;

  return {
    totalTax,
    taxLockboxAmount,
    effectiveRatePercent,
    meiLimitUtilizationPercent,
    factorRProLabore,
    alerts,
  };
}

export function calculateLiquiditySummary(
  accounts: BankAccount[],
  taxLockbox: number,
  pendingPJFixed: number
): LiquiditySummary {
  let immediatePF = 0;
  let immediatePJ = 0;
  let shortTermInvestments = 0;
  let illiquidAssets = 0;
  let creditCardInvoiceTotal = 0;

  for (const acc of accounts) {
    if (acc.type === 'credit_card') {
      const invoice = acc.currentInvoice ?? Math.abs(Math.min(0, acc.balance));
      creditCardInvoiceTotal += invoice;
      continue;
    }

    if (acc.liquidity === 'immediate') {
      if (acc.scope === 'pj') immediatePJ += acc.balance;
      else immediatePF += acc.balance;
    } else if (acc.liquidity === 'short') {
      shortTermInvestments += acc.balance;
    } else {
      illiquidAssets += acc.balance;
    }
  }

  const freePJ = Math.max(0, immediatePJ - taxLockbox - pendingPJFixed);
  const freeLiquidity = Math.max(0, immediatePF + freePJ);
  const totalNetWorth =
    immediatePF +
    immediatePJ +
    shortTermInvestments +
    illiquidAssets -
    creditCardInvoiceTotal;

  return {
    immediatePF,
    immediatePJ,
    shortTermInvestments,
    illiquidAssets,
    creditCardInvoiceTotal,
    freeLiquidity,
    totalNetWorth,
  };
}

export function calculateEqualizedProLabore(
  history: MonthlyCashflowRecord[],
  profile: FiscalProfile
): EqualizedProLaboreResult {
  if (history.length === 0) {
    return {
      meanNetIncome: 0,
      stdDev: 0,
      volatilityPercent: 0,
      safeProLabore: 0,
      bufferSuggestion: 0,
    };
  }

  const netIncomes = history.map((m) => m.incomePJ + m.incomePF - m.taxReserve);
  const meanNetIncome = Math.round(
    netIncomes.reduce((acc, v) => acc + v, 0) / netIncomes.length
  );

  const variance =
    netIncomes.reduce((acc, v) => acc + Math.pow(v - meanNetIncome, 2), 0) /
    netIncomes.length;
  const stdDev = Math.round(Math.sqrt(variance));
  const volatilityPercent =
    meanNetIncome > 0 ? Math.round((stdDev / meanNetIncome) * 100) : 0;

  const avgFixed = Math.round(
    history.reduce((acc, m) => acc + m.fixedExpenses, 0) / history.length
  );

  const safeProLabore = Math.max(
    avgFixed,
    Math.round(meanNetIncome - profile.conservatismK * stdDev)
  );
  const bufferSuggestion = Math.max(0, meanNetIncome - safeProLabore);

  return {
    meanNetIncome,
    stdDev,
    volatilityPercent,
    safeProLabore,
    bufferSuggestion,
  };
}

export function calculateRunway(
  accounts: BankAccount[],
  history: MonthlyCashflowRecord[],
  commitments: RecurringCommitment[],
  profile: FiscalProfile,
  params: WhatIfParams,
  runwayMode: RunwayMode = 'normal'
): RunwayResult {
  const n = history.length;

  const commitmentsFixed = commitments
    .filter((c) => c.category === 'Fixos')
    .reduce((acc, c) => acc + c.amount, 0);
  const commitmentsVariable = commitments
    .filter((c) => c.category === 'Variáveis')
    .reduce((acc, c) => acc + c.amount, 0);
  const commitmentsInvest = commitments
    .filter((c) => c.category === 'Investimentos')
    .reduce((acc, c) => acc + c.amount, 0);

  const pendingPJFixed = commitments
    .filter((c) => c.scope === 'pj' && c.category === 'Fixos')
    .reduce((acc, c) => acc + c.amount, 0);

  const avgIncomePJ =
    n > 0 ? history.reduce((acc, m) => acc + m.incomePJ, 0) / n : 0;
  const avgIncomePF =
    n > 0 ? history.reduce((acc, m) => acc + m.incomePF, 0) / n : 0;
  const avgFixed =
    n > 0
      ? history.reduce((acc, m) => acc + m.fixedExpenses, 0) / n
      : commitmentsFixed;
  const avgVariable =
    n > 0
      ? history.reduce((acc, m) => acc + m.variableExpenses, 0) / n
      : commitmentsVariable;
  const avgInvestments =
    n > 0
      ? history.reduce((acc, m) => acc + m.investments, 0) / n
      : commitmentsInvest;

  const incomeMultiplier = Math.max(0, 1 + params.incomeChangePercent / 100);
  const adjustedIncomePJ = avgIncomePJ * incomeMultiplier;
  const adjustedIncomePF = avgIncomePF * incomeMultiplier;

  const taxEstimate = calculateTaxEstimate(
    adjustedIncomePJ,
    adjustedIncomePF,
    0,
    profile
  );

  const liquidity = calculateLiquiditySummary(
    accounts,
    taxEstimate.taxLockboxAmount,
    pendingPJFixed
  );

  const alpha = runwayMode === 'survival' ? 0.35 : 1.0;
  const expenseMultiplier = Math.max(0.4, 1 - params.expenseCutPercent / 100);
  const safeMonthlyCost = Math.round(
    (avgFixed + avgVariable * alpha) * expenseMultiplier
  );

  const rawMonths =
    safeMonthlyCost > 0 ? liquidity.freeLiquidity / safeMonthlyCost : 0;
  const months = Number(rawMonths.toFixed(1));
  const days = Math.round(rawMonths * 30);

  const adjustedTotalIncome = adjustedIncomePJ + adjustedIncomePF;
  const guiltFreeSpend = Math.max(
    0,
    Math.round(
      adjustedTotalIncome -
        taxEstimate.taxLockboxAmount -
        avgFixed * expenseMultiplier -
        liquidity.creditCardInvoiceTotal -
        Math.max(0, avgInvestments + params.monthlyContributionDelta)
    )
  );

  let status: RunwayResult['status'] = 'safe';
  if (months < profile.targetRunwayMonths * 0.5) {
    status = 'hazard';
  } else if (months < profile.targetRunwayMonths) {
    status = 'caution';
  }

  return {
    months,
    days,
    safeMonthlyCost,
    guiltFreeSpend,
    status,
    taxEstimate,
    liquidity,
  };
}

export function calculateEfficiencyMatrix(
  transactions: Transaction[],
  history: MonthlyCashflowRecord[],
  profile: FiscalProfile,
  params: WhatIfParams
): EfficiencyCategory[] {
  let rawFixed = 0;
  let rawVariable = 0;
  let rawInvestments = 0;

  for (const tx of transactions) {
    if (tx.isInternalTransfer || tx.category === 'Transferência') continue;
    const absAmount = Math.abs(tx.amount);
    if (tx.category === 'Fixos' && tx.amount < 0) rawFixed += absAmount;
    else if (tx.category === 'Variáveis' && tx.amount < 0) rawVariable += absAmount;
    else if (tx.category === 'Investimentos') rawInvestments += absAmount;
  }

  if (rawFixed === 0 && rawVariable === 0 && rawInvestments === 0 && history.length > 0) {
    const latest = history[history.length - 1];
    rawFixed = latest.fixedExpenses;
    rawVariable = latest.variableExpenses;
    rawInvestments = latest.investments;
  }

  const expenseMultiplier = Math.max(0.4, 1 - params.expenseCutPercent / 100);
  const adjustedFixed = Math.round(rawFixed * expenseMultiplier);
  const adjustedVariable = Math.round(rawVariable * expenseMultiplier);
  const adjustedInvestments = Math.max(
    0,
    Math.round(rawInvestments + params.monthlyContributionDelta)
  );

  const totalAllocated = adjustedFixed + adjustedVariable + adjustedInvestments;
  const safeTotal = totalAllocated > 0 ? totalAllocated : 1;

  const fixedPct =
    totalAllocated > 0 ? Math.round((adjustedFixed / safeTotal) * 100) : 0;
  const variablePct =
    totalAllocated > 0 ? Math.round((adjustedVariable / safeTotal) * 100) : 0;
  const investPct =
    totalAllocated > 0 ? Math.max(0, 100 - fixedPct - variablePct) : 0;

  const fixedCeiling = profile.targets.fixed + 4;
  const variableCeiling = profile.targets.variable + 2;
  const investFloor = Math.max(0, profile.targets.investments - 2);

  return [
    {
      id: 'fixed',
      label: 'Custos Fixos (Essenciais + PJ)',
      actualAmount: adjustedFixed,
      actualPercent: fixedPct,
      targetPercent: profile.targets.fixed,
      historicalCeilingPercent: fixedCeiling,
      exceedsCeiling: totalAllocated > 0 && fixedPct > fixedCeiling,
    },
    {
      id: 'variable',
      label: 'Variáveis & Estilo de Vida',
      actualAmount: adjustedVariable,
      actualPercent: variablePct,
      targetPercent: profile.targets.variable,
      historicalCeilingPercent: variableCeiling,
      exceedsCeiling: totalAllocated > 0 && variablePct > variableCeiling,
    },
    {
      id: 'investments',
      label: 'Investimentos & Reserva',
      actualAmount: adjustedInvestments,
      actualPercent: investPct,
      targetPercent: profile.targets.investments,
      historicalCeilingPercent: investFloor,
      exceedsCeiling: totalAllocated > 0 && investPct < investFloor,
    },
  ];
}
