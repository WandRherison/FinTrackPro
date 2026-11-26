import { useCallback, useEffect, useState } from 'react';
import {
  createPersonalStarterState,
  DEMO_WORKSPACE_STATE,
} from '../data/mockFinancialData';
import { calculateTaxEstimate } from '../engine/financialEngine';
import type {
  BankAccount,
  ConfirmedReceivable,
  FinanceWorkspaceState,
  FiscalProfile,
  MonthlyCashflowRecord,
  RecurringCommitment,
  SavedScenario,
  Transaction,
  WhatIfParams,
} from '../types/finance';

const STORAGE_MODE_KEY = 'fintrackpro_mode_v2';
const STORAGE_DEMO_KEY = 'fintrackpro_demo_v2';
const STORAGE_PERSONAL_KEY = 'fintrackpro_personal_v2';

const SHORT_MONTHS = [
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

function safeReadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors cleanly
  }
}

function rebuildPersonalHistory(
  transactions: Transaction[],
  profile: FiscalProfile
): MonthlyCashflowRecord[] {
  if (transactions.length === 0) return [];

  const byMonth = new Map<
    string,
    {
      incomePJ: number;
      incomePF: number;
      fixedExpenses: number;
      variableExpenses: number;
      investments: number;
      explicitTaxes: number;
    }
  >();

  for (const tx of transactions) {
    if (tx.isInternalTransfer || tx.category === 'Transferência') continue;
    const ym = tx.date.slice(0, 7); // YYYY-MM
    const current = byMonth.get(ym) ?? {
      incomePJ: 0,
      incomePF: 0,
      fixedExpenses: 0,
      variableExpenses: 0,
      investments: 0,
      explicitTaxes: 0,
    };

    if (tx.category === 'Receita' && tx.amount > 0) {
      if (tx.scope === 'pj') current.incomePJ += tx.amount;
      else current.incomePF += tx.amount;
    } else if (tx.category === 'Fixos' && tx.amount < 0) {
      current.fixedExpenses += Math.abs(tx.amount);
    } else if (tx.category === 'Variáveis' && tx.amount < 0) {
      current.variableExpenses += Math.abs(tx.amount);
    } else if (tx.category === 'Investimentos') {
      current.investments += Math.abs(tx.amount);
    } else if (tx.category === 'Impostos' && tx.amount < 0) {
      current.explicitTaxes += Math.abs(tx.amount);
    }

    byMonth.set(ym, current);
  }

  return Array.from(byMonth.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-6)
    .map(([ym, bucket]) => {
      const monthNumber = Number(ym.split('-')[1]) || 1;
      const label = SHORT_MONTHS[(monthNumber - 1) % 12] ?? ym;
      const taxReserve =
        bucket.explicitTaxes > 0
          ? Math.round(bucket.explicitTaxes)
          : calculateTaxEstimate(bucket.incomePJ, bucket.incomePF, 0, profile)
              .totalTax;

      return {
        month: label,
        incomePJ: Math.round(bucket.incomePJ),
        incomePF: Math.round(bucket.incomePF),
        fixedExpenses: Math.round(bucket.fixedExpenses),
        variableExpenses: Math.round(bucket.variableExpenses),
        investments: Math.round(bucket.investments),
        taxReserve,
      };
    });
}

