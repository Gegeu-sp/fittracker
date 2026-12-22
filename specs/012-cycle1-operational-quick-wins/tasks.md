---

description: "Lista de tarefas ordenada e acionável para a feature 012-cycle1-operational-quick-wins"
---

# Tasks: Ciclo 1 — Ganhos Rápidos Operacionais sem Alterar o Banco

**Input**: Documentos de design em `/specs/012-cycle1-operational-quick-wins/`  
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/cycle1-contracts.md`, `quickstart.md`

**Tests**: Incluídos conforme Princípio V da Constituição FitTracker v1.0.0 (toda lógica pura de domínio em `src/lib/` deve possuir testes Vitest automatizados).

**Organization**: Tarefas agrupadas por User Story (`US1`–`US4`) para permitir entrega incremental e validação independente. **Zero migrações de banco de dados** e **zero novas dependências npm**.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode ser executada em paralelo (arquivos distintos, sem dependência de tarefa pendente)
- **[Story]**: User Story correspondente (`[US1]`, `[US2]`, `[US3]`, `[US4]`)
- Todos os caminhos são relativos à raiz do repositório (`flexi-train-reports/...`)

---

## Phase 1: Setup

**Purpose**: Confirmar a linha de base de testes antes das alterações do Ciclo 1.

- [X] T001 Confirmar baseline dos testes unitários existentes executando `npm --prefix flexi-train-reports test`

---

## Phase 2: Foundational (Pré-requisitos Bloqueantes)

**Purpose**: Infraestrutura compartilhada de domínio (PSE, WhatsApp rápido `wa.me` e CSS de impressão) exigida por múltiplas User Stories.

**⚠️ CRITICAL**: Nenhuma User Story deve iniciar antes da conclusão desta fase.

- [X] T002 [P] Estender `SessionTelemetry` (`rpe: number | null`, `rpeLabel: string | null`, `hasRpe: boolean`) e `parseSessionTelemetry` em `flexi-train-reports/src/lib/studentAnalytics.ts` extraindo `PSE:\s*(\d{1,2})\s*\/\s*10(?:\s*\(([^)]+)\))?` (aceitando apenas inteiros `1..10`) e cobrir com testes em `flexi-train-reports/src/lib/__tests__/studentAnalytics.test.ts`
- [X] T003 [P] Estender `BuildSessionNotesParams` e `buildSessionNotes` em `flexi-train-reports/src/lib/sessionTimers.ts` adicionando `sessionRpe?: number | null` gravado como `"PSE: X/10 (Rótulo)"` sempre que `1..10` (mesmo se `includeAutoSummary === false`) e adicionar testes em `flexi-train-reports/src/lib/__tests__/sessionTimers.test.ts`
- [X] T004 [P] Estender `SessionDraft`, `hasMeaningfulSessionDraft` e `loadSessionDraft` em `flexi-train-reports/src/lib/sessionDraft.ts` adicionando `sessionRpe?: number | null` retrocompatível com `SESSION_DRAFT_SCHEMA_VERSION = 1` (sanitizando apenas inteiros `1..10` ou `null`) e cobrir com testes em `flexi-train-reports/src/lib/__tests__/sessionDraft.test.ts`
- [X] T005 [P] Criar módulo puro `flexi-train-reports/src/lib/whatsappShare.ts` com `resolveStudentPhone` (prioridade `whatsapp` → `telefone` → `none`; remove não dígitos, prefixa DDI `55` para 10–11 dígitos, mantém `55` com 12–13 dígitos, trata `< 8` dígitos como `"none"`), `buildWhatsAppShareUrl` (`https://wa.me/${normalized}?text=...` ou `https://wa.me/?text=...`) e `formatSessionShareText` (formatação numérica `pt-BR`), mais testes unitários em `flexi-train-reports/src/lib/__tests__/whatsappShare.test.ts`
- [X] T006 [P] Adicionar regras `@media print` em `flexi-train-reports/src/index.css` para ocultar navegação lateral, cabeçalho e controles interativos (`.no-print`) e exibir exclusivamente áreas marcadas para impressão limpa (`.print-only-report` / `.print-area`) em papel A4

**Checkpoint**: Fundação pronta — User Stories `US1`, `US2`, `US3` e `US4` podem avançar de forma independente (ou em paralelo).

---

## Phase 3: User Story 1 - Histórico Filtrável, Inspecionável e Acionável (`M1`) (Priority: P1) 🎯 MVP

**Goal**: Permitir busca textual sem acento/caixa, filtros combináveis (aluno, período + personalizado, tipo de treino) com recálculo dos cards de resumo, visualização lateral reutilizando `SessionDetailDrawer` e botão **"Carregar na Sessão ao Vivo"**.

