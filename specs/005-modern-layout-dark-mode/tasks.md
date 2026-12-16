---

description: "Lista de tarefas ordenada por dependências para Modernização de Layout, Dark Mode e Gráficos"
---

# Tasks: Modernização de Layout, Dark Mode e Gráficos

**Input**: Design documents from `/specs/005-modern-layout-dark-mode/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/theme-and-layout-contracts.md`, `quickstart.md`

**Tests**: Suíte unitária Vitest dedicada em `flexi-train-reports/src/lib/__tests__/themePreferences.test.ts` (`T003`), além de portões completos (`T021`) para garantir zero regressões nos 48 testes existentes.

**Organization**: Tarefas organizadas por fase e história de usuário (`US1`, `US2`, `US3`, `US4`) para permitir entrega incremental e validação independente sem alterar dados existentes nem regras de negócio.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode executar em paralelo (arquivos distintos, sem dependência de tarefa incompleta)
- **[Story]**: História de usuário correspondente (`US1`, `US2`, `US3`, `US4`) — aplicada apenas às fases de história
- Todo item inclui caminhos exatos dos arquivos alvo no repositório

## Path Conventions

- Aplicação frontend e testes em `flexi-train-reports/`
- Scripts de verificação executados via `npm --prefix flexi-train-reports ...`

---

## Phase 1: Setup (Linha de Base)

**Purpose**: Confirmar linha de base saudável e presença das dependências existentes antes da modernização visual.

- [X] T001 Verificar linha de base de testes, lint e build em `flexi-train-reports/package.json` executando `npm --prefix flexi-train-reports test`, `npm --prefix flexi-train-reports run lint` e `npm --prefix flexi-train-reports run build` (confirmando `next-themes` `^0.3.0` já instalada sem adicionar novas dependências)

---

## Phase 2: Foundational (Núcleo Puro de Tema, Tokens Dual-Mode e Testes Vitest)

**Purpose**: Construir o módulo puro de tema/rotas/paletas gráficas testado em Vitest e a fundação de tokens CSS dual-mode (`:root` Claro + `.dark` Escuro refinado) que sustentam todas as histórias.

**⚠️ CRITICAL**: Nenhuma tarefa de interface (`US1`–`US4`) deve iniciar antes da conclusão desta fase.

- [X] T002 Criar módulo puro de preferência de tema, paleta gráfica e metadados de rotas em `flexi-train-reports/src/lib/themePreferences.ts` exportando `THEME_STORAGE_KEY = "fittracker-theme"`, `DEFAULT_THEME_MODE = "dark"`, `THEME_OPTIONS` (`"dark"` -> `"Escuro"`, `"light"` -> `"Claro"`, `"system"` -> `"Sistema"` com descrições em `pt-BR`), `normalizeThemeMode(value: unknown)` (fallback para `"dark"` se valor desconhecido/`null`), `resolveEffectiveTheme(mode, systemPrefersDark)`, `getChartThemeTokens(theme)` (`gridStroke`, `axisTickColor`, `cursorFill`, `tooltipBg`, `tooltipBorder`, `tooltipText`, `tooltipMuted`, `primary`, `primarySoft`, `secondary`, `tertiary`, `success`, `warning`, `danger`, `acwrZones`) e `resolveRouteMeta(pathname)` cobrindo `/`, `/students`, `/students/:id`, `/session`, `/parser`, `/workouts`, `/reports`, `/settings` e fallback
- [X] T003 Criar suíte unitária Vitest em `flexi-train-reports/src/lib/__tests__/themePreferences.test.ts` validando `normalizeThemeMode`, `resolveEffectiveTheme` nos modos `"dark"`, `"light"` e `"system"` acompanhando `systemPrefersDark`, contraste/distinção entre `getChartThemeTokens("dark")` e `getChartThemeTokens("light")`, e resolução de todas as rotas em `resolveRouteMeta` (depende de T002)
- [X] T004 [P] Configurar prevenção de FOUC em `flexi-train-reports/index.html` (`<html lang="pt-BR" class="dark">` + script síncrono protegido com `try/catch` lendo `localStorage["fittracker-theme"]` e `prefers-color-scheme`), definir tokens HSL separados para `:root` (Light Mode) e `.dark` (Dark Mode refinado obsidian-slate) + `tabular-nums` + `.card-fitness`/`.btn-fitness` modernizados + `@media (prefers-reduced-motion: reduce)` em `flexi-train-reports/src/index.css`, e alinhar gradientes/sombras em `flexi-train-reports/tailwind.config.ts`

**Checkpoint**: Núcleo de tema puro testado e design system dual-mode pronto para consumo nas interfaces.

---

## Phase 3: User Story 1 - Sistema de Tema Moderno com Dark Mode Refinado e Alternância de Aparência (Priority: P1) 🎯 MVP

