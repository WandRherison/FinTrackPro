export type TaxRegime = 'pf_autonomo' | 'mei' | 'simples_nacional';
export type AccountScope = 'all' | 'pj' | 'pf';
export type EntityScope = 'pj' | 'pf';
export type LiquidityClass = 'immediate' | 'short' | 'illiquid';
export type AccountType = 'checking' | 'savings' | 'investment' | 'credit_card';
export type TransactionCategory =
  | 'Receita'
  | 'Fixos'
  | 'Variáveis'
  | 'Investimentos'
  | 'Impostos'
  | 'Transferência';
export type RunwayMode = 'normal' | 'survival';

export interface FiscalProfile {
  regime: TaxRegime;
  simplesRatePercent: number;
  meiMonthlyDas: number;
  meiAnnualLimit: number;
  factorREnabled: boolean;
  conservatismK: number;
  targetRunwayMonths: number;
  targets: {
    fixed: number;
    variable: number;
    investments: number;
  };
}

export interface BankAccount {
  id: string;
  name: string;
  institution: string;
  scope: EntityScope;
  type: AccountType;
  liquidity: LiquidityClass;
  balance: number;
  creditLimit?: number;
  closingDay?: number;
  dueDay?: number;
  currentInvoice?: number;
}

export interface Transaction {
  id: string;
  date: string;
  description: string;
  accountId: string;
  scope: EntityScope;
  category: TransactionCategory;
  amount: number;
  isInternalTransfer: boolean;
  needsReview: boolean;
  autoClassified: boolean;
  dedupHash: string;
}

export interface ConfirmedReceivable {
  id: string;
  clientName: string;
  description: string;
  expectedDate: string;
  amount: number;
  scope: EntityScope;
  probability: 'confirmed' | 'likely';
}

export interface RecurringCommitment {
  id: string;
  name: string;
  amount: number;
  scope: EntityScope;
  category: 'Fixos' | 'Variáveis' | 'Investimentos';
  dayOfMonth: number;
}

export interface MonthlyCashflowRecord {
  month: string;
  incomePJ: number;
  incomePF: number;
  fixedExpenses: number;
  variableExpenses: number;
  investments: number;
  taxReserve: number;
}

export type ScenarioEventKind =
  | 'income_delta'
  | 'expense_delta'
  | 'investment_delta'
  | 'one_off'
  | 'sabbatical';

export interface ScenarioEvent {
  id: string;
  label: string;
  kind: ScenarioEventKind;
  monthlyAmount: number;
  startMonth: number;
  endMonth: number;
}

export interface WhatIfParams {
  monthlyContributionDelta: number;
  incomeChangePercent: number;
  expenseCutPercent: number;
  monthlyYieldPercent: number;
  events: ScenarioEvent[];
}

export interface SavedScenario {
  id: string;
  name: string;
  params: WhatIfParams;
}

export interface FinanceWorkspaceState {
  mode: 'demo' | 'personal';
  onboardingCompleted: boolean;
  fiscalProfile: FiscalProfile;
  accounts: BankAccount[];
  transactions: Transaction[];
  receivables: ConfirmedReceivable[];
  commitments: RecurringCommitment[];
  historicalMonths: MonthlyCashflowRecord[];
  savedScenarios: SavedScenario[];
}