**Independent Test**: Abrir `/workouts`, combinar busca textual + aluno + período (`7d`/`30d`/`90d`/`all`/`custom`) + tipo, validar alerta de intervalo inválido (`customStartDate > customEndDate`), clicar em **Limpar filtros**, abrir o painel lateral de um treino conferindo exercícios/séries/volume/duração/FC/PSE e acionar **Carregar na Sessão ao Vivo** validando que `/session` recebe aluno, tipo e roteiro preenchidos.

- [X] T007 [US1] Criar módulo puro `flexi-train-reports/src/lib/historyFiltering.ts` com `normalizeSearchText`, `DEFAULT_HISTORY_FILTERS`, `extractWorkoutTypes`, `isHistoryDateRangeInvalid` (`customStartDate > customEndDate` quando ambos preenchidos), `filterWorkouts` (busca em `aluno.nome`, `tipo_treino`, `observacoes` e `exercise.nome`; períodos `"7d" | "30d" | "90d" | "all" | "custom"`), `hasActiveHistoryFilters` e `toNormalizedSessionFromWorkout`
- [X] T008 [P] [US1] Criar suíte de testes unitários `flexi-train-reports/src/lib/__tests__/historyFiltering.test.ts` cobrindo busca sem acento/caixa, combinação de filtros, validação de intervalo personalizado inválido, extração ordenada de tipos e conversão para `NormalizedSession` (incluindo PSE)
- [X] T009 [US1] Atualizar `flexi-train-reports/src/components/student-analytics/SessionDetailDrawer.tsx` adicionando props opcionais `student?: { nome?: string; whatsapp?: string | null; telefone?: string | null } | null` e `onLoadInLiveSession?: (workout: WorkoutWithDetails) => void`, exibição de badge de **PSE** quando `session.telemetry.hasRpe`, botão **"Abrir no WhatsApp"** (exibindo número priorizado ou aviso de escolha manual) e botão opcional **"Sessão ao Vivo"**
- [X] T010 [US1] Atualizar `flexi-train-reports/src/components/WorkoutHistory.tsx` integrando busca textual, filtros combináveis (aluno, período predefinido/personalizado com alerta de intervalo inválido e tipo de treino), botão **Limpar filtros**, estado vazio amigável, abertura do `SessionDetailDrawer` sem sair da página e ação **"Sessão ao Vivo"** navegando via `navigate("/session", { state: { loadWorkout: workout } })`

**Checkpoint**: User Story 1 (`M1`) concluída e testável de forma independente como MVP.

---

## Phase 4: User Story 2 - Sessão ao Vivo com Comparativo Anterior, Ajuste Rápido e PSE (`M2`) (Priority: P1)

**Goal**: Exibir a última execução registrada de cada exercício do mesmo aluno durante a aula, oferecer ajuste rápido por série (`±2 kg`, `±1 rep`) sincronizado em tempo real com o texto e o volume, e permitir selecionar **PSE (1–10)** salva no rascunho e nas observações da sessão.

**Independent Test**: Abrir `/session` (direto ou via "Carregar na Sessão ao Vivo" do Histórico), selecionar aluno com treinos prévios, conferir badge **"Última vez: ..."**, clicar em `−2 kg`/`+2 kg` e `−1`/`+1 rep` validando clamp (`>= 0 kg`, `>= 1 rep`, preservando `a/b`) e recálculo instantâneo do volume/roteiro, escolher `PSE 8`, recarregar a página confirmando restauração do rascunho, salvar e verificar a PSE no Histórico/drawer.

- [X] T011 [US2] Criar módulo puro `flexi-train-reports/src/lib/sessionLiveHelpers.ts` com `PSE_SCALE` (escala CR-10 `1..10` com rótulo e descrição `pt-BR`), `DEFAULT_WEIGHT_STEP_KG = 2`, `getPseEntry`, `formatPseSummary`, `normalizeExerciseKey`, `findLastExerciseExecutionMap` (mais recente por `data_treino`, desempate por `created_at` desc) e `adjustWorkoutSetInText` (clamp `weight >= 0` com até 2 casas decimais, `reps >= 1`, preservando formato unilateral `a/b` e retornando `workoutText` inalterado para índices inválidos)
- [X] T012 [P] [US2] Criar suíte de testes unitários `flexi-train-reports/src/lib/__tests__/sessionLiveHelpers.test.ts` cobrindo escala PSE, normalização sem acento/caixa, busca da última execução, ajuste de carga/reps, preservação de formato unilateral `10/10`, clamp mínimo e índices fora do limite
- [X] T013 [US2] Atualizar `flexi-train-reports/src/components/WorkoutSession.tsx` para consumir `location.state.loadWorkout` (serializando exercícios via `serializeWorkoutToText` na data local de hoje e limpando `history.replaceState`), e persistir/restaurar/descartar `sessionRpe` junto ao `SessionDraft`
- [X] T014 [US2] Atualizar `flexi-train-reports/src/components/session/SessionParserSection.tsx` adicionando `sessionRpe: number | null` em `SessionParserFormState` (repassado para `buildSessionNotes`), exibindo badge da última execução via `["student-workouts", selectedAlunoId]`, controles rápidos `−2 kg`/`+2 kg` e `−1`/`+1 rep` por série com labels acessíveis e seletor opcional de **PSE (1–10)** com rótulo descritivo e botão **Limpar**

