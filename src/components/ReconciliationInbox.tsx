import { useState } from 'react';
import { ArrowLeftRight, CheckCircle2, Filter, Inbox } from 'lucide-react';
import { formatBRL } from '../engine/financialEngine';
import type {
  EntityScope,
  Transaction,
  TransactionCategory,
} from '../types/finance';

interface ReconciliationInboxProps {
  transactions: Transaction[];
  onUpdateTransaction: (id: string, patch: Partial<Transaction>) => void;
}

const CATEGORIES: TransactionCategory[] = [
  'Receita',
  'Fixos',
  'Variáveis',
  'Investimentos',
  'Impostos',
  'Transferência',
];

export function ReconciliationInbox({
  transactions,
  onUpdateTransaction,
}: ReconciliationInboxProps) {
  const [onlyPending, setOnlyPending] = useState(true);

  const pendingCount = transactions.filter((t) => t.needsReview).length;
  const visible = onlyPending
    ? transactions.filter((t) => t.needsReview)
    : transactions;

  return (
    <div className="bg-surface-container border border-white/8 rounded-xl p-5 sm:p-6 flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-on-surface flex items-center gap-2">
            <Inbox className="w-5 h-5 text-tertiary" />
            Inbox de Conciliação &amp; Regra Anti-Dupla Contagem
          </h2>
          <p className="text-xs text-on-surface-variant mt-0.5">
            Confirme lançamentos ambíguos (PJ vs. PF) e marque transferências entre suas próprias
            contas para não inflar receitas ou despesas.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setOnlyPending((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-high border border-white/10 text-xs font-mono-tabular text-on-surface hover:border-secondary cursor-pointer self-start"
        >
          <Filter className="w-3.5 h-3.5 text-secondary" />
          {onlyPending
            ? `Pendentes (${pendingCount})`
            : `Todos (${transactions.length})`}
        </button>
      </div>

      {visible.length === 0 ? (
        <div className="p-8 rounded-xl bg-surface-container-low border border-white/5 flex flex-col items-center text-center gap-2">
          <CheckCircle2 className="w-8 h-8 text-primary" />
          <div className="text-sm font-semibold text-on-surface">
            Tudo conciliado!
          </div>
          <p className="text-xs text-on-surface-variant max-w-md">
            Nenhum lançamento pendente de revisão. Todas as transferências internas PJ↔PF já estão
            isoladas dos cálculos de eficiência e imposto.
          </p>
        </div>
      ) : (
        <div className="flex flex-col divide-y divide-white/8">
          {visible.map((tx) => (
            <div
              key={tx.id}
              className="py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
            >
              <div className="flex flex-col gap-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium text-on-surface">
                    {tx.description}
                  </span>
                  {tx.needsReview && (
                    <span className="px-1.5 py-0.5 rounded bg-tertiary/15 text-tertiary font-mono-tabular text-[10px] uppercase font-semibold">
                      Revisar
                    </span>
                  )}
                  {tx.isInternalTransfer && (
                    <span className="px-1.5 py-0.5 rounded bg-secondary/15 text-secondary font-mono-tabular text-[10px] uppercase font-semibold">
                      Transferência PJ↔PF
                    </span>
                  )}
                </div>
                <span className="font-mono-tabular text-[11px] text-on-surface-variant">
                  {tx.date} •{' '}
                  <strong
                    className={
                      tx.amount >= 0 ? 'text-primary' : 'text-on-surface'
                    }
                  >
                    {tx.amount >= 0 ? '+' : ''}
                    {formatBRL(tx.amount)}
                  </strong>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={tx.scope}
                  onChange={(e) =>
                    onUpdateTransaction(tx.id, {
                      scope: e.target.value as EntityScope,
                    })
                  }
                  className="px-2 py-1.5 rounded bg-surface-container-lowest border border-white/10 text-xs font-mono-tabular text-on-surface"
                >
                  <option value="pj">PJ</option>
                  <option value="pf">PF</option>
                </select>

                <select
                  value={tx.category}
                  onChange={(e) => {
                    const cat = e.target.value as TransactionCategory;
                    onUpdateTransaction(tx.id, {
                      category: cat,
                      isInternalTransfer: cat === 'Transferência',
                    });
                  }}
                  className="px-2 py-1.5 rounded bg-surface-container-lowest border border-white/10 text-xs text-on-surface"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() =>
                    onUpdateTransaction(tx.id, {
                      isInternalTransfer: !tx.isInternalTransfer,
                      category: !tx.isInternalTransfer
                        ? 'Transferência'
                        : tx.amount > 0
                          ? 'Receita'
                          : 'Variáveis',
                      needsReview: false,
                    })
                  }
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-[11px] font-mono-tabular border cursor-pointer ${
                    tx.isInternalTransfer
                      ? 'bg-secondary/20 border-secondary text-secondary font-semibold'
                      : 'bg-surface-container-low border-white/10 text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <ArrowLeftRight className="w-3 h-3" />
                  Transferência PJ↔PF
                </button>

                {tx.needsReview && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateTransaction(tx.id, { needsReview: false })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-primary-container text-on-primary-container text-xs font-bold hover:brightness-110 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Confirmar
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
