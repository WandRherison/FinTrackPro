import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  BookmarkPlus,
  CheckCircle2,
  Database,
  Landmark,
  Lock,
  Plus,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  TrendingUp,
  Upload,
  Wallet,
  X,
} from 'lucide-react';
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AccountsOpenFinancePanel } from '../components/AccountsOpenFinancePanel';
import { OnboardingModal } from '../components/OnboardingModal';
import { ReconciliationInbox } from '../components/ReconciliationInbox';
import { DEFAULT_WHAT_IF_PARAMS } from '../data/mockFinancialData';
import {
  calculateEfficiencyMatrix,
  calculateEqualizedProLabore,
  calculateRunway,
  formatBRL,
} from '../engine/financialEngine';
import { runMonteCarloProjection } from '../engine/scenarioSimulator';
import { useFinanceStore } from '../state/useFinanceStore';
import type {
  AccountScope,
  RunwayMode,
  ScenarioEventKind,
  TaxRegime,
  WhatIfParams,
} from '../types/finance';

interface WorkspacePageProps {
  onBackToLanding: () => void;
}

type WorkspaceTab = 'overview' | 'accounts' | 'reconciliation';

function formatCompactAxis(value: number): string {
  if (Math.abs(value) >= 1000) {
    return `R$${(value / 1000).toFixed(0)}k`;
  }
  return `R$${value}`;
}

const REGIME_LABELS: Record<TaxRegime, string> = {
  simples_nacional: 'Simples PJ',
  mei: 'MEI',
  pf_autonomo: 'Autônomo PF',
};

