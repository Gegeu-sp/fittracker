---

description: "Lista de tarefas ordenada por dependências para o Painel Avançado de Controle de Treino do Aluno e Extração/Parser por Período"
---

# Tasks: Painel Avançado de Controle de Treino do Aluno e Extração/Parser por Período

**Input**: Documentos de design em `specs/004-student-training-analytics/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/student-analytics-contracts.md`, `quickstart.md`

**Tests**: Suítes unitárias Vitest em `flexi-train-reports/src/lib/__tests__/studentAnalytics.test.ts` (`T003`) e `studentPeriodExport.test.ts` (`T005`), além dos portões completos (`T020`).

**Organization**: Tarefas organizadas por fase e história de usuário (`US1`, `US2`, `US3`, `US4`) para permitir entrega incremental e validação independente sem alterar nenhum dado existente no banco.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode executar em paralelo (arquivos distintos, sem dependência de tarefa incompleta)
- **[Story]**: História de usuário correspondente (`US1`, `US2`, `US3`, `US4`) — aplicada apenas às fases de história
- Todo item inclui caminhos exatos dos arquivos alvo no repositório

## Path Conventions

- Aplicação frontend e testes em `flexi-train-reports/`
- Scripts de verificação executados via `npm --prefix flexi-train-reports ...`

---

## Phase 1: Setup (Linha de Base)

**Purpose**: Confirmar linha de base saudável antes de implementar os módulos analíticos e visuais.

- [X] T001 Verificar linha de base de testes, lint e build em `flexi-train-reports/package.json` executando `npm --prefix flexi-train-reports test`, `npm --prefix flexi-train-reports run lint` e `npm --prefix flexi-train-reports run build`

---

## Phase 2: Foundational (Motor Analítico Puro, Exportação & Testes Vitest)

**Purpose**: Construir a camada pura de cálculo, auditoria e geração de Parser/CSV totalmente testada via Vitest antes de acoplar à UI.

**⚠️ CRITICAL**: Nenhuma tarefa de interface (`US1`–`US4`) deve iniciar antes da conclusão desta fase.

- [X] T002 Criar motor analítico puro em `flexi-train-reports/src/lib/studentAnalytics.ts` exportando `DEFAULT_ANALYTICS_CONFIG`, `parseSessionTelemetry` (extraindo `Duração da sessão: HH:MM:SS` e `FC Bluetooth` de `observacoes` sem simular dados ausentes), `parseSingleSideReps` (`10/10 -> 10` para 1RM), `classifyMuscleGroup` (8 grupamentos + fallback `"Outros / Geral"`), `estimate1Rm` (`epley`, `brzycki`, `lombardi`), `computeMovingAverage` (`sma`/`ewma`, retornando `null` enquanto janela incompleta), `getAcwrZoneStatus` (`< 0.8`, `0.8–1.3`, `1.3–1.5`, `> 1.5`, `null`), `analyzePrilepinForExercise` (faixas `55–70%`, `70–80%`, `80–90%`, `90%+` e adaptação `×2`) e `computeStudentAnalytics` (calendário diário contínuo com dias de descanso = `0`, ACWR acoplado e desacoplado sobre histórico aquecido, validação `customStartDate <= customEndDate`, variação `%` vs período anterior equivalente, evolução semanal 1RM com alerta `> 12` reps, Pareto 80%, insights automáticos em `pt-BR` e reconciliação em 3 caminhos com tolerância `< 0.01`)
- [X] T003 Criar suíte Vitest em `flexi-train-reports/src/lib/__tests__/studentAnalytics.test.ts` cobrindo calendário contínuo com zeros em dias sem treino, SMA/EWMA/ACWR acoplado e desacoplado, proteção contra divisão por zero e janela crônica incompleta (`null`), 1RM em séries normais e unilaterais `10/10`, alerta `> 12` reps, classificação muscular com fallback `"Outros / Geral"`, Pareto 80%, Prilepin clássico e `×2`, telemetria real vs ausência transparente e reconciliação `< 0.01` em 3 caminhos (depende de T002)
- [X] T004 Criar módulo puro de extração e Parser do período em `flexi-train-reports/src/lib/studentPeriodExport.ts` exportando `buildPeriodParserText` (`consolidated` 100% compatível com `parseWorkoutTextModel` e `chronological`), `buildPrefillParserState`, `buildPeriodCsv` (UTF-8 com BOM `\uFEFF`, separador `;`, estritamente limitado às sessões do período) e `buildPeriodAnalyticalSummary` em `pt-BR` (depende de T002)
- [X] T005 Criar suíte Vitest em `flexi-train-reports/src/lib/__tests__/studentPeriodExport.test.ts` validando round-trip de `buildPeriodParserText(..., { mode: "consolidated" })` via `parseWorkoutTextModel` (preservando exercícios, séries, repetições unilaterais `10/10` e cargas), saída `chronological`, filtro rigoroso de datas no CSV e resumo analítico (depende de T004)

