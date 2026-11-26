export type AccountScope = 'all' | 'pj' | 'pf';

export interface MonthlyCashflowRecord {
  month: string;
  incomePJ: number;
  incomePF: number;
  fixedExpenses: number;
  variableExpenses: number;
  investments: number;
  taxReserve: number;
}

export interface TransactionItem {
  id: string;
  date: string;
  description: string;
  scope: 'pj' | 'pf';
  category: 'Receita' | 'Fixos' | 'Variáveis' | 'Investimentos' | 'Impostos';
  amount: number;
  autoClassified: boolean;
}

export const INITIAL_LIQUID_NET_WORTH = 68400; // R$ 68.400 reserva líquida consolidada
export const INITIAL_TAX_LOCKBOX = 7850; // R$ 7.850 retidos para DAS/IRPF

export const HISTORICAL_CASHFLOW: MonthlyCashflowRecord[] = [
  {
    month: 'Jun',
    incomePJ: 16200,
    incomePF: 800,
    fixedExpenses: 5200,
    variableExpenses: 3100,
    investments: 2800,
    taxReserve: 2100,
  },
  {
    month: 'Jul',
    incomePJ: 11400,
    incomePF: 600,
    fixedExpenses: 5300,
    variableExpenses: 3450,
    investments: 1500,
    taxReserve: 1480,
  },
  {
    month: 'Ago',
    incomePJ: 19800,
    incomePF: 950,
    fixedExpenses: 5400,
    variableExpenses: 2900,
    investments: 4200,
    taxReserve: 2570,
  },
  {
    month: 'Set',
    incomePJ: 9600,
    incomePF: 500,
    fixedExpenses: 5350,
    variableExpenses: 3800,
    investments: 900,
    taxReserve: 1240,
  },
  {
    month: 'Out',
    incomePJ: 14900,
    incomePF: 700,
    fixedExpenses: 5400,
    variableExpenses: 3250,
    investments: 2500,
    taxReserve: 1930,
  },
  {
    month: 'Nov',
    incomePJ: 17400,
    incomePF: 850,
    fixedExpenses: 5450,
    variableExpenses: 3680,
    investments: 3100,
    taxReserve: 2260,
  },
];

export const RECENT_TRANSACTIONS: TransactionItem[] = [
  {
    id: 'tx-1',
    date: '25 Nov',
    description: 'NF-e #418 — Consultoria UX Fintech',
    scope: 'pj',
    category: 'Receita',
    amount: 9200,
    autoClassified: true,
  },
  {
    id: 'tx-2',
    date: '24 Nov',
    description: 'Lockbox Tributário Automático (13% Simples)',
    scope: 'pj',
    category: 'Impostos',
    amount: -1196,
    autoClassified: true,
  },
  {
    id: 'tx-3',
    date: '22 Nov',
    description: 'Aluguel Studio + Condomínio',
    scope: 'pf',
    category: 'Fixos',
    amount: -3200,
    autoClassified: true,
  },
  {
    id: 'tx-4',
    date: '20 Nov',
    description: 'Aporte Tesouro Selic + ETF IVVB11',
    scope: 'pf',
    category: 'Investimentos',
    amount: -3100,
    autoClassified: true,
  },
  {
    id: 'tx-5',
    date: '18 Nov',
    description: 'AWS + Figma + Licença Adobe CC',
    scope: 'pj',
    category: 'Fixos',
    amount: -680,
    autoClassified: true,
  },
  {
    id: 'tx-6',
    date: '15 Nov',
    description: 'Jantar Clientes + Uber Aeroporto',
    scope: 'pj',
    category: 'Variáveis',
    amount: -490,
    autoClassified: true,
  },
  {
    id: 'tx-7',
    date: '12 Nov',
    description: 'Supermercado & Delivery Semanal',
    scope: 'pf',
    category: 'Variáveis',
    amount: -1420,
    autoClassified: true,
  },
];