export function WorkspacePage({ onBackToLanding }: WorkspacePageProps) {
  const store = useFinanceStore();
  const { state, mode } = store;

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [scope, setScope] = useState<AccountScope>('all');
  const [runwayMode, setRunwayMode] = useState<RunwayMode>('normal');
  const [params, setParams] = useState<WhatIfParams>(DEFAULT_WHAT_IF_PARAMS);
  const [mobileSimOpen, setMobileSimOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);

  // New compound event inputs
  const [evLabel, setEvLabel] = useState('');
  const [evKind, setEvKind] = useState<ScenarioEventKind>('expense_delta');
  const [evAmount, setEvAmount] = useState('1200');
  const [evStart, setEvStart] = useState(1);
  const [evEnd, setEvEnd] = useState(6);

  // Save scenario input
  const [scenarioName, setScenarioName] = useState('');

  const isSimulated =
    params.monthlyContributionDelta !== 0 ||
    params.incomeChangePercent !== 0 ||
    params.expenseCutPercent !== 0 ||
    params.events.length > 0;

  const runway = useMemo(
    () =>
      calculateRunway(
        state.accounts,
        state.historicalMonths,
        state.commitments,
        state.fiscalProfile,
        params,
        runwayMode
      ),
    [
      state.accounts,
      state.historicalMonths,
      state.commitments,
      state.fiscalProfile,
      params,
      runwayMode,
    ]
  );

  const baselineRunway = useMemo(
    () =>
      calculateRunway(
        state.accounts,
        state.historicalMonths,
        state.commitments,
        state.fiscalProfile,
        DEFAULT_WHAT_IF_PARAMS,
        runwayMode
      ),
    [
      state.accounts,
      state.historicalMonths,
      state.commitments,
      state.fiscalProfile,
      runwayMode,
    ]
  );

  const equalized = useMemo(
    () =>
      calculateEqualizedProLabore(state.historicalMonths, state.fiscalProfile),
    [state.historicalMonths, state.fiscalProfile]
  );

  const projection = useMemo(
    () =>
      runMonteCarloProjection({
        freeLiquidity: runway.liquidity.freeLiquidity,
        history: state.historicalMonths,
        receivables: state.receivables,
        commitments: state.commitments,
        profile: state.fiscalProfile,
        whatIf: params,
        monthsAhead: 6,
        iterations: 500,
      }),
    [
      runway.liquidity.freeLiquidity,
      state.historicalMonths,
      state.receivables,
      state.commitments,
      state.fiscalProfile,
      params,
    ]
  );

  const efficiency = useMemo(
    () =>
      calculateEfficiencyMatrix(
        state.transactions,
        state.historicalMonths,
        state.fiscalProfile,
        params
      ),
    [state.transactions, state.historicalMonths, state.fiscalProfile, params]
  );

  const filteredTransactions = useMemo(() => {
    const base =
      scope === 'all'
        ? state.transactions
        : state.transactions.filter((tx) => tx.scope === scope);
    return base.slice(0, 8);
  }, [state.transactions, scope]);

  const pendingReviewCount = useMemo(
    () => state.transactions.filter((tx) => tx.needsReview).length,
    [state.transactions]
  );

  const targetMonths = Math.max(1, state.fiscalProfile.targetRunwayMonths);
  const runwayProgressPercent = Math.min(
    100,
    Math.round((runway.months / (targetMonths * 2)) * 100)
  );

  const handleModeSwitch = (nextMode: 'demo' | 'personal') => {
    store.switchMode(nextMode);
    if (nextMode === 'personal' && !store.personalOnboardingCompleted) {
      setOnboardingOpen(true);
    }
  };

  const handleAddEvent = () => {
    const amount = evKind === 'sabbatical' ? 0 : Number(evAmount) || 0;
    const defaultLabel =
      evKind === 'sabbatical'
        ? 'Mês Sabático (Renda Zero)'
        : evKind === 'income_delta'
          ? 'Alteração de Renda'
          : evKind === 'expense_delta'
            ? 'Nova Parcela / Custo'
            : evKind === 'investment_delta'
              ? 'Aporte Adicional'
              : 'Evento Pontual';

    setParams((prev) => ({
      ...prev,
      events: [
        ...prev.events,
        {
          id: `ev-${Date.now()}`,
          label: evLabel.trim() || defaultLabel,
          kind: evKind,
          monthlyAmount: amount,
          startMonth: Math.min(evStart, evEnd),
          endMonth: Math.max(evStart, evEnd),
        },
      ],
    }));
    setEvLabel('');
  };

  const simulatorContent = (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-secondary" />
          <h2 className="text-base font-bold text-on-surface">
            Simulador &quot;E se?&quot;
          </h2>
        </div>
        {isSimulated && (
          <button
            type="button"
            onClick={() => setParams(DEFAULT_WHAT_IF_PARAMS)}
            className="inline-flex items-center gap-1 text-xs font-mono-tabular text-secondary hover:text-primary transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Resetar
          </button>
        )}
      </div>

      <p className="text-xs text-on-surface-variant leading-relaxed">
        Motor discreto (500 iterações Monte Carlo P10/P50/P90) comparando o cenário simulado
        contra sua trajetória base.
      </p>

      {/* Quick Presets */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() =>
            setParams({
              ...DEFAULT_WHAT_IF_PARAMS,
              monthlyContributionDelta: 500,
            })
          }
          className="px-2 py-1 rounded bg-surface-container-high border border-white/10 hover:border-primary/50 text-[11px] font-mono-tabular text-on-surface cursor-pointer"
        >
          +R$ 500 aporte
        </button>
        <button
          type="button"
          onClick={() =>
            setParams({
              ...DEFAULT_WHAT_IF_PARAMS,
              incomeChangePercent: -20,
            })
          }
          className="px-2 py-1 rounded bg-surface-container-high border border-white/10 hover:border-terracotta/60 text-[11px] font-mono-tabular text-on-surface cursor-pointer"
        >
          Renda -20%
        </button>
        <button
          type="button"
          onClick={() =>
            setParams({
              ...DEFAULT_WHAT_IF_PARAMS,
              events: [
                {
                  id: `ev-sab-${Date.now()}`,
                  label: 'Sabático 2 Meses',
                  kind: 'sabbatical',
                  monthlyAmount: 0,
                  startMonth: 2,
                  endMonth: 3,
                },
              ],
            })
          }
          className="px-2 py-1 rounded bg-surface-container-high border border-white/10 hover:border-tertiary/60 text-[11px] font-mono-tabular text-on-surface cursor-pointer"
        >
          Sabático 2M
        </button>
      </div>

      {/* Sliders */}
      <div className="flex flex-col gap-3 pt-1">
        <div className="flex flex-col gap-1">
          <div className="flex justify-between text-xs font-mono-tabular">
            <span className="text-on-surface-variant">Aporte Extra</span>
            <span className="text-primary font-semibold">
              {params.monthlyContributionDelta >= 0 ? '+' : ''}
              {formatBRL(params.monthlyContributionDelta)}
            </span>
          </div>
          <input
            type="range"
            min={-1500}
            max={3000}
            step={250}
            value={params.monthlyContributionDelta}
            onChange={(e) =>
              setParams((p) => ({
                ...p,
                monthlyContributionDelta: Number(e.target.value),
              }))
            }
            className="w-full accent-primary h-1.5 bg-surface-container-highest rounded cursor-pointer"
          />
        </div>

        <div className="flex flex-col gap-1">
          <div className="flex justify-between text-xs font-mono-tabular">
            <span className="text-on-surface-variant">Variação na Renda</span>
            <span
              className={`font-semibold ${
                params.incomeChangePercent < 0
                  ? 'text-terracotta'
                  : 'text-secondary'
              }`}
            >
              {params.incomeChangePercent > 0 ? '+' : ''}
              {params.incomeChangePercent}%
            </span>
          </div>
          <input
            type="range"
            min={-50}
            max={50}
            step={5}
            value={params.incomeChangePercent}
            onChange={(e) =>
              setParams((p) => ({
                ...p,
                incomeChangePercent: Number(e.target.value),
              }))
            }
            className="w-full accent-secondary h-1.5 bg-surface-container-highest rounded cursor-pointer"
          />
        </div>

        <div className="flex flex-col gap-1">
          <div className="flex justify-between text-xs font-mono-tabular">
            <span className="text-on-surface-variant">Corte de Despesas</span>
            <span className="text-primary font-semibold">
              -{params.expenseCutPercent}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={30}
            step={5}
            value={params.expenseCutPercent}
            onChange={(e) =>
              setParams((p) => ({
                ...p,
                expenseCutPercent: Number(e.target.value),
              }))
            }
            className="w-full accent-primary h-1.5 bg-surface-container-highest rounded cursor-pointer"
          />
        </div>
      </div>

      {/* Eventos Compostos */}
      <div className="pt-2 border-t border-white/8 flex flex-col gap-2">
        <span className="font-mono-tabular text-[10px] uppercase text-on-surface-variant tracking-wider">
          Eventos Compostos (Mês 1 a 6)
        </span>

        {params.events.map((ev) => (
          <div
            key={ev.id}
            className="px-2.5 py-1.5 rounded bg-surface-container-low border border-white/8 flex items-center justify-between gap-2 text-[11px]"
          >
            <div className="min-w-0">
              <div className="font-medium text-on-surface truncate">
                {ev.label}
              </div>
              <div className="font-mono-tabular text-[10px] text-on-surface-variant">
                M{ev.startMonth}–M{ev.endMonth}{' '}
                {ev.kind !== 'sabbatical' ? `• ${formatBRL(ev.monthlyAmount)}` : '• Renda R$0'}
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                setParams((p) => ({
                  ...p,
                  events: p.events.filter((item) => item.id !== ev.id),
                }))
              }
              className="text-on-surface-variant hover:text-terracotta cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}

        <div className="p-2.5 rounded-lg bg-surface-container-lowest border border-white/8 flex flex-col gap-2">
          <div className="grid grid-cols-2 gap-1.5">
            <select
              value={evKind}
              onChange={(e) => setEvKind(e.target.value as ScenarioEventKind)}
              className="px-2 py-1 rounded bg-surface-container border border-white/10 text-[11px] text-on-surface"
            >
              <option value="expense_delta">Nova Despesa/Parcela</option>
              <option value="income_delta">Choque de Renda (+/-)</option>
              <option value="sabbatical">Mês Sabático</option>
              <option value="one_off">Evento Pontual</option>
            </select>
            {evKind !== 'sabbatical' && (
              <input
                type="number"
                value={evAmount}
                onChange={(e) => setEvAmount(e.target.value)}
                placeholder="R$/mês"
                className="px-2 py-1 rounded bg-surface-container border border-white/10 text-[11px] font-mono-tabular text-on-surface"
              />
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <input
              placeholder="Descrição (ex: Parcela Mac)"
              value={evLabel}
              onChange={(e) => setEvLabel(e.target.value)}
              className="flex-1 min-w-0 px-2 py-1 rounded bg-surface-container border border-white/10 text-[11px] text-on-surface"
            />
            <select
              value={evStart}
              onChange={(e) => setEvStart(Number(e.target.value))}
              className="px-1.5 py-1 rounded bg-surface-container border border-white/10 text-[10px] font-mono-tabular text-on-surface"
            >
              {[1, 2, 3, 4, 5, 6].map((m) => (
                <option key={m} value={m}>
                  M{m}
                </option>
              ))}
            </select>
            <select
              value={evEnd}
              onChange={(e) => setEvEnd(Number(e.target.value))}
              className="px-1.5 py-1 rounded bg-surface-container border border-white/10 text-[10px] font-mono-tabular text-on-surface"
            >
              {[1, 2, 3, 4, 5, 6].map((m) => (
                <option key={m} value={m}>
                  M{m}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleAddEvent}
              className="p-1.5 rounded bg-secondary text-on-secondary cursor-pointer"
              title="Adicionar evento"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Live Impact Summary */}
      <div className="p-3.5 rounded-lg bg-surface-container-lowest border border-white/8 flex flex-col gap-2">
        <span className="font-mono-tabular text-[10px] uppercase text-on-surface-variant tracking-wider">
          Impacto da Simulação (Mês 6)
        </span>
        <div className="flex items-baseline justify-between">
          <span className="text-xs text-on-surface-variant">Mediana P50 Projetada</span>
          <span className="font-mono-tabular text-base font-semibold text-secondary">
            {formatBRL(projection.simulatedEndBalance)}
          </span>
        </div>
        <div className="flex items-baseline justify-between">
          <span className="text-xs text-on-surface-variant">Delta vs. Baseline</span>
          <span
            className={`font-mono-tabular text-xs font-semibold ${
              projection.endBalanceDelta >= 0 ? 'text-primary' : 'text-terracotta'
            }`}
          >
            {projection.endBalanceDelta >= 0 ? '+' : ''}
            {formatBRL(projection.endBalanceDelta)}
          </span>
        </div>
        <div className="flex items-baseline justify-between">
          <span className="text-xs text-on-surface-variant">Delta de Runway</span>
          <span
            className={`font-mono-tabular text-xs font-semibold ${
              runway.days - baselineRunway.days >= 0
                ? 'text-primary'
                : 'text-terracotta'
            }`}
          >
            {runway.days - baselineRunway.days >= 0 ? '+' : ''}
            {runway.days - baselineRunway.days} dias
          </span>
        </div>
        {projection.breachMonth && (
          <div className="mt-1 px-2 py-1 rounded bg-terracotta-soft text-terracotta font-mono-tabular text-[11px] font-semibold flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            Ponto de ruptura em {projection.breachMonth}
          </div>
        )}
      </div>

      {/* Cenários Salvos */}
      <div className="pt-2 border-t border-white/8 flex flex-col gap-2">
        <span className="font-mono-tabular text-[10px] uppercase text-on-surface-variant tracking-wider">
          Cenários Salvos
        </span>
        <div className="flex gap-1.5">
          <input
            placeholder="Nome do cenário..."
            value={scenarioName}
            onChange={(e) => setScenarioName(e.target.value)}
            className="flex-1 min-w-0 px-2.5 py-1 rounded bg-surface-container-lowest border border-white/10 text-[11px] text-on-surface"
          />
          <button
            type="button"
            onClick={() => {
              store.saveScenario(scenarioName || 'Cenário Simulado', params);
              setScenarioName('');
            }}
            className="px-2.5 py-1 rounded bg-surface-container-high border border-white/15 hover:border-primary text-[11px] text-on-surface inline-flex items-center gap-1 cursor-pointer"
          >
            <BookmarkPlus className="w-3.5 h-3.5 text-primary" />
            Salvar
          </button>
        </div>

        <div className="flex flex-col gap-1">
          {state.savedScenarios.map((scen) => (
            <div
              key={scen.id}
              className="flex items-center justify-between gap-2 text-[11px] bg-surface-container-low px-2.5 py-1.5 rounded border border-white/5"
            >
              <button
                type="button"
                onClick={() => setParams(scen.params)}
                className="text-left text-on-surface hover:text-primary truncate flex-1 cursor-pointer"
              >
                {scen.name}
              </button>
              <button
                type="button"
                onClick={() => store.deleteScenario(scen.id)}
                className="text-on-surface-variant hover:text-terracotta cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      {/* TOP WORKSPACE HEADER */}
      <header className="sticky top-0 z-40 bg-surface/90 backdrop-blur-xl border-b border-white/8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={onBackToLanding}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high border border-white/8 text-xs font-medium text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Landing</span>
            </button>

            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-primary" />
              <span className="font-bold text-base tracking-tight">
                FinTrack<span className="text-primary">Pro</span>
              </span>
            </div>

            {/* Mode Switcher: Demo vs Personal */}
            <div className="inline-flex items-center bg-surface-container-high p-0.5 rounded-lg border border-white/8">
              <button
                type="button"
                onClick={() => handleModeSwitch('demo')}
                className={`px-2.5 py-1 rounded text-[11px] font-mono-tabular transition-colors cursor-pointer ${
                  mode === 'demo'
                    ? 'bg-surface-container text-secondary font-semibold'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Modo Demo
              </button>
              <button
                type="button"
                onClick={() => handleModeSwitch('personal')}
                className={`px-2.5 py-1 rounded text-[11px] font-mono-tabular transition-colors cursor-pointer ${
                  mode === 'personal'
                    ? 'bg-surface-container text-primary font-semibold'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Meus Dados
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Free Regime Switcher */}
            <select
              aria-label="Regime Tributário"
              value={state.fiscalProfile.regime}
              onChange={(e) =>
                store.updateFiscalProfile({ regime: e.target.value as TaxRegime })
              }
              className="px-2.5 py-1.5 rounded-lg bg-surface-container-high border border-white/10 font-mono-tabular text-[11px] text-primary font-semibold cursor-pointer"
            >
              <option value="simples_nacional">Regime: Simples PJ</option>
              <option value="mei">Regime: MEI</option>
              <option value="pf_autonomo">Regime: Autônomo PF</option>
            </select>

            <button
              type="button"
              onClick={() => setOnboardingOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high border border-white/10 text-xs text-on-surface cursor-pointer"
            >
              <Database className="w-3.5 h-3.5 text-secondary" />
              <span className="hidden sm:inline">Calibrar</span>
            </button>

            {/* Scope Toggle PJ / PF */}
            <div className="inline-flex items-center bg-surface-container-high p-0.5 rounded-lg border border-white/8">
              {(
                [
                  { id: 'all', label: 'PJ+PF' },
                  { id: 'pj', label: 'PJ' },
                  { id: 'pf', label: 'PF' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setScope(item.id)}
                  className={`px-2 py-1 rounded text-[11px] font-mono-tabular transition-colors cursor-pointer ${
                    scope === item.id
                      ? 'bg-surface-container text-primary font-semibold'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setMobileSimOpen(true)}
              className="xl:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary/15 border border-secondary/30 text-secondary text-xs font-semibold cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              E se?
            </button>
          </div>
        </div>

        {/* Sub-navigation Tabs */}
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 flex items-center gap-2 border-t border-white/5 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`px-3 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'overview'
                ? 'border-primary text-primary'
                : 'border-transparent text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Visão Preditiva (BI)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('accounts')}
            className={`px-3 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'accounts'
                ? 'border-secondary text-secondary'
                : 'border-transparent text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Landmark className="w-3.5 h-3.5" />
            Contas &amp; Importar OFX/CSV
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('reconciliation')}
            className={`px-3 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'reconciliation'
                ? 'border-tertiary text-tertiary'
                : 'border-transparent text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Conciliação PJ↔PF
            {pendingReviewCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-tertiary/20 text-tertiary font-mono-tabular text-[10px]">
                {pendingReviewCount}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* MAIN WORKSPACE GRID */}
      <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 flex flex-col xl:flex-row gap-6 flex-1">
        {/* LEFT/CENTER ANALYTICAL CANVAS */}
        <div className="flex-1 flex flex-col gap-6 min-w-0">
          {activeTab === 'accounts' && (
            <AccountsOpenFinancePanel
              accounts={state.accounts}
              transactions={state.transactions}
              receivables={state.receivables}
              commitments={state.commitments}
              onAddAccount={store.addAccount}
              onUpdateAccount={store.updateAccount}
              onDeleteAccount={store.deleteAccount}
              onImportTransactions={store.importTransactions}
              onAddReceivable={store.addReceivable}
              onDeleteReceivable={store.deleteReceivable}
              onAddCommitment={store.addCommitment}
              onDeleteCommitment={store.deleteCommitment}
              onExportBackup={store.exportBackupJson}
              onImportBackup={store.importBackupJson}
            />
          )}

          {activeTab === 'reconciliation' && (
            <ReconciliationInbox
              transactions={state.transactions}
              onUpdateTransaction={store.updateTransaction}
            />
          )}

          {activeTab === 'overview' && (
            <>
              {/* Empty state helper when in Personal Mode with no history yet */}
              {mode === 'personal' && state.historicalMonths.length === 0 && (
                <div className="p-5 rounded-xl bg-secondary/10 border border-secondary/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex flex-col gap-1">
                    <span className="font-mono-tabular text-[11px] uppercase text-secondary font-semibold">
                      Workspace Pessoal Pronto
                    </span>
                    <p className="text-xs sm:text-sm text-on-surface">
                      Importe um extrato `.OFX` ou `.CSV` do seu banco ou calibre suas contas no
                      Onboarding para gerar a projeção real de 6 meses.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setActiveTab('accounts')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-secondary text-on-secondary text-xs font-bold cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Importar Extrato
                    </button>
                    <button
                      type="button"
                      onClick={() => setOnboardingOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-surface-container-high border border-white/15 text-xs font-semibold text-on-surface cursor-pointer"
                    >
                      Abrir Onboarding
                    </button>
                  </div>
                </div>
              )}

              {/* Fiscal Alerts Banner */}
              {runway.taxEstimate.alerts.length > 0 && (
                <div className="p-3.5 rounded-xl bg-surface-container-low border border-tertiary/25 flex items-start gap-2.5 text-xs text-tertiary">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="flex flex-col gap-0.5">
                    {runway.taxEstimate.alerts.map((alert) => (
                      <span key={alert}>{alert}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* 4 KPI CARDS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* KPI 1: Runway Pessoal */}
                <div className="bg-surface-container border border-white/8 rounded-xl p-4 sm:p-5 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular text-[10px] uppercase text-on-surface-variant tracking-wider">
                      Runway Pessoal
                    </span>
                    <div className="inline-flex bg-surface-container-high p-0.5 rounded border border-white/8">
                      <button
                        type="button"
                        onClick={() => setRunwayMode('normal')}
                        className={`px-1.5 py-0.5 rounded font-mono-tabular text-[9px] uppercase cursor-pointer ${
                          runwayMode === 'normal'
                            ? 'bg-surface-container text-primary font-semibold'
                            : 'text-on-surface-variant'
                        }`}
                      >
                        Normal
                      </button>
                      <button
                        type="button"
                        onClick={() => setRunwayMode('survival')}
                        className={`px-1.5 py-0.5 rounded font-mono-tabular text-[9px] uppercase cursor-pointer ${
                          runwayMode === 'survival'
                            ? 'bg-surface-container text-tertiary font-semibold'
                            : 'text-on-surface-variant'
                        }`}
                      >
                        Crise
                      </button>
                    </div>
                  </div>

                  <div className="flex items-baseline gap-2">
                    <span className="font-mono-tabular text-3xl font-bold text-primary">
                      {runway.months}
                    </span>
                    <span className="text-xs text-on-surface-variant">
                      meses ({runway.days}d)
                    </span>
                  </div>

                  <div className="w-full h-1.5 bg-surface-container-lowest rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        runway.status === 'safe'
                          ? 'bg-primary'
                          : runway.status === 'caution'
                            ? 'bg-secondary'
                            : 'bg-terracotta'
                      }`}
                      style={{ width: `${runwayProgressPercent}%` }}
                    />
                  </div>

                  <span className="font-mono-tabular text-[11px] text-on-surface-variant">
                    Custo seguro: {formatBRL(runway.safeMonthlyCost)}/mês
                  </span>
                </div>

                {/* KPI 2: Pró-Labore Equalizado */}
                <div className="bg-surface-container border border-white/8 rounded-xl p-4 sm:p-5 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tabular text-[10px] uppercase text-on-surface-variant tracking-wider">
                      Pró-Labore Equalizado
                    </span>
                    <span className="font-mono-tabular text-[10px] px-1.5 py-0.5 rounded bg-secondary/15 text-secondary">
                      Volat. {equalized.volatilityPercent}%
                    </span>
                  </div>

                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono-tabular text-2xl sm:text-3xl font-bold text-secondary">
                      {formatBRL(equalized.safeProLabore)}
                    </span>
                  </div>

                  <span className="font-mono-tabular text-[11px] text-on-surface-variant mt-auto">
                    Buffer PJ sugerido: +{formatBRL(equalized.bufferSuggestion)}/mês
                  </span>
                </div>

                {/* KPI 3: Disponível p/ Gastar Hoje */}
                <div className="bg-surface-container border border-white/8 rounded-xl p-4 sm:p-5 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tabular text-[10px] uppercase text-on-surface-variant tracking-wider">
                      Gasto Livre Seguro
                    </span>
                    <Wallet className="w-4 h-4 text-primary" />
                  </div>

                  <div className="flex items-baseline gap-2">
                    <span className="font-mono-tabular text-2xl sm:text-3xl font-bold text-on-surface">
                      {formatBRL(runway.guiltFreeSpend)}
                    </span>
                  </div>

                  <span className="font-mono-tabular text-[11px] text-on-surface-variant mt-auto">
                    Liquidez livre: {formatBRL(runway.liquidity.freeLiquidity)}
                  </span>
                </div>

                {/* KPI 4: Lockbox Tributário */}
                <div className="bg-surface-container border border-white/8 rounded-xl p-4 sm:p-5 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tabular text-[10px] uppercase text-on-surface-variant tracking-wider">
                      Lockbox ({REGIME_LABELS[state.fiscalProfile.regime]})
                    </span>
                    <Lock className="w-4 h-4 text-tertiary" />
                  </div>

                  <div className="flex items-baseline gap-2">
                    <span className="font-mono-tabular text-2xl sm:text-3xl font-bold text-tertiary">
                      {formatBRL(runway.taxEstimate.taxLockboxAmount)}
                    </span>
                  </div>

                  <span className="font-mono-tabular text-[11px] text-on-surface-variant mt-auto">
                    Alíquota efetiva est.: {runway.taxEstimate.effectiveRatePercent}%
                    {state.fiscalProfile.regime === 'mei'
                      ? ` • ${runway.taxEstimate.meiLimitUtilizationPercent}% teto MEI`
                      : ''}
                  </span>
                </div>
              </div>

              {/* CHART: FLUXO DE CAIXA MONTE CARLO P10/P50/P90 */}
              <div className="bg-surface-container border border-white/8 rounded-xl p-5 sm:p-6 flex flex-col gap-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-on-surface flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-secondary" />
                      Fluxo de Caixa Preditivo (Realizado vs. Monte Carlo P10/P50/P90)
                    </h2>
                    <p className="text-xs text-on-surface-variant mt-0.5">
                      Barras mostram receitas e despesas passadas; linha tracejada cinza é o
                      Baseline, linha ciano é a Mediana P50 simulada e área sombreada é o
                      intervalo P10–P90.
                    </p>
                  </div>

                  {projection.riskMonths.length > 0 ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-terracotta-soft text-terracotta font-mono-tabular text-xs font-semibold self-start">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Risco em {projection.riskMonths.join(', ')}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-primary/15 text-primary font-mono-tabular text-xs font-semibold self-start">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Caixa saudável nos próximos 6M
                    </span>
                  )}
                </div>

                <div className="w-full h-72 sm:h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                      data={projection.points}
                      margin={{ top: 10, right: 12, left: -10, bottom: 0 }}
                    >
                      <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                      <XAxis
                        dataKey="month"
                        stroke="#86948a"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis
                        stroke="#86948a"
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={formatCompactAxis}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#181b25',
                          border: '1px solid rgba(255,255,255,0.12)',
                          borderRadius: '8px',
                          fontFamily: 'JetBrains Mono, monospace',
                          fontSize: '12px',
                        }}
                        formatter={(value: unknown, name: unknown) => {
                          if (Array.isArray(value)) {
                            return [
                              `${formatBRL(Number(value[0]))} – ${formatBRL(Number(value[1]))}`,
                              'Intervalo P10–P90',
                            ];
                          }
                          const labelMap: Record<string, string> = {
                            income: 'Receita Realizada',
                            expenses: 'Despesas + Impostos',
                            baselineBalance: 'Baseline Sem Choques',
                            projectedBalance: 'Mediana P50 Simulada',
                          };
                          const key = String(name);
                          return [formatBRL(Number(value)), labelMap[key] ?? key];
                        }}
                      />
                      <ReferenceLine y={0} stroke="rgba(224, 122, 95, 0.5)" />
                      <Bar dataKey="income" fill="#4edea3" radius={[4, 4, 0, 0]} barSize={16} />
                      <Bar dataKey="expenses" fill="#e07a5f" radius={[4, 4, 0, 0]} barSize={16} />
                      <Area
                        type="monotone"
                        dataKey="confidenceRange"
                        stroke="none"
                        fill="#4cd7f6"
                        fillOpacity={0.14}
                      />
                      {isSimulated && (
                        <Line
                          type="monotone"
                          dataKey="baselineBalance"
                          stroke="#86948a"
                          strokeWidth={1.5}
                          strokeDasharray="3 3"
                          dot={false}
                        />
                      )}
                      <Line
                        type="monotone"
                        dataKey="projectedBalance"
                        stroke="#4cd7f6"
                        strokeWidth={2.5}
                        strokeDasharray="6 4"
                        dot={{ r: 3.5, fill: '#4cd7f6' }}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* BOTTOM ROW: EFFICIENCY MATRIX + TRANSACTIONS */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-surface-container border border-white/8 rounded-xl p-5 sm:p-6 flex flex-col gap-4">
                  <div>
                    <h2 className="text-base font-bold text-on-surface">
                      Matriz de Eficiência ({state.fiscalProfile.targets.fixed}/
                      {state.fiscalProfile.targets.variable}/
                      {state.fiscalProfile.targets.investments})
                    </h2>
                    <p className="text-xs text-on-surface-variant mt-0.5">
                      Transferências internas PJ↔PF são automaticamente excluídas para evitar
                      distorções.
                    </p>
                  </div>

                  <div className="flex flex-col gap-4 pt-1">
                    {efficiency.map((cat) => (
                      <div key={cat.id} className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-on-surface">{cat.label}</span>
                          <div className="flex items-center gap-2 font-mono-tabular">
                            <span className="text-on-surface-variant">
                              {formatBRL(cat.actualAmount)}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded font-semibold ${
                                cat.exceedsCeiling
                                  ? 'bg-terracotta-soft text-terracotta'
                                  : 'bg-primary/15 text-primary'
                              }`}
                            >
                              {cat.actualPercent}% / meta {cat.targetPercent}%
                            </span>
                          </div>
                        </div>

                        <div className="relative w-full h-2.5 bg-surface-container-lowest rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              cat.exceedsCeiling ? 'bg-terracotta' : 'bg-primary'
                            }`}
                            style={{ width: `${Math.min(100, cat.actualPercent)}%` }}
                          />
                        </div>

                        {cat.exceedsCeiling && (
                          <span className="font-mono-tabular text-[11px] text-terracotta">
                            {cat.id === 'investments'
                              ? `Abaixo do piso recomendado (${cat.historicalCeilingPercent}%)`
                              : `Acima do teto histórico (${cat.historicalCeilingPercent}%)`}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-surface-container border border-white/8 rounded-xl p-5 sm:p-6 flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-bold text-on-surface">
                        Lançamentos Recentes (PJ vs. PF)
                      </h2>
                      <p className="text-xs text-on-surface-variant mt-0.5">
                        {pendingReviewCount > 0
                          ? `${pendingReviewCount} itens aguardando conciliação`
                          : 'Todos os lançamentos conciliados'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('reconciliation')}
                      className="font-mono-tabular text-xs text-secondary hover:text-primary cursor-pointer"
                    >
                      Abrir Inbox →
                    </button>
                  </div>

                  {filteredTransactions.length === 0 ? (
                    <div className="py-8 text-center text-xs text-on-surface-variant">
                      Nenhum lançamento nesta visão. Importe um extrato na aba &quot;Contas &amp;
                      Importar OFX/CSV&quot;.
                    </div>
                  ) : (
                    <div className="flex flex-col divide-y divide-white/5">
                      {filteredTransactions.map((tx) => (
                        <div
                          key={tx.id}
                          className="py-2.5 flex items-center justify-between gap-3 text-xs hover:bg-white/[0.02] px-2 -mx-2 rounded transition-colors"
                        >
                          <div className="flex flex-col min-w-0">
                            <span className="text-on-surface font-medium truncate flex items-center gap-1.5">
                              {tx.isInternalTransfer && (
                                <ArrowLeftRight className="w-3 h-3 text-secondary shrink-0" />
                              )}
                              {tx.description}
                            </span>
                            <div className="flex items-center gap-2 mt-0.5 font-mono-tabular text-[10px] text-on-surface-variant">
                              <span>{tx.date}</span>
                              <span
                                className={`px-1.5 rounded uppercase ${
                                  tx.scope === 'pj'
                                    ? 'bg-secondary/15 text-secondary'
                                    : 'bg-surface-container-highest text-on-surface-variant'
                                }`}
                              >
                                {tx.scope}
                              </span>
                              <span>{tx.category}</span>
                            </div>
                          </div>

                          <span
                            className={`font-mono-tabular font-semibold shrink-0 ${
                              tx.isInternalTransfer
                                ? 'text-secondary'
                                : tx.amount > 0
                                  ? 'text-primary'
                                  : tx.category === 'Impostos'
                                    ? 'text-tertiary'
                                    : 'text-on-surface'
                            }`}
                          >
                            {tx.amount > 0 ? '+' : ''}
                            {formatBRL(tx.amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* DESKTOP RIGHT SIDEBAR: SIMULADOR "E SE?" */}
        <aside className="hidden xl:block w-80 shrink-0">
          <div className="sticky top-28 bg-surface-container border border-white/10 rounded-xl p-5 shadow-xl max-h-[calc(100vh-8rem)] overflow-y-auto">
            {simulatorContent}
          </div>
        </aside>
      </div>

      {/* MOBILE SIMULATOR DRAWER */}
      {mobileSimOpen && (
        <div className="fixed inset-0 z-50 xl:hidden flex justify-end bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-surface-container border-l border-white/10 h-full p-5 overflow-y-auto flex flex-col gap-4">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setMobileSimOpen(false)}
                className="p-1.5 rounded-lg bg-surface-container-high text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {simulatorContent}
          </div>
        </div>
      )}

      {/* ONBOARDING MODAL */}
      <OnboardingModal
        key={`${mode}-${onboardingOpen}`}
        isOpen={onboardingOpen}
        initialProfile={state.fiscalProfile}
        initialAccounts={state.accounts}
        initialCommitments={state.commitments}
        initialReceivables={state.receivables}
        onClose={() => setOnboardingOpen(false)}
        onComplete={(payload) => {
          store.completeOnboarding(payload);
          setOnboardingOpen(false);
        }}
      />
    </div>
  );
}
