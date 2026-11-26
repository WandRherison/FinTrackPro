import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Plus,
  ShieldCheck,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { formatBRL } from '../engine/financialEngine';
import type {
  AccountType,
  BankAccount,
  ConfirmedReceivable,
  EntityScope,
  FiscalProfile,
  LiquidityClass,
  RecurringCommitment,
  TaxRegime,
} from '../types/finance';

interface OnboardingModalProps {
  isOpen: boolean;
  initialProfile: FiscalProfile;
  initialAccounts: BankAccount[];
  initialCommitments: RecurringCommitment[];
  initialReceivables: ConfirmedReceivable[];
  onClose: () => void;
  onComplete: (payload: {
    fiscalProfile: FiscalProfile;
    accounts: BankAccount[];
    commitments: RecurringCommitment[];
    receivables: ConfirmedReceivable[];
  }) => void;
}

const REGIME_OPTIONS: {
  id: TaxRegime;
  title: string;
  subtitle: string;
  badge: string;
}[] = [
  {
    id: 'simples_nacional',
    title: 'PJ — Simples Nacional',
    subtitle: 'Alíquota sobre faturamento + monitoramento de Fator R (28% pró-labore).',
    badge: 'Mais comum PJ',
  },
  {
    id: 'mei',
    title: 'MEI — Microempreendedor',
    subtitle: 'DAS mensal fixo com alerta automático aos 80% do teto anual de R$ 81 mil.',
    badge: 'DAS Fixo',
  },
  {
    id: 'pf_autonomo',
    title: 'Autônomo PF (Carnê-Leão)',
    subtitle: 'Tabela progressiva mensal de IRPF + provisão de INSS autônomo.',
    badge: 'Pessoa Física',
  },
];