**Goal**: Habilitar o sistema completo de aparência (**Escuro** como padrão refinado, **Claro** e **Sistema**) com persistência automática em todas as telas — incluindo carregamento, login/cadastro/redefinição de senha e configurações.

**Independent Test**: Alternar entre **Escuro**, **Claro** e **Sistema** em Configurações e Login, recarregar o navegador confirmando persistência imediata sem flash branco e leitura nítida em todos os cartões, inputs, botões e alertas.

### Implementation for User Story 1

- [X] T005 [P] [US1] Criar seletor reutilizável `ThemeToggle` em `flexi-train-reports/src/components/ThemeToggle.tsx` com props `{ variant?: "compact" | "cards"; align?: "start" | "end" }` integrando `useTheme` (`next-themes`) e `THEME_OPTIONS` (`Escuro`, `Claro`, `Sistema`) com ícones semânticos (`Moon`, `Sun`, `Monitor`) e indicação visual do modo ativo
- [X] T006 [US1] Envolver a aplicação em `<ThemeProvider attribute="class" defaultTheme="dark" enableSystem storageKey="fittracker-theme" disableTransitionOnChange>` na raiz de `flexi-train-reports/src/App.tsx` e substituir o estado de carregamento hardcoded `bg-[#0a0a0a] text-white` por tokens semânticos `bg-background text-foreground` (depende de T004, T005)
- [X] T007 [P] [US1] Adicionar seção **"Aparência & Tema"** com `<ThemeToggle variant="cards" />` e modernizar o layout de `flexi-train-reports/src/components/Settings.tsx` preservando integralmente o fluxo de conexão/QR Code do WhatsApp (depende de T005)
- [X] T008 [P] [US1] Modernizar telas de autenticação em `flexi-train-reports/src/components/Login.tsx` e `flexi-train-reports/src/components/ResetPassword.tsx` removendo cores escuras literais (`bg-[#...]` / `text-white` hardcoded), adicionando `<ThemeToggle variant="compact" align="end" />` no topo e refinando cartões e formulários em ambos os temas sem alterar validações ou chamadas Supabase Auth (depende de T005)

**Checkpoint**: User Story 1 (MVP de Dark/Light/System Mode persistente e moderno) funcional em todas as entradas do sistema.

---

## Phase 4: User Story 2 - Navegação Unificada, Cabeçalho Global e Layout Responsivo (Priority: P2)

**Goal**: Substituir o botão flutuante sobreposto por uma barra superior global limpa e responsiva integrada à barra lateral modernizada, funcionando perfeitamente de 360 px até desktop largo nos modos Escuro e Claro.

**Independent Test**: Percorrer todas as rotas autenticadas em desktop (sidebar expandida e recolhida) e mobile (360 px), confirmando ausência de controles sobrepostos, exibição correta do contexto da página/conta, alternância rápida de tema e botão `Sair` acessível.

### Implementation for User Story 2

- [X] T009 [P] [US2] Criar cabeçalho global sticky (`sticky top-0 z-30`) em `flexi-train-reports/src/components/AppHeader.tsx` exibindo `<SidebarTrigger />`, título/subtítulo/badge dinâmicos via `resolveRouteMeta(location.pathname)`, `<ThemeToggle variant="compact" align="end" />`, conta ativa (`identity.displayName || identity.email`) e botão `Sair` integrado sem cortes em larguras a partir de 360 px (depende de T002, T005)
- [X] T010 [US2] Integrar `<AppHeader />` no shell autenticado de `flexi-train-reports/src/App.tsx`, removendo o cabeçalho mobile duplicado e o container flutuante `absolute top-4 right-4 z-50` que sobrepunha o topo das páginas (depende de T006, T009)
- [X] T011 [P] [US2] Refinar hierarquia visual, estados ativo/hover/colapsado (`collapsible="icon"`) e contraste dual-mode em `flexi-train-reports/src/components/Sidebar.tsx`, aplicando `tabular-nums` nos cards de Resumo Rápido e preservando todas as rotas e comportamentos existentes no desktop e drawer mobile

**Checkpoint**: User Stories 1 e 2 funcionais com navegação global unificada e zero sobreposições visuais.

---

## Phase 5: User Story 3 - Gráficos Modernos e Legíveis em Todos os Painéis (Priority: P3)

**Goal**: Modernizar os gráficos Recharts do Dashboard e de todas as abas analíticas da Ficha do Aluno com gradientes suaves, grade discreta, números tabulares, tooltips enriquecidos e adaptação automática a Dark e Light Mode sem alterar cálculos.

**Independent Test**: Inspecionar o gráfico semanal do Dashboard e os gráficos da Ficha do Aluno nos modos Escuro e Claro, interagindo com tooltips e legendas e confirmando equivalência numérica 100% exata com os treinos reais salvos.

### Implementation for User Story 3

