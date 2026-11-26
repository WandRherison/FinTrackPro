import { useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  EyeOff,
  Gauge,
  Landmark,
  Lock,
  PlayCircle,
  RefreshCw,
  Rocket,
  ShieldCheck,
  ShieldPlus,
  Star,
  TableProperties,
  Timer,
  TrendingUp,
  Wallet,
  XCircle,
} from 'lucide-react';
import { formatBRL } from '../engine/financialEngine';

interface LandingPageProps {
  onOpenWorkspace: () => void;
}

type ComparisonMode = 'both' | 'sheet' | 'pro';

export function LandingPage({ onOpenWorkspace }: LandingPageProps) {
  const [comparisonMode, setComparisonMode] = useState<ComparisonMode>('both');
  const [simBalance, setSimBalance] = useState<number>(60000);
  const [simBurn, setSimBurn] = useState<number>(8500);

  const rawRunway = simBurn > 0 ? simBalance / simBurn : 0;
  const runwayMonths = rawRunway.toFixed(1);
  const runwayDays = Math.round(rawRunway * 30);
  const safeSpend = Math.round(simBurn * 0.28);

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      {/* HEADER */}
      <header className="fixed top-0 left-0 right-0 w-full z-50 bg-surface/85 backdrop-blur-xl border-b border-white/5 shadow-[0_1px_12px_rgba(0,0,0,0.45)]">
        <div className="h-20 max-w-[1440px] mx-auto px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-8">
            <a href="#visao-geral" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center text-primary group-hover:bg-primary/25 transition-colors">
                <Activity className="w-5 h-5" />
              </div>
              <span className="text-lg font-bold tracking-tight text-on-surface">
                FinTrack<span className="text-primary">Pro</span>
              </span>
            </a>

            <nav className="hidden xl:flex items-center gap-6 text-sm text-on-surface-variant">
              <a href="#visao-geral" className="hover:text-on-surface transition-colors">
                Visão Geral
              </a>
              <a href="#comparativo-interativo" className="hover:text-on-surface transition-colors">
                Comparativo
              </a>
              <a href="#metodologia" className="hover:text-on-surface transition-colors">
                Metodologia Runway
              </a>
              <a href="#seguranca" className="hover:text-on-surface transition-colors">
                Segurança &amp; Open Finance
              </a>
              <a href="#simulador-rapido" className="hover:text-on-surface transition-colors">
                Simulador
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onOpenWorkspace}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-lg text-sm font-medium text-on-surface hover:text-primary border border-white/10 hover:border-secondary/50 transition-all cursor-pointer"
            >
              Acessar Workspace
            </button>
            <button
              onClick={onOpenWorkspace}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-primary-container text-on-primary-container text-sm font-bold rounded-lg shadow-[0_0_16px_rgba(16,185,129,0.3)] hover:brightness-110 transition-all cursor-pointer"
            >
              Explorar Painel BI
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="w-full pt-20 flex-1">
        {/* HERO SECTION */}
        <section
          id="visao-geral"
          className="relative w-full overflow-hidden bg-surface-container-lowest py-14 sm:py-20 px-4 sm:px-8"
        >
          <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[720px] h-[360px] bg-primary/10 rounded-full blur-[140px] pointer-events-none" />
          <div className="absolute top-1/3 -right-24 w-[420px] h-[420px] bg-secondary/10 rounded-full blur-[120px] pointer-events-none" />

          <div className="max-w-[1440px] mx-auto w-full flex flex-col gap-12 relative z-10">
            <div className="flex flex-col items-center text-center max-w-4xl mx-auto gap-6">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-surface-container-high border border-white/10 rounded-full">
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                <span className="font-mono-tabular text-[11px] uppercase text-primary tracking-widest font-semibold">
                  Open Finance com Inteligência Preditiva de Fluxo de Caixa
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-extrabold text-on-surface tracking-tight leading-tight">
                Transforme renda variável em{' '}
                <span className="text-primary">previsibilidade absoluta</span>. Saiba exatamente
                quanto pode gastar hoje.
              </h1>

              <p className="text-base sm:text-lg text-on-surface-variant max-w-2xl leading-relaxed">
                A primeira plataforma desenhada para autônomos, freelancers e consultores com renda
                oscilante. Conecte suas contas PJ e PF em modo leitura, separe despesas
                automaticamente e descubra seu Runway real sem abrir planilhas.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
                <button
                  onClick={onOpenWorkspace}
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-primary-container text-on-primary-container text-base font-bold rounded-lg shadow-xl hover:brightness-110 transition-all cursor-pointer"
                >
                  <Rocket className="w-5 h-5" />
                  Abrir Workspace Analítico
                </button>
                <a
                  href="#comparativo-interativo"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-surface-container text-on-surface text-base font-semibold rounded-lg border border-white/10 hover:bg-surface-container-high transition-colors"
                >
                  <PlayCircle className="w-5 h-5 text-secondary" />
                  Explorar Demonstração ao Vivo
                </a>
              </div>

              <div className="flex items-center gap-2 text-on-surface-variant font-mono-tabular text-xs">
                <CheckCircle2 className="w-4 h-4 text-primary" />
                Protótipo interativo com motor preditivo • Simulador &quot;E se?&quot; em tempo real
              </div>
            </div>

            {/* REALTIME TELEMETRY BAR */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-surface-container-low border border-white/8 p-6 rounded-xl shadow-md">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-surface-container-high flex items-center justify-center text-primary shrink-0">
                  <Wallet className="w-6 h-6" />
                </div>
                <div className="flex flex-col">
                  <span className="font-mono-tabular text-[11px] uppercase text-on-surface-variant tracking-wider">
                    Capital sob Gestão
                  </span>
                  <span className="font-mono-tabular text-2xl font-semibold text-on-surface">
                    R$ 84.219.400+
                  </span>
                  <span className="text-xs text-primary flex items-center gap-1 mt-0.5">
                    <TrendingUp className="w-3.5 h-3.5" /> +34% MoM
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-surface-container-high flex items-center justify-center text-secondary shrink-0">
                  <Timer className="w-6 h-6" />
                </div>
                <div className="flex flex-col">
                  <span className="font-mono-tabular text-[11px] uppercase text-on-surface-variant tracking-wider">
                    Runway Médio Alcançado
                  </span>
                  <span className="font-mono-tabular text-2xl font-semibold text-on-surface">
                    9.4 Meses
                  </span>
                  <span className="text-xs text-secondary flex items-center gap-1 mt-0.5">
                    <ShieldPlus className="w-3.5 h-3.5" /> Zero estresse com boletos
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-surface-container-high flex items-center justify-center text-tertiary shrink-0">
                  <Star className="w-6 h-6 fill-tertiary" />
                </div>
                <div className="flex flex-col">
                  <span className="font-mono-tabular text-[11px] uppercase text-on-surface-variant tracking-wider">
                    Avaliação Comprovada
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tabular text-2xl font-semibold text-on-surface">
                      4.9 / 5.0
                    </span>
                    <div className="flex text-tertiary">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-tertiary" />
                      ))}
                    </div>
                  </div>
                  <span className="text-xs text-on-surface-variant mt-0.5">
                    Validado por 1.400+ consultores PJ
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* INTERACTIVE COMPARATOR SECTION */}
        <section id="comparativo-interativo" className="w-full py-16 px-4 sm:px-8 bg-surface">
          <div className="max-w-[1440px] mx-auto flex flex-col gap-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="flex flex-col gap-2">
                <span className="font-mono-tabular text-xs uppercase text-secondary font-semibold tracking-wider">
                  Paradigmas Financeiros
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold text-on-surface">
                  Planilha Caótica vs. FinTrack Pro Preditivo
                </h2>
                <p className="text-sm sm:text-base text-on-surface-variant max-w-xl">
                  Veja a transição entre a instabilidade manual e o domínio analítico do seu
                  patrimônio autônomo.
                </p>
              </div>

              {/* Mode Toggle */}
              <div className="inline-flex items-center bg-surface-container-high p-1 rounded-lg border border-white/8 self-start md:self-auto">
                {(
                  [
                    { id: 'both', label: 'Lado a Lado' },
                    { id: 'sheet', label: 'Apenas Planilha' },
                    { id: 'pro', label: 'Apenas FinTrack' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setComparisonMode(tab.id)}
                    className={`px-3.5 py-1.5 font-mono-tabular text-xs rounded transition-all cursor-pointer ${
                      comparisonMode === tab.id
                        ? 'bg-surface-container text-on-surface font-semibold shadow-sm'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div
              className={`grid grid-cols-1 ${
                comparisonMode === 'both' ? 'lg:grid-cols-2' : 'lg:grid-cols-1 max-w-3xl mx-auto w-full'
              } gap-6 items-stretch`}
            >
              {/* LEFT: Spreadsheet Nightmare */}
              {comparisonMode !== 'pro' && (
                <div className="flex flex-col bg-surface-container-lowest border border-white/8 rounded-xl p-6 shadow-xl">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
                    <div className="flex items-center gap-2">
                      <TableProperties className="w-5 h-5 text-terracotta" />
                      <span className="text-lg font-semibold text-on-surface">
                        A Visão Caótica da Planilha Manual
                      </span>
                    </div>
                    <span className="px-2.5 py-1 bg-terracotta/15 text-terracotta font-mono-tabular text-[10px] uppercase rounded font-semibold">
                      Desatualizado há 15 dias
                    </span>
                  </div>

                  <div className="bg-surface-container-high rounded-lg p-4 flex flex-col gap-2 font-mono-tabular text-xs text-on-surface-variant overflow-x-auto">
                    <div className="flex items-center justify-between p-2 bg-surface-container rounded text-terracotta">
                      <span className="truncate">D14: SOMA(Receitas_Julho_Contrato)</span>
                      <span className="font-bold bg-tertiary/15 px-2 py-0.5 rounded text-tertiary">
                        #REF!
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-2 bg-surface-container rounded opacity-85">
                      <span className="truncate">12/08: PIX Almoço + Gasolina PJ/PF</span>
                      <span className="text-tertiary">- R$ 184,20 (?)</span>
                    </div>
                    <div className="flex items-center justify-between p-2 bg-surface-container rounded text-terracotta">
                      <span className="truncate">F8: Provisão DAS MEI/Simples Nacional</span>
                      <span className="font-bold bg-tertiary/15 px-2 py-0.5 rounded text-tertiary">
                        #VALOR!
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-2 bg-surface-container rounded opacity-75">
                      <span className="truncate">Outubro: Contrato Cliente Alpha (Renovação?)</span>
                      <span className="italic text-on-surface-variant">Não preenchido</span>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-col gap-3 text-sm">
                    <div className="flex items-start gap-2.5">
                      <AlertCircle className="w-5 h-5 text-terracotta shrink-0 mt-0.5" />
                      <p className="text-on-surface">
                        <strong>Ansiedade Crônica:</strong> Toda compra acima de R$ 500 gera
                        insegurança de não conseguir cobrir custos no próximo trimestre sem job novo.
                      </p>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <RefreshCw className="w-5 h-5 text-terracotta shrink-0 mt-0.5" />
                      <p className="text-on-surface">
                        <strong>Mistura PJ x PF:</strong> O pró-labore nunca é constante; retiradas
                        arbitrárias corroem a reserva de emergência da empresa.
                      </p>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <XCircle className="w-5 h-5 text-terracotta shrink-0 mt-0.5" />
                      <p className="text-on-surface">
                        <strong>Falta de Visão Futura:</strong> Zero previsão para os meses vazios.
                        Você só descobre o buraco no caixa quando o saldo zera.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* RIGHT: FinTrack Pro Clarity */}
              {comparisonMode !== 'sheet' && (
                <div className="flex flex-col bg-surface-container border border-primary/20 rounded-xl p-6 shadow-xl">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-primary" />
                      <span className="text-lg font-semibold text-on-surface">
                        A Clareza Automatizada da FinTrack Pro
                      </span>
                    </div>
                    <span className="px-2.5 py-1 bg-primary/15 text-primary font-mono-tabular text-[10px] uppercase rounded font-semibold flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary animate-ping" />
                      Live Sync Open Finance
                    </span>
                  </div>

                  <div className="bg-surface-container-high rounded-lg p-4 flex flex-col gap-2 mb-4">
                    <span className="font-mono-tabular text-[10px] uppercase text-on-surface-variant tracking-wider">
                      Disponível para Gastar Sem Culpa Hoje
                    </span>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-mono-tabular text-3xl font-semibold text-primary">
                        R$ 4.250,00
                      </span>
                      <span className="font-mono-tabular text-[11px] px-2 py-0.5 bg-primary/10 text-primary rounded">
                        Blindado contra impostos
                      </span>
                    </div>
                    <div className="w-full bg-surface-container-lowest h-2 rounded-full overflow-hidden mt-1">
                      <div className="bg-primary h-full rounded-full w-3/4" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mb-6">
                    <div className="p-3 bg-surface-container-low rounded-lg flex flex-col">
                      <span className="font-mono-tabular text-[10px] uppercase text-on-surface-variant">
                        Classificação PJ vs PF
                      </span>
                      <span className="text-sm font-semibold text-on-surface mt-1">
                        100% Automática
                      </span>
                      <span className="font-mono-tabular text-[11px] text-secondary">
                        0 horas em extratos
                      </span>
                    </div>
                    <div className="p-3 bg-surface-container-low rounded-lg flex flex-col">
                      <span className="font-mono-tabular text-[10px] uppercase text-on-surface-variant">
                        Alerta Preditivo
                      </span>
                      <span className="text-sm font-semibold text-on-surface mt-1">
                        45 Dias de Antecedência
                      </span>
                      <span className="font-mono-tabular text-[11px] text-tertiary">
                        Ação rápida garantida
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 text-sm">
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                      <p className="text-on-surface">
                        <strong>Tranquilidade Absoluta:</strong> Seu pró-labore é equalizado
                        automaticamente pelo algoritmo com base na volatilidade sazonal.
                      </p>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <Lock className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                      <p className="text-on-surface">
                        <strong>Lockbox Tributário Automático:</strong> Os 12% a 18% devidos do
                        Simples/IRPF são retidos virtualmente na hora em que o Pix cai.
                      </p>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <Gauge className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                      <p className="text-on-surface">
                        <strong>Runway em Dias Exatos:</strong> Você sabe ao milímetro quantos dias
                        sobrevive caso pause todos os projetos hoje.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* METODOLOGIA RUNWAY */}
        <section id="metodologia" className="w-full py-16 px-4 sm:px-8 bg-surface-container-low">
          <div className="max-w-[1440px] mx-auto flex flex-col gap-10">
            <div className="max-w-2xl flex flex-col gap-2">
              <span className="font-mono-tabular text-xs uppercase text-primary font-semibold tracking-wider">
                Ciência Financeira de Ponta
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-on-surface">
                Como o Algoritmo FinTrack Pro Calcula seu Runway Pessoal
              </h2>
              <p className="text-sm sm:text-base text-on-surface-variant">
                Renda não linear não se gerencia com médias simples. Nossa arquitetura analisa
                dispersão, volatilidade e sazonalidade dos seus últimos 12 meses.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="flex flex-col bg-surface-container border border-white/8 p-6 rounded-xl gap-4">
                <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center text-primary font-mono-tabular font-bold">
                  01
                </div>
                <h3 className="text-lg font-semibold text-on-surface">Desvio Padrão Móvel</h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  O motor ignora o otimismo ingênuo de meses de faturamento recorde. Ele calcula a
                  dispersão de recebíveis PJ para definir o piso de segurança de renda nos trimestres
                  de baixa.
                </p>
                <div className="mt-auto p-3 bg-surface-container-lowest rounded font-mono-tabular text-xs text-secondary">
                  σ = √[Σ(x - μ)² / N] → Buffer Dinâmico
                </div>
              </div>

              <div className="flex flex-col bg-surface-container border border-white/8 p-6 rounded-xl gap-4">
                <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center text-secondary font-mono-tabular font-bold">
                  02
                </div>
                <h3 className="text-lg font-semibold text-on-surface">Equalização de Pró-Labore</h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  Em vez de transferir todo o lucro para a conta física no fim do mês, o sistema dita
                  o teto de retirada mensal seguro, alimentando uma reserva de amortecimento nos
                  picos de entrada.
                </p>
                <div className="mt-auto p-3 bg-surface-container-lowest rounded font-mono-tabular text-xs text-primary">
                  Retirada Ideal: Estabilidade 100% linear
                </div>
              </div>

              <div className="flex flex-col bg-surface-container border border-white/8 p-6 rounded-xl gap-4">
                <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center text-tertiary font-mono-tabular font-bold">
                  03
                </div>
                <h3 className="text-lg font-semibold text-on-surface">
                  Simulação de Estresse (Zero-Income)
                </h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  O painel recalcula diariamente o horizonte de sobrevivência caso nenhum novo
                  contrato seja assinado, permitindo negociar prazos e honorários sem o desespero do
                  caixa zerado.
                </p>
                <div className="mt-auto p-3 bg-surface-container-lowest rounded font-mono-tabular text-xs text-tertiary">
                  Zero-Income Horizon: 284 Dias Blindados
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECURITY & OPEN FINANCE */}
        <section id="seguranca" className="w-full py-16 px-4 sm:px-8 bg-surface">
          <div className="max-w-[1440px] mx-auto flex flex-col gap-10">
            <div className="flex flex-col items-center text-center max-w-3xl mx-auto gap-2">
              <span className="font-mono-tabular text-xs uppercase text-secondary font-semibold tracking-wider">
                Engenharia de Proteção Bancária
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-on-surface">
                Seus dados blindados. Conexão bancária 100% somente leitura.
              </h2>
              <p className="text-sm sm:text-base text-on-surface-variant">
                Você tem a mesma segurança criptográfica das instituições financeiras tier-1, sem
                jamais fornecer suas senhas transacionais.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="flex flex-col bg-surface-container-low border border-white/8 p-6 rounded-xl gap-4">
                <div className="w-12 h-12 rounded-lg bg-surface-container-high flex items-center justify-center text-primary">
                  <EyeOff className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-semibold text-on-surface">Apenas Modo Leitura</h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  Impossível movimentar saldo, realizar transferências Pix ou agendar pagamentos.
                  Conectamos apenas para puxar extratos com autorização revogável a qualquer
                  segundo.
                </p>
                <div className="mt-auto flex items-center gap-1.5 text-primary font-mono-tabular text-xs">
                  <Lock className="w-3.5 h-3.5" /> Zero Acesso Transacional
                </div>
              </div>

              <div className="flex flex-col bg-surface-container-low border border-white/8 p-6 rounded-xl gap-4">
                <div className="w-12 h-12 rounded-lg bg-surface-container-high flex items-center justify-center text-secondary">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-semibold text-on-surface">
                  Criptografia Militar Ponta a Ponta
                </h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  Padrão AES-256 bits em repouso e TLS 1.3 em trânsito. Infraestrutura homologada
                  SOC2 Type II e em total conformidade com a Lei Geral de Proteção de Dados (LGPD).
                </p>
                <div className="mt-auto flex items-center gap-1.5 text-secondary font-mono-tabular text-xs">
                  <ShieldCheck className="w-3.5 h-3.5" /> Padrão Bancário Global
                </div>
              </div>

              <div className="flex flex-col bg-surface-container-low border border-white/8 p-6 rounded-xl gap-4">
                <div className="w-12 h-12 rounded-lg bg-surface-container-high flex items-center justify-center text-primary">
                  <Landmark className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-semibold text-on-surface">
                  Open Finance Regulamentado BACEN
                </h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  Conexões nativas autorizadas sob a Resolução Conjunta BCB nº 1. Sincronize contas
                  PJ e PF dos maiores players do mercado com um clique.
                </p>
                <div className="mt-auto flex items-center gap-1.5 text-primary font-mono-tabular text-xs">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Resolução BCB 32 Cumprida
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center gap-4 pt-2">
              <span className="font-mono-tabular text-[11px] uppercase text-on-surface-variant tracking-wider font-semibold">
                Homologado e integrado via Open Finance Brasil
              </span>
              <div className="flex flex-wrap items-center justify-center gap-3 text-on-surface-variant font-mono-tabular text-xs font-semibold">
                {[
                  'Nubank PJ/PF',
                  'Itaú Personnalité & Empresas',
                  'Banco Inter',
                  'Bradesco PJ',
                  'Cora Bank',
                  'Santander',
                  'C6 Bank',
                ].map((bank) => (
                  <div
                    key={bank}
                    className="px-4 py-2 bg-surface-container border border-white/5 rounded-lg"
                  >
                    {bank}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* INTERACTIVE RUNWAY SIMULATOR */}
        <section id="simulador-rapido" className="w-full py-16 px-4 sm:px-8 bg-surface-container-lowest">
          <div className="max-w-[1440px] mx-auto bg-surface-container border border-white/8 p-6 sm:p-10 rounded-xl shadow-xl flex flex-col lg:flex-row gap-8 items-center">
            <div className="flex flex-col gap-4 flex-1 w-full">
              <span className="font-mono-tabular text-xs uppercase text-primary font-semibold tracking-wider">
                Simulador de Runway Instantâneo
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-on-surface">
                Descubra sua autonomia sem precisar de planilhas
              </h2>
              <p className="text-sm sm:text-base text-on-surface-variant">
                Arraste seus dados básicos para ver como o algoritmo isola o montante seguro e
                planeja os meses sem novo contrato.
              </p>

              <div className="flex flex-col gap-5 pt-2">
                <div className="flex flex-col gap-2">
                  <div className="flex justify-between font-mono-tabular text-xs sm:text-sm">
                    <span className="text-on-surface-variant">Saldo Atual (PJ + PF Disponível)</span>
                    <span className="text-on-surface font-semibold">{formatBRL(simBalance)}</span>
                  </div>
                  <input
                    type="range"
                    min={10000}
                    max={250000}
                    step={5000}
                    value={simBalance}
                    onChange={(e) => setSimBalance(Number(e.target.value))}
                    className="w-full accent-primary h-2 bg-surface-container-highest rounded cursor-pointer"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex justify-between font-mono-tabular text-xs sm:text-sm">
                    <span className="text-on-surface-variant">
                      Custo Fixo Mensal Consolidado (Moradia, Despesas PJ, DAS)
                    </span>
                    <span className="text-on-surface font-semibold">{formatBRL(simBurn)}</span>
                  </div>
                  <input
                    type="range"
                    min={3000}
                    max={35000}
                    step={500}
                    value={simBurn}
                    onChange={(e) => setSimBurn(Number(e.target.value))}
                    className="w-full accent-secondary h-2 bg-surface-container-highest rounded cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* Result Terminal Display */}
            <div className="w-full lg:w-96 bg-surface-container-high border border-white/10 p-6 rounded-xl flex flex-col gap-4 shadow-inner">
              <div className="flex items-center justify-between">
                <span className="font-mono-tabular text-[11px] uppercase text-on-surface-variant">
                  Diagnóstico Preditivo
                </span>
                <span
                  className={`px-2 py-0.5 font-mono-tabular text-[10px] rounded uppercase font-semibold ${
                    runwayDays >= 180
                      ? 'bg-primary/20 text-primary'
                      : runwayDays >= 90
                        ? 'bg-secondary/20 text-secondary'
                        : 'bg-tertiary/20 text-tertiary'
                  }`}
                >
                  {runwayDays >= 180 ? 'Modo Seguro' : runwayDays >= 90 ? 'Atenção' : 'Reserva Curta'}
                </span>
              </div>

              <div className="flex flex-col">
                <span className="font-mono-tabular text-[11px] uppercase text-on-surface-variant">
                  Seu Runway Calculado
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="font-mono-tabular text-4xl font-semibold text-primary">
                    {runwayMonths}
                  </span>
                  <span className="text-sm text-on-surface">meses</span>
                </div>
                <span className="font-mono-tabular text-xs text-on-surface-variant mt-1">
                  ~{runwayDays} dias de autonomia total
                </span>
              </div>

              <div className="p-3.5 bg-surface-container-lowest rounded-lg flex flex-col gap-1">
                <span className="font-mono-tabular text-[10px] uppercase text-on-surface-variant">
                  Gasto Livre Recomendado / Mês
                </span>
                <span className="font-mono-tabular text-xl text-secondary font-semibold">
                  {formatBRL(safeSpend, true)}
                </span>
                <span className="font-mono-tabular text-[11px] text-on-surface-variant">
                  Sem comprometer seu fundo de reserva
                </span>
              </div>

              <button
                onClick={onOpenWorkspace}
                className="w-full py-2.5 bg-primary-container text-on-primary-container text-sm font-bold rounded-lg text-center shadow-md hover:brightness-110 transition-all cursor-pointer"
              >
                Abrir Análise Completa no Workspace
              </button>
            </div>
          </div>
        </section>

        {/* FINAL CONVERSION BANNER */}
        <section className="w-full py-16 px-4 sm:px-8 bg-surface relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-secondary/5 to-transparent pointer-events-none" />
          <div className="max-w-[1440px] mx-auto bg-surface-container-high border border-white/10 p-8 sm:p-10 rounded-xl shadow-xl relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex flex-col gap-2 max-w-2xl">
              <span className="font-mono-tabular text-xs uppercase text-primary font-semibold">
                Início Imediato
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-on-surface">
                Pare de tentar prever seu fluxo de caixa na adivinhação.
              </h2>
              <p className="text-sm sm:text-base text-on-surface-variant">
                Junte-se a mais de 1.400 freelancers e consultores que dormem tranquilos sabendo
                exatamente o fôlego financeiro de sua operação.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2 text-on-surface-variant font-mono-tabular text-xs">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-primary" /> 14 dias de teste grátis
                </span>
                <span className="flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4 text-primary" /> Não requer cartão de crédito
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2 w-full md:w-auto shrink-0">
              <button
                onClick={onOpenWorkspace}
                className="px-8 py-4 bg-primary-container text-on-primary-container text-base font-bold rounded-lg text-center shadow-xl hover:brightness-110 transition-all cursor-pointer"
              >
                Acessar Workspace Analítico
              </button>
              <span className="text-center font-mono-tabular text-[11px] text-on-surface-variant">
                Protótipo interativo completo
              </span>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="w-full bg-surface-container-lowest text-on-surface-variant border-t border-white/5">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 flex flex-col gap-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 py-4 bg-surface-container-low px-6 rounded-xl border border-white/5">
            <div className="flex items-center gap-2.5">
              <Landmark className="w-4 h-4 text-primary shrink-0" />
              <span className="font-mono-tabular text-[11px] uppercase text-on-surface font-semibold">
                Regulado BACEN / Res. BCB 32
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-secondary shrink-0" />
              <span className="font-mono-tabular text-[11px] uppercase text-on-surface font-semibold">
                Certificação ISO/IEC 27001
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <Lock className="w-4 h-4 text-primary shrink-0" />
              <span className="font-mono-tabular text-[11px] uppercase text-on-surface font-semibold">
                Criptografia AES-256
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-secondary shrink-0" />
              <span className="font-mono-tabular text-[11px] uppercase text-on-surface font-semibold">
                Open Finance Brasil Compliance
              </span>
            </div>
          </div>

          <div className="flex flex-col md:flex-row items-center justify-between gap-4 pt-4 text-xs text-on-surface-variant">
            <span>© 2026 FinTrack Pro — Projeto Pessoal de Portfólio (UI/UX &amp; BI).</span>
            <span className="font-mono-tabular uppercase">São Paulo • Brasil</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