**Checkpoint**: User Stories 1 e 2 (`M1` e `M2`) funcionando de forma independente e integradas no fluxo Histórico → Sessão ao Vivo.

---

## Phase 5: User Story 3 - Relatórios Mensais Completos com Seletor de Mês, PRs e Exportação (`M4`) (Priority: P2)

**Goal**: Evoluir o Relatório Mensal do aluno com seletor de mês/ano, frequência semanal, distribuição por tipo, **Recordes Pessoais (PRs)** comparados ao histórico anterior e impressão/PDF limpa; e adicionar filtro por aluno, exportação **CSV (`pt-BR`)** e impressão/PDF em Relatórios Gerais.

**Independent Test**: Abrir **Relatório Mensal** em `/students/:id`, alternar entre meses anteriores e atual validando KPIs, distribuição e PRs (`Novo Recorde` vs `Primeiro Registro` ignorando cargas `0 kg`), testar **Imprimir / PDF**; em `/reports`, filtrar por aluno combinado ao período, exportar **CSV** (acento e colunas intactas no Excel) e testar **Imprimir / PDF**.

- [X] T015 [US3] Criar módulo puro `flexi-train-reports/src/lib/monthlyReportExport.ts` com `listAvailableMonths`, `computeStudentMonthlyReport` (KPIs, `avgSessionsPerWeek`, `typeBreakdown`, PRs elegíveis apenas com `weightKg > 0` e `effectiveReps > 0` comparados estritamente a `data_treino < "${yearMonth}-01"` distinguindo `"pr"` vs `"first_record"`), `formatMonthlyReportShareText` (numeração `pt-BR`), `escapeCsvCell` e `buildReportsCsv` (UTF-8 BOM `\uFEFF`, separador `;`, CRLF e cabeçalhos `Data;Aluno;Tipo de Treino;Exercícios;Séries;Repetições;Volume (kg);Duração (min);FC Média (bpm);PSE;Observações`)
- [X] T016 [P] [US3] Criar suíte de testes unitários `flexi-train-reports/src/lib/__tests__/monthlyReportExport.test.ts` cobrindo meses disponíveis, relatório vazio, PRs vs primeiro registro, exclusão de carga `0 kg`, texto `pt-BR` e escape CSV com `;`, aspas e quebras de linha
- [X] T017 [P] [US3] Estender `computeReportsSummary` em `flexi-train-reports/src/lib/dashboardMetrics.ts` com parâmetro opcional `alunoId?: string` (filtrando quando definido e `!== "all"`, mantendo compatibilidade retroativa) e adicionar teste em `flexi-train-reports/src/lib/__tests__/dashboardMetrics.test.ts`
- [X] T018 [US3] Atualizar `flexi-train-reports/src/components/StudentMonthlyReport.tsx` adicionando seletor de mês/ano (`listAvailableMonths`), KPIs completos, distribuição por tipo, seção de PRs (`Novo Recorde` / `Primeiro Registro`), estado vazio com atalho para mês atual, botões **Copiar**, **Abrir no WhatsApp** (com número priorizado ou aviso de seleção manual) e **Imprimir / PDF** com layout limpo `.print-area`
- [X] T019 [US3] Atualizar `flexi-train-reports/src/components/WorkoutReports.tsx` adicionando filtro opcional por aluno combinado ao período (`computeReportsSummary`), botão **Exportar CSV** (download direto `.csv` usando `buildReportsCsv`) e botão **Imprimir / PDF** com layout limpo `.print-area`

**Checkpoint**: User Story 3 (`M4`) completa com exportação CSV e impressão/PDF limpa nos dois relatórios.

---

## Phase 6: User Story 4 - Compartilhamento Rápido via WhatsApp sem Servidor Externo (`F7`) (Priority: P2)

**Goal**: Garantir ação **"Abrir no WhatsApp"** (`wa.me`) no Parser de Treinos (além do Relatório Mensal e do `SessionDetailDrawer` já entregues), priorizando `whatsapp` → `telefone`, exibindo o destino ao professor e convivendo intacta com a Evolution API opcional.