- [X] T012 [P] [US3] Criar utilitário de tema gráfico em `flexi-train-reports/src/components/charts/ChartTheme.tsx` exportando `useChartTheme()` (consumindo `useTheme()` + `getChartThemeTokens`) e `<ModernChartTooltip />` com superfície translúcida, bordas nítidas, `tabular-nums` e formatação amigável em ambos os temas (depende de T002)
- [X] T013 [US3] Modernizar cartões KPI (`tabular-nums`), estados vazios, ações rápidas e o gráfico **Performance Semanal** (gradiente vertical SVG, barras com cantos arredondados, cursor adaptativo e `<ModernChartTooltip />`) em `flexi-train-reports/src/components/Dashboard.tsx` preservando 100% dos cálculos reais de `useMetrics` e `buildWeeklyVolumeSeries` (depende de T012)
- [X] T014 [P] [US3] Atualizar os gráficos e medidor ACWR em `flexi-train-reports/src/components/student-analytics/OverviewSection.tsx` e `flexi-train-reports/src/components/student-analytics/LoadDistributionSection.tsx` para usar `useChartTheme()` e `<ModernChartTooltip />`, substituindo opacidades/cores literais por tokens adaptativos Dark/Light mantendo intactos os cálculos de `studentAnalytics.ts` (depende de T012)
- [X] T015 [P] [US3] Atualizar os gráficos de progressão 1RM, Pareto 80%, barra Prilepin e Pulso/Auditoria em `flexi-train-reports/src/components/student-analytics/StrengthAndPrilepinSection.tsx` e `flexi-train-reports/src/components/student-analytics/PulseAndAuditSection.tsx` para usar `useChartTheme()` e `<ModernChartTooltip />` nos modos Escuro e Claro mantendo fórmulas e auditoria 3x inalteradas (depende de T012)

**Checkpoint**: User Stories 1, 2 e 3 operacionais com todos os gráficos modernizados e totalmente adaptados a Dark e Light Mode.

---

## Phase 6: User Story 4 - Atualização Visual Completa das Telas com Preservação Integral das Funcionalidades (Priority: P4)

**Goal**: Harmonizar visualmente todas as demais telas, tabelas, formulários, sessões ao vivo, parser e relatórios sem qualquer regressão nem perda de legibilidade nas exportações/impressões.

**Independent Test**: Executar fluxo completo pelas telas de Alunos, Ficha do Aluno, Sessão de Treino, Parser Inteligente, Histórico, Relatórios e Cartões/Relatórios Exportáveis nos dois temas confirmando visual unificado e todas as ações funcionando normalmente.

### Implementation for User Story 4

- [X] T016 [P] [US4] Harmonizar espaçamentos, filtros, cartões, badges, tabelas e estados vazios em `flexi-train-reports/src/components/StudentList.tsx`, `flexi-train-reports/src/components/StudentDetails.tsx`, `flexi-train-reports/src/components/student-analytics/AnalyticsControlBar.tsx`, `flexi-train-reports/src/components/student-analytics/PeriodParserExportSection.tsx`, `flexi-train-reports/src/components/student-analytics/SessionHistorySection.tsx` e `flexi-train-reports/src/components/student-analytics/SessionDetailDrawer.tsx` preservando todas as ações e fluxos existentes
- [X] T017 [P] [US4] Harmonizar layout dual-mode, cartões de cronômetro/Bluetooth/parser e controles responsivos de `flexi-train-reports/src/components/WorkoutSession.tsx` e `flexi-train-reports/src/components/WorkoutParser.tsx` preservando cronômetro, descanso editável, monitor cardíaco Web Bluetooth, `prefillParser`, `editWorkout` e salvamento de treinos
- [X] T018 [P] [US4] Harmonizar cabeçalhos, filtros, cartões KPI (`tabular-nums`) e tabelas/listas em `flexi-train-reports/src/components/WorkoutHistory.tsx` e `flexi-train-reports/src/components/WorkoutReports.tsx` preservando consulta, edição, exclusão e filtros por período/aluno
- [X] T019 [P] [US4] Garantir superfícies de captura/exportação com contraste explícito e acabamento limpo independente do tema ativo da UI em `flexi-train-reports/src/components/WorkoutParserModel.tsx`, `flexi-train-reports/src/components/WorkoutResultPanel.tsx` e `flexi-train-reports/src/components/StudentMonthlyReport.tsx` preservando exportação PNG (`html2canvas`) e resumo para WhatsApp

**Checkpoint**: Todas as quatro histórias de usuário (`US1`–`US4`) integradas com layout coeso e preservação integral do sistema.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Auditoria final de tipagem, remoção de classes literais indesejadas e validação nos portões automatizados do projeto.

