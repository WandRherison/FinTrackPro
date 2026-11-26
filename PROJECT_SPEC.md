# FinTrack Pro — Especificação de Design & Produto

> Documento de referência para o desenvolvimento do projeto pessoal de portfólio **FinTrack Pro**.

---

## 1. Visão Geral & Público-Alvo

- **Produto:** Plataforma web de finanças pessoais focada em previsibilidade financeira.
- **Público-alvo:** Profissionais autônomos, freelancers e investidores iniciantes que possuem **renda variável** e frequentemente misturam contas pessoais com despesas de trabalho.
- **Problema:** Aplicativos financeiros tradicionais apenas categorizam gastos passados (*"você gastou R$ 800 com alimentação"*). Para quem tem renda variável, olhar apenas para o retrovisor gera ansiedade: o usuário não sabe qual é o seu **"custo de vida seguro"**, quanto pode investir no mês sem ficar descoberto ou quanto tempo sua reserva de emergência realmente dura se a renda cair.
- **Proposta de Valor:** Transformar dados bancários brutos em **previsibilidade financeira**, combinando uma Landing Page focada em confiança, clareza e segurança de dados com um Workspace Analítico Principal.

---

## 2. Escopo do Protótipo

### 2.1. UI/UX — Site Institucional & Onboarding (Landing Page)

1. **Hero Section**
   - Foco em tranquilidade e controle.
   - Exemplo de headline: *"Transforme renda variável em previsibilidade. Saiba exatamente quanto você pode gastar e investir hoje."*
2. **Comparativo Visual (Planilha vs. FinTrack)**
   - Seção interativa onde o usuário alterna entre a visão caótica de uma planilha manual e a clareza automatizada da plataforma.
3. **Seção de Segurança & Open Finance**
   - Uso de ícones, microcopy tranquilizador e arquitetura limpa para explicar como a conexão bancária funciona apenas em **modo leitura**.

---

### 2.2. BI & Análise de Dados — O Painel de Previsibilidade (Workspace Analítico)

O dashboard deve fugir dos clichês de *"gráfico de pizza de gastos"* e focar em **fluxo de caixa, projeção e saúde financeira**:

1. **Índice de Sobrevivência (Runway Pessoal)**
   - Indicador principal mostrando em **meses/dias** quanto tempo o patrimônio líquido atual sustenta o custo de vida médio do usuário caso a renda zere hoje.
2. **Fluxo de Caixa Projetado (Realizado vs. Previsto)**
   - Gráfico combinado: barras para receitas/despesas realizadas + linha pontilhada com **intervalo de confiança** para os próximos **6 meses**, destacando meses onde há risco de saldo negativo.
3. **Matriz de Eficiência de Gastos (Fixos vs. Variáveis vs. Investimentos)**
   - Visualização comparando a distribuição atual do usuário contra a meta ideal definida por ele (ex: regra **50/30/20** adaptada), com alertas visuais quando uma categoria ultrapassa o teto histórico.

---

## 3. Diferenciais & Destaques para o Portfólio

1. **Psicologia das Cores e Empatia em Dados**
   - Finanças geram estresse. Evitar o "vermelho alarmista" em excesso.
   - Utilizar tons mais equilibrados (como **terracota** ou **âmbar suave**) para alertas.
   - Utilizar **tipografia tabular (`tabular-nums`)** para alinhar perfeitamente os valores monetários em tabelas, cards e KPIs.
2. **Simulador "E se?" (Análise de Cenários)**
   - Painel lateral interativo onde o usuário pode simular decisões (ex: *"E se eu aumentar meu aporte mensal em R$ 500?"* ou *"E se minha renda cair 20%?"*) e ver a linha de projeção patrimonial mudar em tempo real.
3. **Responsividade Analítica**
   - Adaptar os gráficos densos da versão Desktop para uma visualização limpa em Mobile, sem perder a legibilidade dos eixos, rótulos e interações.