**Checkpoint**: Núcleo analítico e de extração 100% puro, reconciliado e coberto por testes automatizados.

---

## Phase 3: User Story 1 - Painel de Carga, Tendências e Controle por Período do Aluno (Priority: P1) 🎯 MVP

**Goal**: Substituir a ficha rasa atual por controle ao vivo de período/parâmetros, medidor de ACWR, KPIs comparativos, gráfico combinado de volume com médias móveis, distribuição semanal por grupamento muscular e leitura automática sobre os treinos reais do aluno.

**Independent Test**: Abrir `/students/:id` de um aluno com histórico, alternar períodos (`28d`, `56d`, `84d`, `Todo o histórico`, `Personalizado`), alternar métrica (`Tonelagem`, `Séries`, `Repetições`), janelas e `SMA`/`EWMA` e confirmar recálculo imediato mantendo cabeçalho, `Voltar para Lista`, `Relatório Mensal`, `Novo Treino` e treinos existentes intactos.

### Implementation for User Story 1

- [X] T006 [P] [US1] Criar barra de controle de período e parâmetros em `flexi-train-reports/src/components/student-analytics/AnalyticsControlBar.tsx` com atalhos (`28d`, `56d`, `84d`, `all`), intervalo personalizado (`customStartDate` / `customEndDate` com erro em `pt-BR` se início > fim), métrica principal (`tonnage`/`sets`/`reps`), controles de janela aguda (`3..14`), crônica (`14..42`), `SMA`/`EWMA`, crônica desacoplada, overlay de ACWR, fórmula de 1RM e metas `MEV`/`MAV`/`MRV`
- [X] T007 [P] [US1] Criar seção de Visão Geral em `flexi-train-reports/src/components/student-analytics/OverviewSection.tsx` exibindo medidor SVG semicircular de ACWR com as 4 zonas e aviso descritivo de não-diagnóstico, 6 cartões KPI com variação `%`, gráfico combinado Recharts de volume diário + médias móveis + ACWR opcional com legenda alternável e cartões de Leitura Automática
- [X] T008 [P] [US1] Criar seção de Carga & Distribuição em `flexi-train-reports/src/components/student-analytics/LoadDistributionSection.tsx` com gráfico Recharts de ACWR dia a dia (`ReferenceArea` por zona + contagem de dias), barras semanais empilhadas por grupamento muscular estimado, barras horizontais de progresso vs `MEV`/`MAV`/`MRV` e curva de acúmulo do período
- [X] T009 [US1] Refatorar `flexi-train-reports/src/components/StudentDetails.tsx` removendo `useEffect -> setChartData` legado em favor de `useMemo` sobre `computeStudentAnalytics`, preservando cabeçalho do aluno, `Voltar para Lista`, `StudentMonthlyReport`, `Novo Treino` e `handleReuseWorkout`, e renderizando `AnalyticsControlBar` + abas com `OverviewSection` e `LoadDistributionSection` (depende de T006, T007, T008)

**Checkpoint**: User Story 1 (MVP de controle avançado de carga por período) funcional e preservando intactos dados e ações existentes.

---

## Phase 4: User Story 2 - Extração de Dados e Geração de Parser do Período Selecionado (Priority: P2)

**Goal**: Permitir gerar texto compatível com o Parser Inteligente a partir do período selecionado, copiar, abrir direto na tela do Parser de Treinos para o aluno sem alterar histórico, baixar CSV por série e copiar resumo analítico.

**Independent Test**: Selecionar um período com treinos na ficha do aluno, alternar modos `Consolidado` / `Cronológico`, validar contagem de exercícios reconhecidos por `parseWorkoutTextModel`, clicar em `"Abrir no Parser de Treinos"` verificando `/parser` preenchido para o aluno, e baixar o CSV filtrando apenas o período escolhido.

### Implementation for User Story 2