**Independent Test**: Sem Evolution API configurada, abrir `/parser` com treino reconhecido, testar aluno com `whatsapp` + `telefone` (confirma prioridade `whatsapp` e exibição do número) e aluno sem telefone (confirma aviso e link `https://wa.me/?text=...`), confirmando que o envio de cartão em imagem opcional permanece intacto quando configurado.

- [X] T020 [US4] Atualizar `flexi-train-reports/src/components/parser/WorkoutResultPanel.tsx` e `flexi-train-reports/src/components/WorkoutParser.tsx` adicionando botão **"Abrir no WhatsApp"** (sempre habilitado quando há treino parseado), exibindo o número de destino resolvido por `resolveStudentPhone` (ou aviso de escolha manual quando `"none"`), reutilizando `formatWorkoutShareText` e preservando intacto o envio de imagem via Evolution API
- [X] T021 [P] [US4] Atualizar `flexi-train-reports/src/components/StudentDetails.tsx` garantindo que `student` (`nome`, `whatsapp`, `telefone`) seja passado ao `SessionDetailDrawer` para habilitar o botão **"Abrir no WhatsApp"** também no histórico individual do aluno

**Checkpoint**: Todas as 4 User Stories (`M1`, `M2`, `M4`, `F7`) funcionando de forma independente e integrada.

---

## Phase 7: Polish & Verification

**Purpose**: Verificação completa dos portões de qualidade e critérios ponta a ponta sem alterações no banco de dados.

- [X] T022 Executar `npm --prefix flexi-train-reports test`, `npm --prefix flexi-train-reports run lint`, `npx --prefix flexi-train-reports tsc --noEmit -p flexi-train-reports/tsconfig.app.json` e `npm --prefix flexi-train-reports run build` corrigindo qualquer erro encontrado
- [X] T023 Conferir todos os cenários de validação de `specs/012-cycle1-operational-quick-wins/quickstart.md` (incluindo confirmação de zero migrações de banco e zero alterações em treinos legados) e marcar todas as tarefas concluídas neste arquivo

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: Sem dependências — inicia imediatamente (`T001`).
- **Phase 2 (Foundational)**: Depende de `T001`. Bloqueia as User Stories (`T002`–`T006` são **todas paralelas entre si**).
- **Phase 3 (US1 — M1)**: Depende da Phase 2 (`T002`, `T005`).
- **Phase 4 (US2 — M2)**: Depende da Phase 2 (`T002`, `T003`, `T004`). Integra-se naturalmente ao atalho `loadWorkout` de US1, mas é testável independentemente abrindo `/session`.
- **Phase 5 (US3 — M4)**: Depende da Phase 2 (`T002`, `T005`, `T006`).
- **Phase 6 (US4 — F7)**: Depende da Phase 2 (`T005`) e de `T009` (para `T021` no `StudentDetails.tsx`).
- **Phase 7 (Polish)**: Depende da conclusão de todas as fases anteriores (`T022`–`T023`).

### Parallel Opportunities

- **Foundational (Phase 2)**: `T002`, `T003`, `T004`, `T005` e `T006` tocam arquivos completamente distintos e podem ser executadas em paralelo.
- **US1 (Phase 3)**: `T007` e `T008` podem ser escritas em conjunto; `T009` pode rodar após `T002`/`T005`.
- **US2 (Phase 4)**: `T011` e `T012` em paralelo antes de `T013`/`T014`.
- **US3 (Phase 5)**: `T015`, `T016` e `T017` em paralelo antes de `T018`/`T019`.
- **US4 (Phase 6)**: `T020` e `T021` tocam componentes distintos e podem rodar em paralelo.

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Concluir Phase 1 (`T001`) + Phase 2 (`T002`–`T006`).
2. Concluir Phase 3 (`T007`–`T010` — Histórico filtrável, drawer com PSE/WhatsApp e envio para Sessão ao Vivo).
3. Validar `US1` de forma independente antes de seguir.

### Incremental Delivery

1. Setup + Foundational → base sólida e testada (`PSE`, `wa.me`, `@media print`).
2. `US1` (`M1`) → Histórico completo e acionável.
3. `US2` (`M2`) → Sessão ao Vivo com comparativo anterior, ajuste rápido e PSE.
4. `US3` (`M4`) → Relatório Mensal com seletor de mês/PRs/PDF e Relatórios Gerais com filtro/CSV/PDF.
5. `US4` (`F7`) → WhatsApp rápido `wa.me` unificado também no Parser e no detalhe do aluno.
6. Phase 7 → Portões automatizados (`test`, `lint`, `tsc`, `build`) + validação `quickstart.md` + deploy.
