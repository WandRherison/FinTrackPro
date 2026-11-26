import { useRef, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Download,
  FileSpreadsheet,
  Landmark,
  Lock,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { formatBRL } from '../engine/financialEngine';
import {
  parseBankStatement,
  SAMPLE_STATEMENT_CSV,
} from '../engine/ofxCsvParser';
import type {
  AccountType,
  BankAccount,
  ConfirmedReceivable,
  EntityScope,
  LiquidityClass,
  RecurringCommitment,
  Transaction,
} from '../types/finance';

interface AccountsOpenFinancePanelProps {
  accounts: BankAccount[];
  transactions: Transaction[];
  receivables: ConfirmedReceivable[];
  commitments: RecurringCommitment[];
  onAddAccount: (acc: Omit<BankAccount, 'id'>) => void;
  onUpdateAccount: (id: string, patch: Partial<BankAccount>) => void;
  onDeleteAccount: (id: string) => void;
  onImportTransactions: (txs: Transaction[]) => void;
  onAddReceivable: (rec: Omit<ConfirmedReceivable, 'id'>) => void;
  onDeleteReceivable: (id: string) => void;
  onAddCommitment: (com: Omit<RecurringCommitment, 'id'>) => void;
  onDeleteCommitment: (id: string) => void;
  onExportBackup: () => string;
  onImportBackup: (raw: string) => { ok: boolean; error?: string };
}

export function AccountsOpenFinancePanel({
  accounts,
  transactions,
  receivables,
  commitments,
  onAddAccount,
  onUpdateAccount,
  onDeleteAccount,
  onImportTransactions,
  onAddReceivable,
  onDeleteReceivable,
  onAddCommitment,
  onDeleteCommitment,
  onExportBackup,
  onImportBackup,
}: AccountsOpenFinancePanelProps) {
  const [selectedAccountId, setSelectedAccountId] = useState<string>(
    accounts[0]?.id ?? ''
  );
  const [importFeedback, setImportFeedback] = useState<string | null>(null);

  // Add account state
  const [showAddAcc, setShowAddAcc] = useState(false);
  const [accName, setAccName] = useState('');
  const [accInst, setAccInst] = useState('');
  const [accScope, setAccScope] = useState<EntityScope>('pj');
  const [accType, setAccType] = useState<AccountType>('checking');
  const [accLiquidity, setAccLiquidity] = useState<LiquidityClass>('immediate');
  const [accBalance, setAccBalance] = useState('');

  // Add receivable state
  const [recClient, setRecClient] = useState('');
  const [recDesc, setRecDesc] = useState('');
  const [recDate, setRecDate] = useState('2026-12-15');
  const [recAmount, setRecAmount] = useState('');

  // Add commitment state
  const [comName, setComName] = useState('');
  const [comAmount, setComAmount] = useState('');
  const [comScope, setComScope] = useState<EntityScope>('pf');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  const activeAccount =
    accounts.find((a) => a.id === selectedAccountId) ?? accounts[0];

  const processStatementText = (fileName: string, content: string) => {
    const targetAcc = activeAccount;
    if (!targetAcc) {
      setImportFeedback('Cadastre ao menos uma conta antes de importar extratos.');
      return;
    }

    const existingHashes = new Set(transactions.map((t) => t.dedupHash));
    const result = parseBankStatement(
      fileName,
      content,
      targetAcc.id,
      targetAcc.scope,
      existingHashes
    );

    if (result.imported.length > 0) {
      onImportTransactions(result.imported);
    }

    setImportFeedback(
      `Arquivo ${result.format.toUpperCase()} processado em "${targetAcc.name}": ${result.imported.length} novos lançamentos importados, ${result.duplicatesSkipped} duplicatas ignoradas.`
    );
  };

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    processStatementText(file.name, text);
  };

  const handleDownloadBackup = () => {
    const json = onExportBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fintrackpro-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRestoreBackup = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    const res = onImportBackup(text);
    setImportFeedback(
      res.ok
        ? 'Backup JSON restaurado com sucesso!'
        : res.error ?? 'Erro ao restaurar backup.'
    );
  };

  return (
    <div className="flex flex-col gap-6">
      {/* CONTAS & CARTOES */}
      <div className="bg-surface-container border border-white/8 rounded-xl p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-on-surface flex items-center gap-2">
              <Landmark className="w-5 h-5 text-primary" />
              Contas Bancárias, Reservas &amp; Cartões (PJ / PF)
            </h2>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Separe liquidez imediata (D+0/D+1) de ativos ilíquidos e faturas de cartão para
              calcular o Runway real.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddAcc((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary-container text-on-primary-container text-xs font-bold hover:brightness-110 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Nova Conta
          </button>
        </div>

        {showAddAcc && (
          <div className="p-4 rounded-xl bg-surface-container-low border border-white/10 grid grid-cols-1 sm:grid-cols-6 gap-2.5 items-end">
            <label className="sm:col-span-2 flex flex-col gap-1 text-[11px] text-on-surface-variant">
              Nome da Conta
              <input
                value={accName}
                onChange={(e) => setAccName(e.target.value)}
                placeholder="Ex: Banco Inter PJ"
                className="px-2.5 py-1.5 rounded bg-surface-container-lowest border border-white/10 text-xs text-on-surface"
              />
            </label>
            <label className="flex flex-col gap-1 text-[11px] text-on-surface-variant">
              Instituição
              <input
                value={accInst}
                onChange={(e) => setAccInst(e.target.value)}
                placeholder="Ex: Inter"
                className="px-2.5 py-1.5 rounded bg-surface-container-lowest border border-white/10 text-xs text-on-surface"
              />
            </label>
            <label className="flex flex-col gap-1 text-[11px] text-on-surface-variant">
              Escopo
              <select
                value={accScope}
                onChange={(e) => setAccScope(e.target.value as EntityScope)}
                className="px-2 py-1.5 rounded bg-surface-container-lowest border border-white/10 text-xs text-on-surface"
              >
                <option value="pj">PJ</option>
                <option value="pf">PF</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-[11px] text-on-surface-variant">
              Tipo / Liquidez
              <select
                value={accType}
                onChange={(e) => {
                  const val = e.target.value as AccountType;
                  setAccType(val);
                  setAccLiquidity(val === 'investment' ? 'short' : 'immediate');
                }}
                className="px-2 py-1.5 rounded bg-surface-container-lowest border border-white/10 text-xs text-on-surface"
              >
                <option value="checking">Conta Corrente (D+0)</option>
                <option value="savings">Reserva D+0/D+1</option>
                <option value="investment">Investimento (D+5..30)</option>
                <option value="credit_card">Cartão de Crédito</option>
              </select>
            </label>
            <div className="flex gap-1.5">
              <input
                type="number"
                value={accBalance}
                onChange={(e) => setAccBalance(e.target.value)}
                placeholder="Saldo R$"
                className="w-full px-2.5 py-1.5 rounded bg-surface-container-lowest border border-white/10 text-xs font-mono-tabular text-on-surface"
              />
              <button
                type="button"
                onClick={() => {
                  const val = Number(accBalance) || 0;
                  if (!accName.trim()) return;
                  onAddAccount({
                    name: accName.trim(),
                    institution: accInst.trim() || 'Instituição',
                    scope: accScope,
                    type: accType,
                    liquidity: accLiquidity,
                    balance: accType === 'credit_card' ? 0 : val,
                    currentInvoice: accType === 'credit_card' ? val : undefined,
                  });
                  setAccName('');
                  setAccInst('');
                  setAccBalance('');
                  setShowAddAcc(false);
                }}
                className="px-3 py-1.5 rounded bg-primary text-on-primary text-xs font-bold cursor-pointer"
              >
                Add
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {accounts.map((acc) => (
            <div
              key={acc.id}
              className="p-4 rounded-xl bg-surface-container-low border border-white/8 flex flex-col gap-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-on-surface flex items-center gap-1.5">
                    {acc.type === 'credit_card' && (
                      <CreditCard className="w-3.5 h-3.5 text-tertiary" />
                    )}
                    {acc.name}
                  </div>
                  <div className="text-[11px] font-mono-tabular text-on-surface-variant">
                    {acc.institution}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`px-1.5 py-0.5 rounded font-mono-tabular text-[10px] uppercase font-semibold ${
                      acc.scope === 'pj'
                        ? 'bg-secondary/15 text-secondary'
                        : 'bg-surface-container-highest text-on-surface-variant'
                    }`}
                  >
                    {acc.scope}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteAccount(acc.id)}
                    className="p-1 text-on-surface-variant hover:text-terracotta cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="font-mono-tabular text-[10px] text-on-surface-variant uppercase">
                  {acc.type === 'credit_card'
                    ? `Fatura (Venc. dia ${acc.dueDay ?? 12})`
                    : acc.liquidity === 'immediate'
                      ? 'Liquidez D+0'
                      : acc.liquidity === 'short'
                        ? 'Liquidez Curta'
                        : 'Ilíquido'}
                </span>
                <input
                  type="number"
                  value={acc.type === 'credit_card' ? acc.currentInvoice ?? 0 : acc.balance}
                  onChange={(e) => {
                    const val = Number(e.target.value) || 0;
                    onUpdateAccount(
                      acc.id,
                      acc.type === 'credit_card'
                        ? { currentInvoice: val }
                        : { balance: val }
                    );
                  }}
                  className="w-28 px-2 py-1 rounded bg-surface-container-lowest border border-white/10 font-mono-tabular text-right text-xs font-semibold text-primary"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* IMPORTADOR OFX / CSV + OPEN FINANCE */}
      <div className="bg-surface-container border border-white/8 rounded-xl p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-on-surface flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-secondary" />
              Importador Bancário (.OFX / .CSV) &amp; Adapter Open Finance
            </h2>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Suba extratos reais do Nubank, Itaú, Inter, Cora ou Bradesco. O motor deduplica por
              hash, classifica gastos e sinaliza transferências PJ↔PF.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-primary/15 text-primary font-mono-tabular text-[10px] uppercase font-semibold self-start">
            <Lock className="w-3 h-3" /> 100% Client-Side • Read-Only
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-on-surface-variant">
            Conta de Destino:
            <select
              value={activeAccount?.id ?? ''}
              onChange={(e) => setSelectedAccountId(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-surface-container-lowest border border-white/10 text-xs text-on-surface"
            >
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.scope.toUpperCase()})
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={() => processStatementText('extrato-exemplo.csv', SAMPLE_STATEMENT_CSV)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary/15 border border-secondary/35 text-secondary text-xs font-semibold hover:bg-secondary/25 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Testar com Extrato .CSV Exemplo
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-high border border-white/15 text-on-surface text-xs font-semibold hover:border-primary cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-primary" />
            Selecionar Arquivo .OFX ou .CSV
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".ofx,.qfx,.csv,.txt"
            className="hidden"
            onChange={(e) => {
              void handleFileSelected(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>

        {importFeedback && (
          <div className="p-3 rounded-lg bg-primary/10 border border-primary/25 text-xs text-primary flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{importFeedback}</span>
          </div>
        )}

        <div className="p-3.5 rounded-lg bg-surface-container-lowest border border-white/8 text-xs text-on-surface-variant flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <strong className="text-on-surface">Backup &amp; Portabilidade Local:</strong>{' '}
            Exporte ou restaure seu workspace inteiro em JSON a qualquer momento.
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface-container-high border border-white/10 text-xs text-on-surface hover:border-secondary cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Exportar JSON
            </button>
            <button
              type="button"
              onClick={() => backupInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface-container-high border border-white/10 text-xs text-on-surface hover:border-primary cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" /> Restaurar JSON
            </button>
            <input
              ref={backupInputRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={(e) => {
                void handleRestoreBackup(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </div>
        </div>
      </div>

      {/* RECEBIVEIS & RECORRENCIAS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-surface-container border border-white/8 rounded-xl p-5 flex flex-col gap-3">
          <h3 className="text-base font-bold text-on-surface">
            Recebíveis PJ Confirmados (NF-e / Contratos)
          </h3>
          <div className="flex flex-col gap-2">
            {receivables.map((r) => (
              <div
                key={r.id}
                className="p-2.5 rounded-lg bg-surface-container-low border border-white/6 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-medium text-on-surface truncate">{r.clientName}</div>
                  <div className="font-mono-tabular text-[10px] text-on-surface-variant">
                    {r.expectedDate} • {r.description}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono-tabular font-semibold text-primary">
                    {formatBRL(r.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteReceivable(r.id)}
                    className="text-on-surface-variant hover:text-terracotta cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5 pt-2">
            <input
              placeholder="Cliente"
              value={recClient}
              onChange={(e) => setRecClient(e.target.value)}
              className="flex-1 min-w-[100px] px-2.5 py-1.5 rounded bg-surface-container-lowest border border-white/10 text-xs text-on-surface"
            />
            <input
              placeholder="Descrição"
              value={recDesc}
              onChange={(e) => setRecDesc(e.target.value)}
              className="flex-1 min-w-[110px] px-2.5 py-1.5 rounded bg-surface-container-lowest border border-white/10 text-xs text-on-surface"
            />
            <input
              type="date"
              value={recDate}
              onChange={(e) => setRecDate(e.target.value)}
              className="px-2 py-1.5 rounded bg-surface-container-lowest border border-white/10 text-xs font-mono-tabular text-on-surface"
            />
            <input
              type="number"
              placeholder="R$"
              value={recAmount}
              onChange={(e) => setRecAmount(e.target.value)}
              className="w-24 px-2 py-1.5 rounded bg-surface-container-lowest border border-white/10 text-xs font-mono-tabular text-on-surface"
            />
            <button
              type="button"
              onClick={() => {
                const amount = Number(recAmount);
                if (!recClient.trim() || !amount || amount <= 0) return;
                onAddReceivable({
                  clientName: recClient.trim(),
                  description: recDesc.trim() || 'NF-e prevista',
                  expectedDate: recDate,
                  amount,
                  scope: 'pj',
                  probability: 'confirmed',
                });
                setRecClient('');
                setRecDesc('');
                setRecAmount('');
              }}
              className="px-3 py-1.5 rounded bg-secondary text-on-secondary text-xs font-bold cursor-pointer"
            >
              Add
            </button>
          </div>
        </div>

        <div className="bg-surface-container border border-white/8 rounded-xl p-5 flex flex-col gap-3">
          <h3 className="text-base font-bold text-on-surface">
            Compromissos Fixos Mensais (PJ + PF)
          </h3>
          <div className="flex flex-col gap-2">
            {commitments.map((c) => (
              <div
                key={c.id}
                className="p-2.5 rounded-lg bg-surface-container-low border border-white/6 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <span className="font-medium text-on-surface">{c.name}</span>
                  <span className="ml-2 font-mono-tabular text-[10px] uppercase px-1.5 py-0.5 rounded bg-surface-container-highest text-secondary">
                    {c.scope}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono-tabular text-on-surface">
                    {formatBRL(c.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteCommitment(c.id)}
                    className="text-on-surface-variant hover:text-terracotta cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5 pt-2">
            <input
              placeholder="Despesa fixa"
              value={comName}
              onChange={(e) => setComName(e.target.value)}
              className="flex-1 min-w-[110px] px-2.5 py-1.5 rounded bg-surface-container-lowest border border-white/10 text-xs text-on-surface"
            />
            <select
              value={comScope}
              onChange={(e) => setComScope(e.target.value as EntityScope)}
              className="px-2 py-1.5 rounded bg-surface-container-lowest border border-white/10 text-xs text-on-surface"
            >
              <option value="pf">PF</option>
              <option value="pj">PJ</option>
            </select>
            <input
              type="number"
              placeholder="R$"
              value={comAmount}
              onChange={(e) => setComAmount(e.target.value)}
              className="w-24 px-2 py-1.5 rounded bg-surface-container-lowest border border-white/10 text-xs font-mono-tabular text-on-surface"
            />
            <button
              type="button"
              onClick={() => {
                const amount = Number(comAmount);
                if (!comName.trim() || !amount || amount <= 0) return;
                onAddCommitment({
                  name: comName.trim(),
                  amount,
                  scope: comScope,
                  category: 'Fixos',
                  dayOfMonth: 10,
                });
                setComName('');
                setComAmount('');
              }}
              className="px-3 py-1.5 rounded bg-primary text-on-primary text-xs font-bold cursor-pointer"
            >
              Add
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
