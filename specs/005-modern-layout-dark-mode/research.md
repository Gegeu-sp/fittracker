# Research & Technical Decisions: Modernização de Layout, Dark Mode e Gráficos

**Feature**: `005-modern-layout-dark-mode`  
**Date**: 2026-12-16  
**Status**: Concluído (todos os pontos técnicos resolvidos sem `NEEDS CLARIFICATION`)

---

## 1. Provedor de Tema e Persistência de Aparência

- **Decision**: Adotar `next-themes` (`^0.3.0`, já instalado em `flexi-train-reports/package.json` e já utilizado por `src/components/ui/sonner.tsx`) envolvendo a raiz em `src/App.tsx` com `attribute="class"`, `defaultTheme="dark"`, `enableSystem`, `storageKey="fittracker-theme"`, combinado com `<html lang="pt-BR" class="dark">` e um script mínimo pré-pintura em `flexi-train-reports/index.html` para sincronizar a classe `.dark` antes da primeira renderização.
- **Rationale**:
  - `tailwind.config.ts` já utiliza `darkMode: ["class"]`.
  - `next-themes` já faz parte das dependências de produção e `ui/sonner.tsx` já lê `useTheme()`, portanto não há introdução de nenhuma dependência npm nova (Princípio VI / YAGNI).
  - O script síncrono no `<head>` lê `localStorage.getItem("fittracker-theme")` + `window.matchMedia("(prefers-color-scheme: dark)")` para impedir flash branco (FOUC) ao abrir em Dark Mode ou flash escuro ao recarregar em Light Mode.
- **Alternatives considered**:
  - *Contexto React customizado manual*: rejeitado por duplicar detecção de `matchMedia`, sincronização entre abas e integração já existente com `sonner.tsx`.
  - *Persistir tema no banco Supabase*: rejeitado por exigir migração SQL desnecessária e atrasar a aplicação visual antes da autenticação (tela de Login/Reset também precisa respeitar o tema escolhido).

## 2. Sistema Dual-Mode em Camadas (Dark Mode Refinado + Light Mode)

- **Decision**: Estruturar tokens semânticos HSL em `flexi-train-reports/src/index.css` separando explicitamente `:root` (Light Mode — superfície alabastro `220 20% 97%`, cartões brancos elevados, texto grafite profundo, laranja de alto contraste `26 95% 48%` para WCAG AA) e `.dark` (Dark Mode refinado — canvas obsidian-slate `224 24% 7%`, cartões elevados `224 22% 11%`, destaque `224 20% 15%`, bordas nítidas `222 18% 20%`, laranja energético `28 100% 54%`, brilho sutil no hover). Adicionar utilitário de números tabulares (`tabular-nums`) para KPIs/gráficos e `@media (prefers-reduced-motion: reduce)` para suavizar animações quando configurado no SO.
- **Rationale**:
  - Atualmente `src/index.css` define apenas `:root` escuro hardcoded (preto chapado `0 0% 4%`), sem suporte real a `.dark` vs claro, e telas como `App.tsx`, `Login.tsx` e `ResetPassword.tsx` usam classes literais como `bg-[#0a0a0a]` ou `text-white`.
  - Elevar a base do Dark Mode de cinza neutro puro para slate-obsidiana com camadas distintas melhora legibilidade, profundidade e aparência contemporânea sem perder a identidade esportiva laranja do FitTracker Pro.
- **Alternatives considered**:
  - *Inverter cores com `filter: invert()`*: rejeitado por distorcer avatares, gráficos e identidade da marca.
  - *Manter apenas modo escuro sem alternância*: rejeitado pelos requisitos explicitados (`FR-001` a `FR-003`) que pedem suporte completo a Escuro, Claro e Sistema.

## 3. Shell Global Unificado e Remoção do Botão Flutuante

