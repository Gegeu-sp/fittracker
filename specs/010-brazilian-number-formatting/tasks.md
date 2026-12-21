---

description: "Lista de tarefas ordenada e acionável para a feature 010-brazilian-number-formatting"
---

# Tasks: Padronização Numérica Brasileira em Todo o Aplicativo

**Input**: Documentos de design em `/specs/010-brazilian-number-formatting/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/number-format-contracts.md`, `quickstart.md`

**Tests**: Inclui suíte unitária em Vitest para `numberFormat.ts` e atualização das asserções de strings formatadas nos testes existentes, além de lint, typecheck (`0` erros), build e varredura final em `src/`.

**Organization**: As tarefas estão organizadas por história de usuário para permitir implementação e validação independentes de cada incremento.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode rodar em paralelo (arquivos distintos, sem dependência bloqueante)
- **[Story]**: História de usuário correspondente (`US1`, `US2`, `US3`) — aplicada exclusivamente às fases das histórias de usuário
- Todas as tarefas incluem caminhos exatos a partir da raiz do repositório

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirmar a baseline de testes antes das alterações

- [X] T001 Confirmar a baseline de testes unitários em `flexi-train-reports/package.json` executando `npm --prefix flexi-train-reports test`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Módulo puro central de formatação `pt-BR` e suíte de testes que fundamentam todas as telas

**⚠️ CRITICAL**: As histórias de usuário dependem deste módulo testado

- [X] T002 Criar módulo puro `flexi-train-reports/src/lib/numberFormat.ts` exportando `formatNumberPtBr`, `formatKg`, `formatIntegerPtBr`, `formatDecimalPtBr`, `formatPercentPtBr` e `formatCompactThousandsPtBr` usando `Intl.NumberFormat("pt-BR")` com tratamento seguro de `0`, `-0`, `null`, `undefined`, `NaN` e `Infinity`
- [X] T003 [P] Criar suíte de testes unitários em `flexi-train-reports/src/lib/__tests__/numberFormat.test.ts` cobrindo todas as 6 funções, casos de exemplo (`8712` → `8.712 kg`, `87120` → `87.120 kg`, `8712.5` → `8.712,5 kg`, `1.15` → `1,15`, `+12,4%`, `8,7k`) e casos de borda

**Checkpoint**: Fonte única `numberFormat.ts` implementada e coberta por testes unitários

---

## Phase 3: User Story 1 - Volumes e Cargas no Padrão Brasileiro em Parser, Sessão e Histórico (Priority: P1) 🎯 MVP

**Goal**: Eliminar `.toFixed(1)` americano (`8712.0 kg`) e padronizar volumes, cargas e inteiros em Parser, Cartão Exportável, Sessão ao Vivo e Histórico

**Independent Test**: Processar treinos com `8712`, `8712.5` e `87120` no Parser, na Sessão ao Vivo e no Histórico, confirmando exibição como `8.712 kg`, `8.712,5 kg` e `87.120 kg`

### Implementation for User Story 1

- [X] T004 [US1] Atualizar `flexi-train-reports/src/lib/workoutParserModel.ts` (texto `summary` via `formatKg`) e `flexi-train-reports/src/lib/__tests__/workoutParserModel.test.ts` (alinhando asserção de `summary`)
- [X] T005 [P] [US1] Atualizar `flexi-train-reports/src/components/parser/WorkoutResultPanel.tsx`, `flexi-train-reports/src/components/parser/WorkoutCardPreview.tsx` e `flexi-train-reports/src/lib/workoutCardTheme.ts` para usar `formatKg` e `formatIntegerPtBr` em todos os totais, exercícios, séries e texto de compartilhamento
- [X] T006 [P] [US1] Atualizar `flexi-train-reports/src/components/session/SessionParserSection.tsx` e `flexi-train-reports/src/components/WorkoutHistory.tsx` substituindo `.toFixed(1)` e `.toLocaleString("pt-BR")` por `formatKg`, `formatNumberPtBr` e `formatIntegerPtBr`

**Checkpoint**: User Story 1 funcional e testável de forma independente como MVP

---

## Phase 4: User Story 2 - Consistência Independente do Idioma do Navegador (Priority: P2)

**Goal**: Garantir padrão `pt-BR` explícito em relatórios mensais, Dashboard, Relatórios e tooltips de gráficos independentemente do idioma do sistema/navegador

**Independent Test**: Verificar que nenhum componente de relatório, Dashboard ou tooltip de gráfico utiliza `.toLocaleString()` sem locale e todos consomem `src/lib/numberFormat.ts`

### Implementation for User Story 2

