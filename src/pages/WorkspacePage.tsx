import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Lock,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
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
import {
  type AccountScope,
  HISTORICAL_CASHFLOW,
  INITIAL_LIQUID_NET_WORTH,
  INITIAL_TAX_LOCKBOX,
  RECENT_TRANSACTIONS,
} from '../data/mockFinancialData';
import {
  calculateEfficiencyMatrix,
  calculateRunway,
  formatBRL,
  generateCashflowProjection,
  type WhatIfParams,
} from '../engine/financialEngine';

interface WorkspacePageProps {
  onBackToLanding: () => void;
}

const DEFAULT_PARAMS: WhatIfParams = {
  monthlyContributionDelta: 0,
  incomeChangePercent: 0,
  expenseCutPercent: 0,
};

function formatCompactAxis(value: number): string {
  if (Math.abs(value) >= 1000) {
    return `R$${(value / 1000).toFixed(0)}k`;
  }
  return `R$${value}`;
}

export function WorkspacePage({ onBackToLanding }: WorkspacePageProps) {
  const [scope, setScope] = useState<AccountScope>('all');
  const [params, setParams] = useState<WhatIfParams>(DEFAULT_PARAMS);
  const [mobileSimOpen, setMobileSimOpen] = useState(false);

  const isSimulated =
    params.monthlyContributionDelta !== 0 ||
    params.incomeChangePercent !== 0 ||
    params.expenseCutPercent !== 0;

  const runway = useMemo(
    () => calculateRunway(INITIAL_LIQUID_NET_WORTH, HISTORICAL_CASHFLOW, params),
    [params]
  );

  const baselineRunway = useMemo(
    () => calculateRunway(INITIAL_LIQUID_NET_WORTH, HISTORICAL_CASHFLOW, DEFAULT_PARAMS),
    []
  );

  const chartData = useMemo(
    () => generateCashflowProjection(INITIAL_LIQUID_NET_WORTH, HISTORICAL_CASHFLOW, params),
    [params]
  );

  const efficiency = useMemo(
    () =>
      calculateEfficiencyMatrix(
        HISTORICAL_CASHFLOW[HISTORICAL_CASHFLOW.length - 1],
        params
      ),
    [params]
  );

  const filteredTransactions = useMemo(() => {
    if (scope === 'all') return RECENT_TRANSACTIONS;
    return RECENT_TRANSACTIONS.filter((tx) => tx.scope === scope);
  }, [scope]);

  const negativeRiskMonths = chartData.filter((d) => d.kind === 'projected' && d.hasNegativeRisk);
  const endProjectedBalance =
    chartData[chartData.length - 1]?.projectedBalance ?? INITIAL_LIQUID_NET_WORTH;

  const runwayProgressPercent = Math.min(100, Math.round((runway.days / 360) * 100));

  const simulatorContent = (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-secondary" />
          <h2 className="text-base font-bold text-on-surface">Simulador &quot;E se?&quot;</h2>
        </div>
        {isSimulated && (
          <button
            onClick={() => setParams(DEFAULT_PARAMS)}
            className="inline-flex items-center gap-1 text-xs font-mono-tabular text-secondary hover:text-primary transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Resetar
          </button>
        )}
      </div>

      <p className="text-xs text-on-surface-variant leading-relaxed">
        Teste decisões financeiras e veja o Runway e a projeção de 6 meses recalcularem em tempo
        real.
      </p>

      {/* Quick Presets */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() =>
            setParams({
              monthlyContributionDelta: 500,
              incomeChangePercent: 0,
              expenseCutPercent: 0,
            })
          }
          className="px-2.5 py-1.5 rounded bg-surface-container-high border border-white/10 hover:border-primary/50 text-[11px] font-mono-tabular text-on-surface transition-colors cursor-pointer"
        >
          +R$ 500 aporte/mês
        </button>
        <button
          onClick={() =>
            setParams({
              monthlyContributionDelta: 0,
              incomeChangePercent: -20,
              expenseCutPercent: 0,
            })
          }
          className="px-2.5 py-1.5 rounded bg-surface-container-high border border-white/10 hover:border-terracotta/60 text-[11px] font-mono-tabular text-on-surface transition-colors cursor-pointer"
        >
          Renda cair 20%
        </button>
      </div>

      {/* Sliders */}
      <div className="flex flex-col gap-4 pt-1">
        <div className="flex flex-col gap-1.5">
          <div className="flex justify-between text-xs font-mono-tabular">
            <span className="text-on-surface-variant">Aporte Mensal Extra</span>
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
              setParams((p) => ({ ...p, monthlyContributionDelta: Number(e.target.value) }))
            }
            className="w-full accent-primary h-1.5 bg-surface-container-highest rounded cursor-pointer"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex justify-between text-xs font-mono-tabular">
            <span className="text-on-surface-variant">Variação na Renda</span>
            <span
              className={`font-semibold ${
                params.incomeChangePercent < 0 ? 'text-terracotta' : 'text-secondary'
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
              setParams((p) => ({ ...p, incomeChangePercent: Number(e.target.value) }))
            }
            className="w-full accent-secondary h-1.5 bg-surface-container-highest rounded cursor-pointer"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex justify-between text-xs font-mono-tabular">
            <span className="text-on-surface-variant">Corte de Despesas</span>
            <span className="text-primary font-semibold">-{params.expenseCutPercent}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={30}
            step={5}
            value={params.expenseCutPercent}
            onChange={(e) =>
              setParams((p) => ({ ...p, expenseCutPercent: Number(e.target.value) }))
            }
            className="w-full accent-primary h-1.5 bg-surface-container-highest rounded cursor-pointer"
          />
        </div>
      </div>

      {/* Live Impact Summary */}
      <div className="p-4 rounded-lg bg-surface-container-lowest border border-white/8 flex flex-col gap-2.5">
        <span className="font-mono-tabular text-[10px] uppercase text-on-surface-variant tracking-wider">
          Impacto da Simulação (6 Meses)
        </span>
        <div className="flex items-baseline justify-between">
          <span className="text-xs text-on-surface-variant">Patrimônio Projetado</span>
          <span className="font-mono-tabular text-base font-semibold text-secondary">
            {formatBRL(endProjectedBalance)}
          </span>
        </div>
        <div className="flex items-baseline justify-between">
          <span className="text-xs text-on-surface-variant">Delta de Runway</span>
          <span
            className={`font-mono-tabular text-xs font-semibold ${
              runway.days - baselineRunway.days >= 0 ? 'text-primary' : 'text-terracotta'
            }`}
          >
            {runway.days - baselineRunway.days >= 0 ? '+' : ''}
            {runway.days - baselineRunway.days} dias
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      {/* TOP WORKSPACE HEADER */}
      <header className="sticky top-0 z-40 bg-surface/90 backdrop-blur-xl border-b border-white/8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 sm:gap-4">
            <button
              onClick={onBackToLanding}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high border border-white/8 text-xs font-medium text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Landing Page</span>
            </button>

            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-primary" />
              <span className="font-bold text-base tracking-tight">
                FinTrack<span className="text-primary">Pro</span>
              </span>
              <span className="hidden md:inline-block px-2 py-0.5 rounded bg-surface-container-high font-mono-tabular text-[10px] uppercase text-secondary border border-white/8">
                Workspace Analítico
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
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
                  onClick={() => setScope(item.id)}
                  className={`px-2.5 py-1 rounded text-[11px] font-mono-tabular transition-colors cursor-pointer ${
                    scope === item.id
                      ? 'bg-surface-container text-primary font-semibold'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Mobile Simulator Trigger */}
            <button
              onClick={() => setMobileSimOpen(true)}
              className="xl:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary/15 border border-secondary/30 text-secondary text-xs font-semibold cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              E se?
            </button>
          </div>
        </div>
      </header>

      {/* MAIN WORKSPACE GRID */}
      <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 flex flex-col xl:flex-row gap-6 flex-1">
        {/* LEFT/CENTER ANALYTICAL CANVAS */}
        <div className="flex-1 flex flex-col gap-6 min-w-0">
          {/* KPI STRIP */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* KPI 1: Runway Pessoal */}
            <div className="bg-surface-container border border-white/8 rounded-xl p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-mono-tabular text-[11px] uppercase text-on-surface-variant tracking-wider">
                  Índice de Sobrevivência (Runway)
                </span>
                <span
                  className={`px-2 py-0.5 rounded font-mono-tabular text-[10px] uppercase font-semibold ${
                    runway.status === 'safe'
                      ? 'bg-primary/15 text-primary'
                      : runway.status === 'caution'
                        ? 'bg-secondary/15 text-secondary'
                        : 'bg-terracotta-soft text-terracotta'
                  }`}
                >
                  {runway.days} Dias Seguros
                </span>
              </div>

              <div className="flex items-baseline gap-2">
                <span className="font-mono-tabular text-3xl font-bold text-primary">
                  {runway.months}
                </span>
                <span className="text-sm text-on-surface-variant">meses sem nova renda</span>
              </div>

              {/* Segmented Gauge */}
              <div className="w-full h-2 bg-surface-container-lowest rounded-full overflow-hidden">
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
                Custo de vida seguro: {formatBRL(runway.safeMonthlyCost)}/mês
              </span>
            </div>

            {/* KPI 2: Gasto Livre Seguro */}
            <div className="bg-surface-container border border-white/8 rounded-xl p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-mono-tabular text-[11px] uppercase text-on-surface-variant tracking-wider">
                  Disponível p/ Gastar Hoje
                </span>
                <Wallet className="w-4 h-4 text-secondary" />
              </div>

              <div className="flex items-baseline gap-2">
                <span className="font-mono-tabular text-3xl font-bold text-on-surface">
                  {formatBRL(runway.guiltFreeSpend)}
                </span>
              </div>

              <p className="text-xs text-on-surface-variant leading-relaxed mt-auto">
                Valor livre após descontar custos fixos, aportes e reserva tributária.
              </p>
            </div>

            {/* KPI 3: Lockbox Tributário */}
            <div className="bg-surface-container border border-white/8 rounded-xl p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-mono-tabular text-[11px] uppercase text-on-surface-variant tracking-wider">
                  Lockbox Tributário (PJ)
                </span>
                <Lock className="w-4 h-4 text-tertiary" />
              </div>

              <div className="flex items-baseline gap-2">
                <span className="font-mono-tabular text-3xl font-bold text-tertiary">
                  {formatBRL(INITIAL_TAX_LOCKBOX)}
                </span>
              </div>

              <p className="text-xs text-on-surface-variant leading-relaxed mt-auto">
                13% retidos automaticamente sobre recebíveis PJ para DAS/IRPF sem sustos.
              </p>
            </div>
          </div>

          {/* CHART 1: FLUXO DE CAIXA PROJETADO */}
          <div className="bg-surface-container border border-white/8 rounded-xl p-5 sm:p-6 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-on-surface flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-secondary" />
                  Fluxo de Caixa Projetado (Realizado vs. Previsto 6M)
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Barras mostram receitas e despesas realizadas; linha pontilhada e área sombreada
                  exibem a projeção patrimonial com intervalo de confiança.
                </p>
              </div>

              {negativeRiskMonths.length > 0 ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-terracotta-soft text-terracotta font-mono-tabular text-xs font-semibold self-start">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Risco de queda em {negativeRiskMonths.map((m) => m.month).join(', ')}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-primary/15 text-primary font-mono-tabular text-xs font-semibold self-start">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Caixa positivo nos próximos 6 meses
                </span>
              )}
            </div>

            <div className="w-full h-72 sm:h-80">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData} margin={{ top: 10, right: 12, left: -10, bottom: 0 }}>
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
                          'Intervalo de Confiança',
                        ];
                      }
                      const labelMap: Record<string, string> = {
                        income: 'Receita Realizada',
                        expenses: 'Despesas + Impostos',
                        projectedBalance: 'Patrimônio Projetado',
                      };
                      const key = String(name);
                      return [formatBRL(Number(value)), labelMap[key] ?? key];
                    }}
                  />
                  <ReferenceLine x="Nov" stroke="rgba(255,255,255,0.2)" strokeDasharray="3 3" />
                  <Bar dataKey="income" fill="#4edea3" radius={[4, 4, 0, 0]} barSize={18} />
                  <Bar dataKey="expenses" fill="#e07a5f" radius={[4, 4, 0, 0]} barSize={18} />
                  <Area
                    type="monotone"
                    dataKey="confidenceRange"
                    stroke="none"
                    fill="#4cd7f6"
                    fillOpacity={0.14}
                  />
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
            {/* MATRIZ DE EFICIÊNCIA 50/30/20 */}
            <div className="bg-surface-container border border-white/8 rounded-xl p-5 sm:p-6 flex flex-col gap-4">
              <div>
                <h2 className="text-base font-bold text-on-surface">
                  Matriz de Eficiência de Gastos (Meta 50 / 30 / 20)
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Comparativo entre sua distribuição atual e a meta ideal definida.
                </p>
              </div>

              <div className="flex flex-col gap-4 pt-1">
                {efficiency.map((cat) => (
                  <div key={cat.id} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-on-surface">{cat.label}</span>
                      <div className="flex items-center gap-2 font-mono-tabular">
                        <span className="text-on-surface-variant">{formatBRL(cat.actualAmount)}</span>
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
                          ? `Abaixo do piso mínimo recomendado (${cat.historicalCeilingPercent}%)`
                          : `Acima do teto histórico (${cat.historicalCeilingPercent}%)`}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* EXTRATO INTELIGENTE PJ vs PF */}
            <div className="bg-surface-container border border-white/8 rounded-xl p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-on-surface">
                    Lançamentos Classificados (PJ vs. PF)
                  </h2>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Separação automática via Open Finance em modo leitura.
                  </p>
                </div>
                <span className="font-mono-tabular text-[11px] text-secondary">
                  {filteredTransactions.length} itens
                </span>
              </div>

              <div className="flex flex-col divide-y divide-white/5">
                {filteredTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs hover:bg-white/[0.02] px-2 -mx-2 rounded transition-colors"
                  >
                    <div className="flex flex-col min-w-0">
                      <span className="text-on-surface font-medium truncate">{tx.description}</span>
                      <div className="flex items-center gap-2 mt-0.5 font-mono-tabular text-[10px] text-on-surface-variant">
                        <span>{tx.date}</span>
                        <span
                          className={`px-1.5 py-0.2 rounded uppercase ${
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
                        tx.amount > 0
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
            </div>
          </div>
        </div>

        {/* DESKTOP RIGHT SIDEBAR: SIMULADOR "E SE?" */}
        <aside className="hidden xl:block w-80 shrink-0">
          <div className="sticky top-22 bg-surface-container border border-white/10 rounded-xl p-5 shadow-xl">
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
    </div>
  );
}