- [X] T010 [P] [US2] Criar seção de Extração & Parser do Período em `flexi-train-reports/src/components/student-analytics/PeriodParserExportSection.tsx` com seletor de modo (`Consolidado` / `Cronológico`), prévia com contagem validada por `parseWorkoutTextModel`, botões `"Copiar Parser"`, `"Abrir no Parser de Treinos"`, `"Exportar Planilha (CSV)"` e `"Copiar Resumo Analítico"`, além de tratamento informativo para período sem treinos
- [X] T011 [P] [US2] Estender hidratação de `location.state` em `flexi-train-reports/src/components/WorkoutParser.tsx` para suportar de forma aditiva `prefillParser?: PrefillParserState` (`editingId = null`, pré-seleção de `selectedAlunoId`, preenchimento de `workoutText`/`tipoTreino`/`dataTreino` e parsing imediato via `parseWorkoutTextModel`) preservando integralmente o fluxo existente `editWorkout`
- [X] T012 [US2] Integrar a aba `"Parser & Extração"` (`PeriodParserExportSection`) e o fluxo de navegação com `prefillParser` para `/parser` em `flexi-train-reports/src/components/StudentDetails.tsx` (depende de T009, T010, T011)

**Checkpoint**: User Stories 1 e 2 operacionais (análise de carga + geração de Parser e extração por período sem afetar histórico).

---

## Phase 5: User Story 3 - Evolução de Força (1RM), Pareto de Estímulo e Tabela de Prilepin (Priority: P3)

**Goal**: Entregar visão de progressão semanal de 1RM (`Epley`, `Brzycki`, `Lombardi`), ranking e curva de Pareto 80% de estímulo e analisador interativo da tabela de Prilepin com opção de hipertrofia `×2`.

**Independent Test**: Alternar fórmula de 1RM, conferir atualização da tabela `1RM inicial -> atual (Δ%)` e aviso para séries `> 12` reps, conferir Pareto 80% no gráfico combinado e testar sessões/exercícios no analisador de Prilepin (normal, `×2` e `< 55%`).

### Implementation for User Story 3

- [X] T013 [P] [US3] Criar seção de Força & Prilepin em `flexi-train-reports/src/components/student-analytics/StrengthAndPrilepinSection.tsx` com chips de exercícios, `LineChart` de 1RM semanal, tabela de progressão (`1RM inicial`, `1RM atual`, `Δ%`, aviso `> 12 reps`), gráfico Pareto 80% (`ComposedChart`) + ranking horizontal de estímulo e analisador interativo de Prilepin por sessão/exercício com barra visual de zona, tabela clássica e interruptor de adaptação para hipertrofia `×2`
- [X] T014 [US3] Integrar a aba `"Força & Prilepin"` (`StrengthAndPrilepinSection`) em `flexi-train-reports/src/components/StudentDetails.tsx` (depende de T009, T013)

**Checkpoint**: User Stories 1, 2 e 3 funcionais de forma independente.

---

## Phase 6: User Story 4 - Pulso, Duração Real, Detalhamento de Sessão e Auditoria da Somatória (Priority: P4)

**Goal**: Exibir telemetria real extraída apenas quando gravada (sem simulação), reconciliação de auditoria em 3 caminhos, verificações de consistência de dados e histórico filtrável de sessões com painel lateral detalhado preservando `"Repetir"`.

**Independent Test**: Inspecionar um aluno com telemetria de aula (`/session`) e outro sem telemetria confirmando zero valores inventados, conferir status `confere` na tabela de reconciliação em 3 caminhos, filtrar a lista de sessões, abrir o `Sheet` de uma sessão e clicar em `"Repetir"`.

### Implementation for User Story 4

- [X] T015 [P] [US4] Criar seção de Pulso Real & Auditoria em `flexi-train-reports/src/components/student-analytics/PulseAndAuditSection.tsx` com resumo de duração e FC média/máxima reais (ou estado transparente quando ausentes), tabela de reconciliação em 3 caminhos (`Série a série`, `Diário`, `Semanal`) e lista expansível de verificações automáticas de auditoria em `pt-BR`
- [X] T016 [P] [US4] Criar painel lateral de detalhamento da sessão (`Sheet`) em `flexi-train-reports/src/components/student-analytics/SessionDetailDrawer.tsx` mostrando totais da aula, séries e repetições, 1RM estimado na sessão, duração/FC reais e botão `"Repetir este treino"`
- [X] T017 [US4] Criar seção de histórico de sessões filtrável em `flexi-train-reports/src/components/student-analytics/SessionHistorySection.tsx` com busca textual, filtro por foco, ordenação, abertura de `SessionDetailDrawer` ao clicar na linha e preservação do botão `"Repetir"` (depende de T016)
- [X] T018 [US4] Integrar as abas `"Pulso & Auditoria"` (`PulseAndAuditSection`) e `"Sessões"` (`SessionHistorySection` + `SessionDetailDrawer`) em `flexi-train-reports/src/components/StudentDetails.tsx` (depende de T009, T015, T017)