- [X] T007 [P] [US2] Atualizar `flexi-train-reports/src/components/StudentMonthlyReport.tsx`, `flexi-train-reports/src/components/ui/chart.tsx`, `flexi-train-reports/src/components/charts/ChartTheme.tsx`, `flexi-train-reports/src/components/Dashboard.tsx`, `flexi-train-reports/src/components/WorkoutReports.tsx` e `flexi-train-reports/src/lib/dashboardMetrics.ts` eliminando qualquer `.toLocaleString()` sem locale e padronizando volumes, frequências e ACWR via `src/lib/numberFormat.ts`

**Checkpoint**: User Stories 1 e 2 funcionais de forma independente

---

## Phase 5: User Story 3 - Decimais Técnicos, Percentuais, 1RM e Gráficos Padronizados (Priority: P3)

**Goal**: Padronizar ACWR (`1,15`), 1RM (`95,5 kg`), percentuais (`+12,4%`), textos automáticos e eixos compactos (`8,7k`) nas análises avançadas do aluno, preservando coordenadas SVG internas

**Independent Test**: Abrir as abas analíticas de `/students/:id` e confirmar ausência de ponto decimal americano nos indicadores, textos automáticos e eixos compactos

### Implementation for User Story 3

- [X] T008 [P] [US3] Atualizar `flexi-train-reports/src/lib/studentAnalytics.ts` e `flexi-train-reports/src/lib/studentPeriodExport.ts` (e alinhar testes afetados em `flexi-train-reports/src/lib/__tests__/`) para usar `formatDecimalPtBr`, `formatPercentPtBr`, `formatKg` e `formatIntegerPtBr`
- [X] T009 [P] [US3] Atualizar `flexi-train-reports/src/components/student-analytics/OverviewSection.tsx` (preservando coordenadas SVG nas linhas 143 e 150), `PeriodParserExportSection.tsx`, `PulseAndAuditSection.tsx`, `SessionDetailDrawer.tsx`, `SessionHistorySection.tsx` e `StrengthAndPrilepinSection.tsx` usando `src/lib/numberFormat.ts`

**Checkpoint**: Todas as histórias de usuário (`US1`–`US3`) implementadas e verificáveis

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Portões automatizados completos e varredura final de regressão em todo `src/`

- [X] T010 [P] Executar `npm --prefix flexi-train-reports test`, `npm --prefix flexi-train-reports run lint`, `npx --prefix flexi-train-reports tsc --noEmit -p flexi-train-reports/tsconfig.app.json` e `npm --prefix flexi-train-reports run build` conforme `specs/010-brazilian-number-formatting/quickstart.md`
- [X] T011 Executar varredura recursiva em `flexi-train-reports/src/` confirmando `0` usos remanescentes de `.toFixed(` ou `.toLocaleString()` sem `"pt-BR"` em valores voltados ao usuário (apenas coordenadas geométricas SVG), conforme `specs/010-brazilian-number-formatting/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Sem dependências (`T001`)
- **Foundational (Phase 2)**: Depende de `T001`; `T002` bloqueia `US1`–`US3`; `T003` `[P]` valida `T002`
- **User Stories (Phase 3–5)**: Todas podem rodar em paralelo após Phase 2 (`T004`, `T005` `[P]`, `T006` `[P]`, `T007` `[P]`, `T008` `[P]`, `T009` `[P]` atuam em arquivos distintos)
- **Polish (Phase 6)**: Depende da conclusão de `T001`–`T009`

### Parallel Opportunities

- `T003` `[P]` junto a `T002`
- `T005` `[P]`, `T006` `[P]`, `T007` `[P]`, `T008` `[P]` e `T009` `[P]` em paralelo após `T002`
- `T010` `[P]` junto à preparação de `T011`

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Concluir Phase 1 (`T001`) e Phase 2 (`T002`–`T003`)
2. Concluir Phase 3 (`T004`–`T006` — User Story 1)
3. **STOP and VALIDATE**: Confirmar `8.712 kg` / `87.120 kg` / `8.712,5 kg` no Parser, Sessão e Histórico

### Incremental Delivery

1. Setup + Foundational (`T001`–`T003`) → `numberFormat.ts` testado
2. US1 (`T004`–`T006`) → Parser, Cartão, Sessão e Histórico padronizados (MVP)
3. US2 (`T007`) → Relatórios, Dashboard e Charts independentes do idioma do navegador
4. US3 (`T008`–`T009`) → Análises do aluno, ACWR, 1RM e eixos compactos padronizados
5. Polish (`T010`–`T011`) → testes, lint, tsc, build e varredura final

---

## Notes

- Zero novas dependências npm e zero migrações SQL
- Coordenadas SVG técnicas (`HeartRateBluetoothCard.tsx` e `OverviewSection.tsx`) permanecem com ponto decimal
- Para executar as tarefas, rode `/speckit-implement`