export function useFinanceStore() {
  const [mode, setMode] = useState<'demo' | 'personal'>(() =>
    safeReadStorage<'demo' | 'personal'>(STORAGE_MODE_KEY, 'demo')
  );

  const [demoState, setDemoState] = useState<FinanceWorkspaceState>(() =>
    safeReadStorage<FinanceWorkspaceState>(STORAGE_DEMO_KEY, DEMO_WORKSPACE_STATE)
  );

  const [personalState, setPersonalState] = useState<FinanceWorkspaceState>(() =>
    safeReadStorage<FinanceWorkspaceState>(
      STORAGE_PERSONAL_KEY,
      createPersonalStarterState()
    )
  );

  useEffect(() => {
    safeWriteStorage(STORAGE_MODE_KEY, mode);
  }, [mode]);

  useEffect(() => {
    safeWriteStorage(STORAGE_DEMO_KEY, demoState);
  }, [demoState]);

  useEffect(() => {
    safeWriteStorage(STORAGE_PERSONAL_KEY, personalState);
  }, [personalState]);

  const state = mode === 'demo' ? demoState : personalState;

  const updateActiveState = useCallback(
    (updater: (prev: FinanceWorkspaceState) => FinanceWorkspaceState) => {
      if (mode === 'demo') {
        setDemoState((prev) => updater(prev));
      } else {
        setPersonalState((prev) => {
          const next = updater(prev);
          return {
            ...next,
            historicalMonths:
              next.transactions.length > 0
                ? rebuildPersonalHistory(next.transactions, next.fiscalProfile)
                : next.historicalMonths,
          };
        });
      }
    },
    [mode]
  );

  const switchMode = useCallback((nextMode: 'demo' | 'personal') => {
    setMode(nextMode);
  }, []);

  const resetDemo = useCallback(() => {
    setDemoState(DEMO_WORKSPACE_STATE);
  }, []);

  const completeOnboarding = useCallback(
    (payload: {
      fiscalProfile: FiscalProfile;
      accounts?: BankAccount[];
      commitments?: RecurringCommitment[];
      receivables?: ConfirmedReceivable[];
    }) => {
      updateActiveState((prev) => ({
        ...prev,
        onboardingCompleted: true,
        fiscalProfile: payload.fiscalProfile,
        accounts: payload.accounts ?? prev.accounts,
        commitments: payload.commitments ?? prev.commitments,
        receivables: payload.receivables ?? prev.receivables,
      }));
    },
    [updateActiveState]
  );

  const updateFiscalProfile = useCallback(
    (patch: Partial<FiscalProfile>) => {
      updateActiveState((prev) => ({
        ...prev,
        fiscalProfile: {
          ...prev.fiscalProfile,
          ...patch,
          targets: {
            ...prev.fiscalProfile.targets,
            ...patch.targets,
          },
        },
      }));
    },
    [updateActiveState]
  );

  const addAccount = useCallback(
    (account: Omit<BankAccount, 'id'>) => {
      const id = `acc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      updateActiveState((prev) => ({
        ...prev,
        accounts: [...prev.accounts, { ...account, id }],
      }));
    },
    [updateActiveState]
  );

  const updateAccount = useCallback(
    (id: string, patch: Partial<BankAccount>) => {
      updateActiveState((prev) => ({
        ...prev,
        accounts: prev.accounts.map((a) => (a.id === id ? { ...a, ...patch } : a)),
      }));
    },
    [updateActiveState]
  );

  const deleteAccount = useCallback(
    (id: string) => {
      updateActiveState((prev) => ({
        ...prev,
        accounts: prev.accounts.filter((a) => a.id !== id),
      }));
    },
    [updateActiveState]
  );

  const addTransaction = useCallback(
    (tx: Omit<Transaction, 'id'>) => {
      const id = `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      updateActiveState((prev) => ({
        ...prev,
        transactions: [{ ...tx, id }, ...prev.transactions],
      }));
    },
    [updateActiveState]
  );

  const updateTransaction = useCallback(
    (id: string, patch: Partial<Transaction>) => {
      updateActiveState((prev) => ({
        ...prev,
        transactions: prev.transactions.map((t) =>
          t.id === id ? { ...t, ...patch } : t
        ),
      }));
    },
    [updateActiveState]
  );

  const deleteTransaction = useCallback(
    (id: string) => {
      updateActiveState((prev) => ({
        ...prev,
        transactions: prev.transactions.filter((t) => t.id !== id),
      }));
    },
    [updateActiveState]
  );

  const importTransactions = useCallback(
    (newTransactions: Transaction[]) => {
      if (newTransactions.length === 0) return;
      updateActiveState((prev) => {
        const existingHashes = new Set(prev.transactions.map((t) => t.dedupHash));
        const unique = newTransactions.filter((t) => !existingHashes.has(t.dedupHash));
        return {
          ...prev,
          transactions: [...unique, ...prev.transactions],
        };
      });
    },
    [updateActiveState]
  );

  const addReceivable = useCallback(
    (rec: Omit<ConfirmedReceivable, 'id'>) => {
      const id = `rec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      updateActiveState((prev) => ({
        ...prev,
        receivables: [...prev.receivables, { ...rec, id }],
      }));
    },
    [updateActiveState]
  );

  const deleteReceivable = useCallback(
    (id: string) => {
      updateActiveState((prev) => ({
        ...prev,
        receivables: prev.receivables.filter((r) => r.id !== id),
      }));
    },
    [updateActiveState]
  );

  const addCommitment = useCallback(
    (commitment: Omit<RecurringCommitment, 'id'>) => {
      const id = `com-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      updateActiveState((prev) => ({
        ...prev,
        commitments: [...prev.commitments, { ...commitment, id }],
      }));
    },
    [updateActiveState]
  );

  const deleteCommitment = useCallback(
    (id: string) => {
      updateActiveState((prev) => ({
        ...prev,
        commitments: prev.commitments.filter((c) => c.id !== id),
      }));
    },
    [updateActiveState]
  );

  const saveScenario = useCallback(
    (name: string, params: WhatIfParams) => {
      const scenario: SavedScenario = {
        id: `scen-${Date.now()}`,
        name: name.trim() || 'Cenário Personalizado',
        params,
      };
      updateActiveState((prev) => ({
        ...prev,
        savedScenarios: [...prev.savedScenarios, scenario],
      }));
    },
    [updateActiveState]
  );

  const deleteScenario = useCallback(
    (id: string) => {
      updateActiveState((prev) => ({
        ...prev,
        savedScenarios: prev.savedScenarios.filter((s) => s.id !== id),
      }));
    },
    [updateActiveState]
  );

  const exportBackupJson = useCallback((): string => {
    return JSON.stringify(state, null, 2);
  }, [state]);

  const importBackupJson = useCallback(
    (rawJson: string): { ok: boolean; error?: string } => {
      try {
        const parsed = JSON.parse(rawJson) as FinanceWorkspaceState;
        if (
          !parsed ||
          typeof parsed !== 'object' ||
          !parsed.fiscalProfile ||
          !Array.isArray(parsed.accounts) ||
          !Array.isArray(parsed.transactions)
        ) {
          return { ok: false, error: 'Formato JSON incompatível com FinTrackPro.' };
        }
        updateActiveState(() => ({
          ...parsed,
          mode,
        }));
        return { ok: true };
      } catch {
        return { ok: false, error: 'Não foi possível ler o arquivo JSON.' };
      }
    },
    [mode, updateActiveState]
  );

  return {
    mode,
    state,
    personalOnboardingCompleted: personalState.onboardingCompleted,
    switchMode,
    resetDemo,
    completeOnboarding,
    updateFiscalProfile,
    addAccount,
    updateAccount,
    deleteAccount,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    importTransactions,
    addReceivable,
    deleteReceivable,
    addCommitment,
    deleteCommitment,
    saveScenario,
    deleteScenario,
    exportBackupJson,
    importBackupJson,
  };
}