**Checkpoint**: Todas as quatro histórias de usuário (`US1`–`US4`) integradas na ficha do aluno.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Garantir tipagem estrita, zero regressões e atendimento completo aos critérios do `quickstart.md`.

- [X] T019 [P] Auditar todos os arquivos criados e modificados em `flexi-train-reports/src/` confirmando ausência de `any` explícito, ausência de métricas simuladas de FC/duração e verificação limpa de tipos em `npx --prefix flexi-train-reports tsc --noEmit -p flexi-train-reports/tsconfig.app.json`
- [X] T020 Executar portões completos (`npm --prefix flexi-train-reports test`, `npm --prefix flexi-train-reports run lint`, `npm --prefix flexi-train-reports run build`), validar cenários de `specs/004-student-training-analytics/quickstart.md` e marcar todas as tarefas concluídas `[X]` em `specs/004-student-training-analytics/tasks.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: Sem dependências — inicia em `T001`.
- **Phase 2 (Foundational)**: `T002` -> `T003` e `T004` -> `T005`. **BLOQUEIA** `US1`–`US4`.
- **Phase 3 (`US1` - P1)**: `T006`, `T007`, `T008` podem executar em paralelo após Phase 2; `T009` integra tudo em `StudentDetails.tsx`.
- **Phase 4 (`US2` - P2)**: `T010` (`PeriodParserExportSection`) e `T011` (`WorkoutParser.tsx`) podem executar em paralelo; `T012` integra em `StudentDetails.tsx` após `T009`.
- **Phase 5 (`US3` - P3)**: `T013` pode executar em paralelo após Phase 2; `T014` integra em `StudentDetails.tsx` após `T009`.
- **Phase 6 (`US4` - P4)**: `T015`, `T016` podem executar em paralelo após Phase 2; `T017` depende de `T016`; `T018` integra em `StudentDetails.tsx` após `T009`.
- **Phase 7 (Polish)**: `T019`–`T020` após todas as histórias.

### User Story Dependencies

- **US1 (P1)**, **US2 (P2)**, **US3 (P3)** e **US4 (P4)** compartilham apenas o motor puro da **Phase 2** (`T002`–`T005`) e convergem sequencialmente em `StudentDetails.tsx` (`T009` -> `T012` -> `T014` -> `T018`) para evitar conflito de edição no mesmo arquivo.

### Parallel Opportunities

- Na **Phase 3 (`US1`)**: `T006`, `T007` e `T008` podem ser desenvolvidos simultaneamente em arquivos independentes.
- Entre histórias após a **Phase 2**: `T010`, `T011`, `T013`, `T015` e `T016` atuam em arquivos separados e podem rodar em paralelo antes das integrações sequenciais em `StudentDetails.tsx`.

---

## Parallel Example: User Story 1 (`US1`)

```powershell
# Executar em paralelo após concluir Phase 2 (T002–T005):
# - T006: flexi-train-reports/src/components/student-analytics/AnalyticsControlBar.tsx
# - T007: flexi-train-reports/src/components/student-analytics/OverviewSection.tsx
# - T008: flexi-train-reports/src/components/student-analytics/LoadDistributionSection.tsx
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Concluir **Phase 1 (`T001`)** e **Phase 2 (`T002`–`T005`)**.
2. Concluir **Phase 3 (`US1`: `T006`–`T009`)**.
3. **STOP & VALIDATE**: Confirmar painel avançado de carga/ACWR/distribuição funcionando sobre treinos reais preservando todas as ações antigas.

### Incremental Delivery

1. **Setup + Foundational** → Motor puro + exportação testados via Vitest.
2. **US1 (P1)** → Controle por período, ACWR, KPIs, médias móveis e insights.
3. **US2 (P2)** → Extração de Parser do período (`"Abrir no Parser de Treinos"`) e CSV filtrado.
4. **US3 (P3)** → Evolução de 1RM, Pareto 80/20 e tabela de Prilepin.
5. **US4 (P4)** → Pulso real sem simulação, reconciliação 3x e drawer de sessão.
6. **Polish (`T019`–`T020`)** → Auditoria final, `tsc`, `test`, `lint`, `build`.

---

## Notes

- Tarefas `[P]` atuam em arquivos distintos sem conflito de edição.
- As integrações em `StudentDetails.tsx` (`T009` -> `T012` -> `T014` -> `T018`) são sequenciais para manter edições limpas e incrementais.
- Nenhuma migração de banco de dados ou pacote npm novo deve ser adicionada nesta entrega.