- [X] T020 [P] Auditar todos os arquivos criados e alterados em `flexi-train-reports/src/` confirmando zero `any` explícito, ausência de classes literais `bg-[#...]` / `text-white` indevidas fora das superfícies isoladas de exportação e verificação limpa de tipos em `npx --prefix flexi-train-reports tsc --noEmit -p flexi-train-reports/tsconfig.app.json`
- [X] T021 Executar portões completos (`npm --prefix flexi-train-reports test`, `npm --prefix flexi-train-reports run lint`, `npm --prefix flexi-train-reports run build`), conferir aderência aos cenários de `specs/005-modern-layout-dark-mode/quickstart.md` e marcar todas as tarefas concluídas `[X]` em `specs/005-modern-layout-dark-mode/tasks.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: Sem dependências — inicia em `T001`.
- **Phase 2 (Foundational)**: `T002` -> `T003`; `T004` em paralelo (`[P]`). **BLOQUEIA** `US1`–`US4`.
- **Phase 3 (`US1` - P1 🎯 MVP)**: `T005` -> `T006` (depende de `T004`, `T005`), `T007` (`[P]`, depende de `T005`), `T008` (`[P]`, depende de `T005`).
- **Phase 4 (`US2` - P2)**: `T009` -> `T010` (depende de `T006`, `T009`); `T011` em paralelo (`[P]`).
- **Phase 5 (`US3` - P3)**: `T012` -> `T013`, `T014` (`[P]`), `T015` (`[P]`).
- **Phase 6 (`US4` - P4)**: `T016`, `T017`, `T018`, `T019` podem executar em paralelo em arquivos distintos após `US1`/`US2`.
- **Phase 7 (Polish)**: `T020`–`T021` após todas as histórias.

### User Story Dependencies

- **US1 (P1)** é a base do sistema dual-mode (`ThemeProvider` + `ThemeToggle`).
- **US2 (P2)** integra `<ThemeToggle />` ao `<AppHeader />` em `App.tsx` (após `T005`, `T006`).
- **US3 (P3)** consome `themePreferences.ts` + `useTheme` via `ChartTheme.tsx` (após `T002`).
- **US4 (P4)** harmoniza as telas e exportações no sistema visual (após Phase 2 / US1–US2).

### Parallel Opportunities

- Em **Phase 2**: `T004` roda em paralelo com `T002`/`T003`.
- Em **Phase 3 (`US1`)**: `T007` (`Settings.tsx`) e `T008` (`Login.tsx` / `ResetPassword.tsx`) rodam em paralelo após `T005`.
- Em **Phase 4 (`US2`)**: `T009` (`AppHeader.tsx`) e `T011` (`Sidebar.tsx`) rodam em paralelo.
- Em **Phase 5 (`US3`)**: `T013`, `T014` e `T015` rodam em paralelo após `T012`.
- Em **Phase 6 (`US4`)**: `T016`, `T017`, `T018` e `T019` rodam em paralelo (conjuntos de arquivos disjuntos).

---

## Parallel Example: User Story 3 (`US3`)

```powershell
# Após concluir T012 (src/components/charts/ChartTheme.tsx), executar em paralelo:
# - T013: flexi-train-reports/src/components/Dashboard.tsx
# - T014: flexi-train-reports/src/components/student-analytics/OverviewSection.tsx + LoadDistributionSection.tsx
# - T015: flexi-train-reports/src/components/student-analytics/StrengthAndPrilepinSection.tsx + PulseAndAuditSection.tsx
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Concluir **Phase 1 (`T001`)** e **Phase 2 (`T002`–`T004`)**.
2. Concluir **Phase 3 (`US1`: `T005`–`T008`)**.
3. **STOP & VALIDATE**: Confirmar alternância Escuro / Claro / Sistema funcionando com persistência local, zero flash inicial e legibilidade total nas telas de entrada e configurações.

### Incremental Delivery

1. **Setup + Foundational** → Tokens HSL dual-mode (`:root` + `.dark`) e módulo puro testado em Vitest.
2. **US1 (P1)** → ThemeProvider, ThemeToggle, Login/Reset e Configurações com Aparência.
3. **US2 (P2)** → `AppHeader` integrado sem botão flutuante + `Sidebar` dual-mode responsiva.
4. **US3 (P3)** → `ChartTheme` unificado + gráficos modernos no Dashboard e Ficha do Aluno.
5. **US4 (P4)** → Harmonização visual de Alunos, Sessão ao Vivo, Parser, Histórico, Relatórios e isolamento de exportação.
6. **Polish (`T020`–`T021`)** → Auditoria final, `tsc`, `test`, `lint`, `build`.

---

## Notes

- Tarefas `[P]` atuam em arquivos distintos sem conflito de edição.
- Nenhuma migração Supabase nem nova dependência npm deve ser adicionada nesta entrega.
- Todos os cálculos de treino, parser, Bluetooth e relatórios permanecem 100% preservados.