- **Decision**: Criar `flexi-train-reports/src/components/AppHeader.tsx` (`sticky top-0 z-30 backdrop-blur-md`) unificando desktop e mobile dentro de `App.tsx`: exibe gatilho do menu (`<SidebarTrigger />`), título/subtítulo dinâmico da rota ativa (`resolveRouteMeta`), indicador compacto da conta autenticada (`identity.email || identity.displayName`), seletor rápido `<ThemeToggle variant="compact" />` e botão de saída (`Sair`) alinhado no fluxo do cabeçalho. Remover completamente o container flutuante `absolute top-4 right-4 z-50` em `App.tsx` e refinar a `Sidebar.tsx` para suportar Light e Dark mantendo todo o texto preto sobre botão ativo laranja ou contraste equivalente acessível.
- **Rationale**:
  - O botão `Sair` flutuante em `absolute top-4 right-4 z-50` sobrepunha ações no canto superior direito de páginas como `StudentDetails` e `WorkoutSession`.
  - Unificar desktop e mobile em um `AppHeader` elimina duplicação de controles, dá acesso em 1 clique ao tema e organiza o respiro visual das páginas.
- **Alternatives considered**:
  - *Mover botão `Sair` apenas para o rodapé da Sidebar*: rejeitado em parte porque no modo recolhido e no mobile o usuário precisa de saída visível e imediata, enquanto no cabeçalho global ela nunca se sobrepõe ao conteúdo nem some no modo colapsado.

## 4. Linguagem Moderna e Adaptativa para Gráficos (Recharts)

- **Decision**: Centralizar tokens cromáticos e auxiliares de gráficos em `src/lib/themePreferences.ts` (`getChartThemeTokens(resolvedTheme)`) e `src/components/charts/ChartTheme.tsx` (`useChartTheme()` + `<ModernChartTooltip />`), aplicando:
  - Gradientes SVG suaves em `AreaChart` e `BarChart` (`Dashboard.tsx`, `OverviewSection.tsx`, `LoadDistributionSection.tsx`, `PulseAndAuditSection.tsx`).
  - Linhas de grade horizontais discretas adaptadas ao tema, eixos sem linhas pesadas com fontes `tabular-nums`, cursores translúcidos coerentes com Dark/Light (`cursorFill`) e tooltips com vidro fosco, borda sutil, indicador colorido por série e unidade formatada.
  - Substituição de `rgba(255,255,255,0.05)` / `#888888` literais por tokens dinâmicos vindos de `useChartTheme()`.
- **Rationale**:
  - Garante uniformidade visual entre o gráfico semanal do `Dashboard.tsx` e os painéis avançados da ficha do aluno (`student-analytics/`), mantendo intacta toda a matemática em `studentAnalytics.ts`, `studentPeriodExport.ts` e `weeklyVolume.ts`.
- **Alternatives considered**:
  - *Trocar Recharts por outra biblioteca de gráficos*: rejeitado para preservar zero dependências novas, manter estabilidade das 5 abas recém-entregues e cumprir o Princípio VI.

## 5. Isolamento Visual de Cartões Exportáveis e Impressos

- **Decision**: Garantir que superfícies capturadas para imagem/compartilhamento (`WorkoutParserModel.tsx` / `WorkoutResultPanel.tsx` / `StudentMonthlyReport.tsx`) mantenham contraste explícito independente do tema ativo da UI (ou estilos isolados para captura/exportação com `html2canvas`), evitando que texto claro em Light Mode ou texto escuro em Dark Mode comprometa a exportação.
- **Rationale**:
  - `html2canvas` renderiza estilos computados da árvore DOM; sem superfície e cor de texto autocontidas no container exportado, alternar para Light Mode pode tornar cartões escuros inconsistentes ou texto branco ilegível em fundo branco.
- **Alternatives considered**:
  - *Restringir exportação ao modo escuro*: rejeitado pela `FR-014` e `SC-006`, que exigem legibilidade independente do tema escolhido.

## 6. Escopo Não Destrutivo e Garantias de Regressão

- **Decision**: Manter inalterados banco de dados Supabase, políticas RLS, hooks de dados (`apiAlunos`, `apiWorkouts`, `apiAuth`, `apiWhatsapp`, `useMetrics`), lógica de parser/sessão/analytics (`workoutParserModel.ts`, `studentAnalytics.ts`, `studentPeriodExport.ts`, `heartRateBluetooth.ts`, `sessionTimers.ts`, `authValidation.ts`) e rotas existentes. Adicionar testes unitários em `flexi-train-reports/src/lib/__tests__/themePreferences.test.ts` e validar todos os testes existentes.
- **Rationale**:
  - Atende integralmente ao pedido do usuário (*"sem mexer no que esta funcionando no app"*) e aos Princípios I, III e V da Constituição.