export function OnboardingModal({
  isOpen,
  initialProfile,
  initialAccounts,
  initialCommitments,
  initialReceivables,
  onClose,
  onComplete,
}: OnboardingModalProps) {
  const [step, setStep] = useState<number>(1);
  const [profile, setProfile] = useState<FiscalProfile>(initialProfile);
  const [accounts, setAccounts] = useState<BankAccount[]>(initialAccounts);
  const [commitments, setCommitments] =
    useState<RecurringCommitment[]>(initialCommitments);
  const [receivables, setReceivables] =
    useState<ConfirmedReceivable[]>(initialReceivables);

  // Quick account add fields
  const [accName, setAccName] = useState('');
  const [accInst, setAccInst] = useState('');
  const [accScope, setAccScope] = useState<EntityScope>('pj');
  const [accType, setAccType] = useState<AccountType>('checking');
  const [accLiq, setAccLiq] = useState<LiquidityClass>('immediate');
  const [accBal, setAccBal] = useState('');

  // Quick commitment add fields
  const [comName, setComName] = useState('');
  const [comAmount, setComAmount] = useState('');
  const [comScope, setComScope] = useState<EntityScope>('pf');

  // Quick receivable add fields
  const [recClient, setRecClient] = useState('');
  const [recAmount, setRecAmount] = useState('');
  const [recDate, setRecDate] = useState('2026-12-15');

  if (!isOpen) return null;

  const targetSum =
    profile.targets.fixed + profile.targets.variable + profile.targets.investments;

  const handleAddAccount = () => {
    const val = Number(accBal) || 0;
    if (!accName.trim()) return;
    setAccounts((prev) => [
      ...prev,
      {
        id: `acc-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        name: accName.trim(),
        institution: accInst.trim() || 'Banco',
        scope: accScope,
        type: accType,
        liquidity: accLiq,
        balance: accType === 'credit_card' ? 0 : val,
        currentInvoice: accType === 'credit_card' ? val : undefined,
      },
    ]);
    setAccName('');
    setAccInst('');
    setAccBal('');
  };

  const handleAddCommitment = () => {
    const val = Number(comAmount);
    if (!comName.trim() || !val || val <= 0) return;
    setCommitments((prev) => [
      ...prev,
      {
        id: `com-${Date.now()}`,
        name: comName.trim(),
        amount: val,
        scope: comScope,
        category: 'Fixos',
        dayOfMonth: 10,
      },
    ]);
    setComName('');
    setComAmount('');
  };

  const handleAddReceivable = () => {
    const val = Number(recAmount);
    if (!recClient.trim() || !val || val <= 0) return;
    setReceivables((prev) => [
      ...prev,
      {
        id: `rec-${Date.now()}`,
        clientName: recClient.trim(),
        description: 'Contrato / NF-e prevista',
        expectedDate: recDate,
        amount: val,
        scope: 'pj',
        probability: 'confirmed',
      },
    ]);
    setRecClient('');
    setRecAmount('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-2xl bg-surface-container border border-white/12 rounded-xl shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="px-6 py-4 bg-surface-container-low border-b border-white/8 flex items-center justify-between">
          <div>
            <span className="font-mono-tabular text-[11px] uppercase text-primary font-semibold">
              Calibração Financeira • Passo {step} de 4
            </span>
            <h2 className="text-lg font-bold text-on-surface mt-0.5">
              {step === 1 && '1. Perfil Fiscal & Lockbox Tributário'}
              {step === 2 && '2. Contas Bancárias & Liquidez'}
              {step === 3 && '3. Custos Fixos & Recebíveis Previstos'}
              {step === 4 && '4. Metas 50/30/20 & Runway Alvo'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-surface-container-high text-on-surface-variant hover:text-on-surface cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-1 bg-surface-container-lowest">
          <div
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${(step / 4) * 100}%` }}
          />
        </div>

        {/* Body */}
        <div className="p-6 max-h-[65vh] overflow-y-auto flex flex-col gap-5">
          {step === 1 && (
            <>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                Escolha como você atua hoje. Você pode alternar livremente entre regimes a qualquer
                momento no Workspace.
              </p>
              <div className="grid grid-cols-1 gap-3">
                {REGIME_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setProfile((p) => ({ ...p, regime: opt.id }))}
                    className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex items-start justify-between gap-3 ${
                      profile.regime === opt.id
                        ? 'bg-primary/10 border-primary/50'
                        : 'bg-surface-container-low border-white/8 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-lg bg-surface-container-high text-primary mt-0.5">
                        {opt.id === 'pf_autonomo' ? (
                          <User className="w-4 h-4" />
                        ) : (
                          <Building2 className="w-4 h-4" />
                        )}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-on-surface">{opt.title}</div>
                        <div className="text-xs text-on-surface-variant mt-0.5">
                          {opt.subtitle}
                        </div>
                      </div>
                    </div>
                    <span className="font-mono-tabular text-[10px] uppercase px-2 py-0.5 rounded bg-surface-container-highest text-secondary shrink-0">
                      {opt.badge}
                    </span>
                  </button>
                ))}
              </div>

              {profile.regime === 'simples_nacional' && (
                <div className="p-4 rounded-xl bg-surface-container-low border border-white/8 flex flex-col gap-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-on-surface font-medium">
                      Alíquota Efetiva do Simples (%)
                    </span>
                    <span className="font-mono-tabular font-bold text-primary">
                      {profile.simplesRatePercent}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={6}
                    max={22}
                    step={0.5}
                    value={profile.simplesRatePercent}
                    onChange={(e) =>
                      setProfile((p) => ({
                        ...p,
                        simplesRatePercent: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-primary cursor-pointer"
                  />
                  <label className="flex items-center gap-2 text-xs text-on-surface-variant cursor-pointer">
                    <input
                      type="checkbox"
                      checked={profile.factorREnabled}
                      onChange={(e) =>
                        setProfile((p) => ({ ...p, factorREnabled: e.target.checked }))
                      }
                      className="accent-primary"
                    />
                    Ativar alerta de Fator R (28% pró-labore mínimo para Anexo III)
                  </label>
                </div>
              )}

              {profile.regime === 'mei' && (
                <div className="p-4 rounded-xl bg-surface-container-low border border-white/8 grid grid-cols-2 gap-4">
                  <label className="flex flex-col gap-1 text-xs">
                    <span className="text-on-surface-variant">DAS Mensal (R$)</span>
                    <input
                      type="number"
                      value={profile.meiMonthlyDas}
                      onChange={(e) =>
                        setProfile((p) => ({
                          ...p,
                          meiMonthlyDas: Number(e.target.value) || 0,
                        }))
                      }
                      className="px-3 py-2 rounded-lg bg-surface-container-lowest border border-white/10 font-mono-tabular text-on-surface"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs">
                    <span className="text-on-surface-variant">Teto Anual MEI (R$)</span>
                    <input
                      type="number"
                      value={profile.meiAnnualLimit}
                      onChange={(e) =>
                        setProfile((p) => ({
                          ...p,
                          meiAnnualLimit: Number(e.target.value) || 81000,
                        }))
                      }
                      className="px-3 py-2 rounded-lg bg-surface-container-lowest border border-white/10 font-mono-tabular text-on-surface"
                    />
                  </label>
                </div>
              )}

              <div className="p-4 rounded-xl bg-surface-container-low border border-white/8 flex flex-col gap-2">
                <div className="flex justify-between text-xs">
                  <span className="text-on-surface font-medium">
                    Conservadorismo do Pró-Labore Equalizado (μ - k·σ)
                  </span>
                  <span className="font-mono-tabular text-secondary font-semibold">
                    k = {profile.conservatismK}
                  </span>
                </div>
                <div className="flex gap-2">
                  {[
                    { k: 0.25, label: 'Arrojado (0.25)' },
                    { k: 0.5, label: 'Moderado (0.50)' },
                    { k: 0.75, label: 'Conservador (0.75)' },
                  ].map((opt) => (
                    <button
                      key={opt.k}
                      type="button"
                      onClick={() => setProfile((p) => ({ ...p, conservatismK: opt.k }))}
                      className={`flex-1 py-1.5 px-2 rounded text-[11px] font-mono-tabular border cursor-pointer ${
                        profile.conservatismK === opt.k
                          ? 'bg-secondary/15 border-secondary text-secondary font-semibold'
                          : 'bg-surface-container-lowest border-white/8 text-on-surface-variant'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <p className="text-xs text-on-surface-variant">
                Defina o saldo inicial e a classe de liquidez de cada conta. Apenas liquidez
                imediata (D+0/D+1) entra no cálculo do Runway de sobrevivência.
              </p>

              <div className="flex flex-col gap-2">
                {accounts.map((acc) => (
                  <div
                    key={acc.id}
                    className="p-3 rounded-lg bg-surface-container-low border border-white/8 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-on-surface">
                        {acc.name}{' '}
                        <span className="font-mono-tabular text-[10px] uppercase px-1.5 py-0.5 rounded bg-surface-container-highest text-secondary ml-1">
                          {acc.scope}
                        </span>
                      </div>
                      <div className="font-mono-tabular text-[10px] text-on-surface-variant">
                        {acc.institution} • Liquidez: {acc.liquidity}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        value={acc.type === 'credit_card' ? acc.currentInvoice ?? 0 : acc.balance}
                        onChange={(e) => {
                          const val = Number(e.target.value) || 0;
                          setAccounts((prev) =>
                            prev.map((item) =>
                              item.id === acc.id
                                ? acc.type === 'credit_card'
                                  ? { ...item, currentInvoice: val }
                                  : { ...item, balance: val }
                                : item
                            )
                          );
                        }}
                        className="w-28 px-2 py-1 rounded bg-surface-container-lowest border border-white/10 font-mono-tabular text-right text-on-surface"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setAccounts((prev) => prev.filter((item) => item.id !== acc.id))
                        }
                        className="p-1 text-on-surface-variant hover:text-terracotta cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-3 rounded-xl bg-surface-container-lowest border border-white/8 grid grid-cols-2 sm:grid-cols-6 gap-2 items-end">
                <input
                  placeholder="Nome da conta"
                  value={accName}
                  onChange={(e) => setAccName(e.target.value)}
                  className="col-span-2 px-2.5 py-1.5 rounded bg-surface-container border border-white/10 text-xs text-on-surface"
                />
                <input
                  placeholder="Banco"
                  value={accInst}
                  onChange={(e) => setAccInst(e.target.value)}
                  className="px-2.5 py-1.5 rounded bg-surface-container border border-white/10 text-xs text-on-surface"
                />
                <select
                  value={accScope}
                  onChange={(e) => setAccScope(e.target.value as EntityScope)}
                  className="px-2 py-1.5 rounded bg-surface-container border border-white/10 text-xs text-on-surface"
                >
                  <option value="pj">PJ</option>
                  <option value="pf">PF</option>
                </select>
                <select
                  value={accType}
                  onChange={(e) => {
                    const t = e.target.value as AccountType;
                    setAccType(t);
                    setAccLiq(t === 'investment' ? 'short' : 'immediate');
                  }}
                  className="px-2 py-1.5 rounded bg-surface-container border border-white/10 text-xs text-on-surface"
                >
                  <option value="checking">Corrente</option>
                  <option value="savings">Reserva D+0</option>
                  <option value="investment">Investimento</option>
                  <option value="credit_card">Cartão</option>
                </select>
                <div className="flex gap-1">
                  <input
                    type="number"
                    placeholder="R$"
                    value={accBal}
                    onChange={(e) => setAccBal(e.target.value)}
                    className="w-full px-2 py-1.5 rounded bg-surface-container border border-white/10 text-xs font-mono-tabular text-on-surface"
                  />
                  <button
                    type="button"
                    onClick={handleAddAccount}
                    className="px-2.5 py-1.5 rounded bg-primary text-on-primary font-bold text-xs cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </>
          )}

          {step === 3 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Custos Fixos */}
              <div className="p-4 rounded-xl bg-surface-container-low border border-white/8 flex flex-col gap-3">
                <h3 className="text-sm font-bold text-on-surface">Custos Fixos Recorrentes</h3>
                <div className="flex flex-col gap-1.5 max-h-36 overflow-y-auto">
                  {commitments.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between text-xs bg-surface-container-lowest px-2.5 py-1.5 rounded"
                    >
                      <span className="truncate text-on-surface">
                        {c.name}{' '}
                        <span className="font-mono-tabular text-[10px] text-secondary uppercase">
                          ({c.scope})
                        </span>
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono-tabular text-on-surface-variant">
                          {formatBRL(c.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setCommitments((prev) => prev.filter((item) => item.id !== c.id))
                          }
                          className="text-on-surface-variant hover:text-terracotta cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex gap-1.5 pt-1">
                  <input
                    placeholder="Ex: Aluguel"
                    value={comName}
                    onChange={(e) => setComName(e.target.value)}
                    className="flex-1 min-w-0 px-2 py-1.5 rounded bg-surface-container-lowest border border-white/10 text-xs text-on-surface"
                  />
                  <select
                    value={comScope}
                    onChange={(e) => setComScope(e.target.value as EntityScope)}
                    className="px-1.5 py-1.5 rounded bg-surface-container-lowest border border-white/10 text-xs text-on-surface"
                  >
                    <option value="pf">PF</option>
                    <option value="pj">PJ</option>
                  </select>
                  <input
                    type="number"
                    placeholder="R$"
                    value={comAmount}
                    onChange={(e) => setComAmount(e.target.value)}
                    className="w-20 px-2 py-1.5 rounded bg-surface-container-lowest border border-white/10 text-xs font-mono-tabular text-on-surface"
                  />
                  <button
                    type="button"
                    onClick={handleAddCommitment}
                    className="px-2 py-1.5 rounded bg-primary text-on-primary text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Recebíveis Confirmados */}
              <div className="p-4 rounded-xl bg-surface-container-low border border-white/8 flex flex-col gap-3">
                <h3 className="text-sm font-bold text-on-surface">
                  Recebíveis PJ Confirmados (NF-e / Contratos)
                </h3>
                <div className="flex flex-col gap-1.5 max-h-36 overflow-y-auto">
                  {receivables.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between text-xs bg-surface-container-lowest px-2.5 py-1.5 rounded"
                    >
                      <span className="truncate text-on-surface">
                        {r.clientName}{' '}
                        <span className="font-mono-tabular text-[10px] text-on-surface-variant">
                          ({r.expectedDate.slice(5)})
                        </span>
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono-tabular text-primary">
                          {formatBRL(r.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setReceivables((prev) => prev.filter((item) => item.id !== r.id))
                          }
                          className="text-on-surface-variant hover:text-terracotta cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <input
                    placeholder="Cliente"
                    value={recClient}
                    onChange={(e) => setRecClient(e.target.value)}
                    className="flex-1 min-w-[90px] px-2 py-1.5 rounded bg-surface-container-lowest border border-white/10 text-xs text-on-surface"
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
                    className="w-20 px-2 py-1.5 rounded bg-surface-container-lowest border border-white/10 text-xs font-mono-tabular text-on-surface"
                  />
                  <button
                    type="button"
                    onClick={handleAddReceivable}
                    className="px-2 py-1.5 rounded bg-secondary text-on-secondary text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="flex flex-col gap-4">
              <div className="p-4 rounded-xl bg-surface-container-low border border-white/8 flex flex-col gap-2">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-on-surface">
                    Meta de Runway Mínimo (Reserva de Segurança)
                  </span>
                  <span className="font-mono-tabular font-bold text-primary">
                    {profile.targetRunwayMonths} meses
                  </span>
                </div>
                <input
                  type="range"
                  min={3}
                  max={18}
                  step={1}
                  value={profile.targetRunwayMonths}
                  onChange={(e) =>
                    setProfile((p) => ({
                      ...p,
                      targetRunwayMonths: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-primary cursor-pointer"
                />
              </div>

              <div className="p-4 rounded-xl bg-surface-container-low border border-white/8 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-on-surface">
                    Regra de Eficiência Ideal (Fixos / Variáveis / Investimentos)
                  </span>
                  <span
                    className={`font-mono-tabular text-xs font-semibold ${
                      targetSum === 100 ? 'text-primary' : 'text-terracotta'
                    }`}
                  >
                    Soma: {targetSum}%
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <label className="flex flex-col gap-1 text-xs">
                    <span className="text-on-surface-variant">Fixos (%)</span>
                    <input
                      type="number"
                      min={10}
                      max={80}
                      value={profile.targets.fixed}
                      onChange={(e) =>
                        setProfile((p) => ({
                          ...p,
                          targets: { ...p.targets, fixed: Number(e.target.value) || 0 },
                        }))
                      }
                      className="px-3 py-2 rounded-lg bg-surface-container-lowest border border-white/10 font-mono-tabular text-on-surface"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs">
                    <span className="text-on-surface-variant">Variáveis (%)</span>
                    <input
                      type="number"
                      min={5}
                      max={60}
                      value={profile.targets.variable}
                      onChange={(e) =>
                        setProfile((p) => ({
                          ...p,
                          targets: {
                            ...p.targets,
                            variable: Number(e.target.value) || 0,
                          },
                        }))
                      }
                      className="px-3 py-2 rounded-lg bg-surface-container-lowest border border-white/10 font-mono-tabular text-on-surface"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs">
                    <span className="text-on-surface-variant">Investimentos (%)</span>
                    <input
                      type="number"
                      min={5}
                      max={70}
                      value={profile.targets.investments}
                      onChange={(e) =>
                        setProfile((p) => ({
                          ...p,
                          targets: {
                            ...p.targets,
                            investments: Number(e.target.value) || 0,
                          },
                        }))
                      }
                      className="px-3 py-2 rounded-lg bg-surface-container-lowest border border-white/10 font-mono-tabular text-on-surface"
                    />
                  </label>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-primary/10 border border-primary/25 flex items-center gap-2.5 text-xs text-primary">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>
                  Tudo fica salvo localmente no seu navegador (`localStorage`), sem envio de dados
                  para terceiros.
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-surface-container-low border-t border-white/8 flex items-center justify-between">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-surface-container border border-white/10 text-xs font-medium text-on-surface disabled:opacity-40 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Anterior
          </button>

          {step < 4 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(4, s + 1))}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-primary-container text-on-primary-container text-xs font-bold hover:brightness-110 cursor-pointer"
            >
              Próximo
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                onComplete({
                  fiscalProfile: profile,
                  accounts,
                  commitments,
                  receivables,
                })
              }
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-primary-container text-on-primary-container text-xs font-bold hover:brightness-110 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              Salvar &amp; Aplicar no Painel
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
