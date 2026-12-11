---

description: "Actionable, dependency-ordered task list for Alinhamento Universal do Parser de Treinos e Estabilidade do Painel Principal"
---

# Tasks: Alinhamento Universal do Parser de Treinos e Estabilidade do Painel Principal

**Input**: Design documents from `/specs/001-parser-alignment-dashboard-fix/`

**Prerequisites**: `plan.md` (required), `spec.md` (required for user stories), `research.md`, `data-model.md`, `contracts/parser-and-card-contracts.md`, `quickstart.md`

**Tests**: Included for critical pure domain/layout/aggregation logic per Constitution Principle V (`plan.md` and `research.md` mandate Vitest unit tests for `workoutParserModel`, `workoutCardLayout`, and `weeklyVolume`).

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (`US1`, `US2`, `US3`)
- Exact file paths are included in every task description

## Path Conventions

- Application root: `flexi-train-reports/`
- Source code: `flexi-train-reports/src/`
- Unit tests: `flexi-train-reports/src/lib/__tests__/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Configure automated test runner (Vitest) and ensure workspace dependencies are installed and ready

- [X] T001 Add `vitest` (`^2.1.8`) to `devDependencies` and add `"test": "vitest run"` and `"test:watch": "vitest"` scripts in `flexi-train-reports/package.json`
- [X] T002 Install dependencies (`npm install`) in `flexi-train-reports/` and verify Vite alias `@` (`./src`) works cleanly with Vitest in `flexi-train-reports/vite.config.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Establish single-source-of-truth parsing, rep calculation, and workout serialization helpers required by all Parser flows

**⚠️ CRITICAL**: Complete Phase 2 before starting User Story 1 and User Story 3 tasks (User Story 2 depends only on Phase 1)

- [X] T003 Extend `flexi-train-reports/src/lib/workoutParserModel.ts` with pure helpers `parseEffectiveReps(reps)` (summing unilateral `"N/N"` such as `"10/10"` → `20`, returning `0` on invalid input), `getExerciseTotalReps(exercise)` (`sum(detail.sets * parseEffectiveReps(detail.reps))`), `serializeWorkoutToText(exercises)` (preserving exercise order, sets, reps, and weights), and exported `EditWorkoutState` / `SerializableExercise` types
- [X] T004 [P] Create unit tests for `parseWorkoutTextModel`, `parseEffectiveReps`, `getExerciseTotalReps`, and `serializeWorkoutToText` (covering single and unilateral `"10/10"` reps, comma decimals `"57,5kg"`, empty/malformed input returning `exercises: []`, and exact total parity for 1 to 25 exercises) in `flexi-train-reports/src/lib/__tests__/workoutParserModel.test.ts`

**Checkpoint**: Foundation ready — user stories can now proceed independently

---

## Phase 3: User Story 1 - Apresentação e Exportação Alinhadas para Qualquer Quantidade de Exercícios (Priority: P1) 🎯 MVP

**Goal**: Garantir alinhamento visual consistente na tela do Parser e no cartão visual exportado (Story IG / WhatsApp) para qualquer quantidade de exercícios (1 a 25+), sem cortes, sobreposições, ícones quebrados ou desalinhamento de colunas.

**Independent Test**: Processar treinos com 1, 3, 6, 10, 15 e 20 exercícios (incluindo nomes longos e volumes de `60 kg` até `12.400 kg`), verificar alinhamento dos painéis e barra de ações na tela do Parser e baixar o PNG de cada cenário confirmando colunas perfeitamente alinhadas, altura >= 1280px e zero cortes no resumo ou rodapé.

### Tests for User Story 1

- [X] T005 [P] [US1] Create unit tests for `computeWorkoutCardLayout` covering 0, 1, 3, 6, 10, 15, 20, and 25 exercises, student name thresholds (`> 14`, `> 18`, `> 24` chars), fixed column widths (`setsWidth`, `repsWidth`, `volumeWidth`), `cardWidth: 720`, `minHeight: 1280`, `allowVerticalGrowth: true`, and minimum legible font sizes (`exerciseNameFontSize >= 15`, `statValueFontSize >= 16`) in `flexi-train-reports/src/lib/__tests__/workoutCardLayout.test.ts`

### Implementation for User Story 1

- [X] T006 [P] [US1] Implement pure `computeWorkoutCardLayout(exerciseCount, studentName)` returning `WorkoutCardLayoutConfig` (`tier`: `<= 3` → `'spacious'`, `4..6` → `'standard'`, `7..10` → `'compact'`, `>= 11` → `'extended'`; `cardWidth: 720`; `minHeight: 1280`; `allowVerticalGrowth: true`; `titleFontSize`: `> 24` → `30`, `> 18` → `36`, `> 14` → `40`, else `46`; fixed grid column widths and legible typography tokens) in `flexi-train-reports/src/lib/workoutCardLayout.ts`
- [X] T007 [P] [US1] Implement `captureElementAsPngDataUrl(elementId, minHeight?)` (awaiting `document.fonts?.ready`, measuring `width = element.scrollWidth || 720` and `height = Math.max(minHeight ?? 1280, element.scrollHeight)` at `scale: 2`, restoring temporary styles in `finally` without `any` casts), `downloadDataUrlAsPng(dataUrl, filename)` (revoking `ObjectURL` in `finally`), and `extractBase64FromDataUrl(dataUrl)` in `flexi-train-reports/src/lib/workoutCardExport.ts`
- [X] T008 [US1] Create `WorkoutCardPreview` component using `computeWorkoutCardLayout`, `getExerciseTotalReps`, inline `lucide-react` SVG icons (removing external Material Icons font and remote `chatglm.cn` image), CSS Grid fixed metric tracks `[minmax(0,1fr), setsWidth, repsWidth, volumeWidth]` with `tabular-nums`, and adaptive vertical flow (`width: 720px; min-height: 1280px; height: auto` with no `overflow: hidden` clipping main content) in `flexi-train-reports/src/components/parser/WorkoutCardPreview.tsx`
- [X] T009 [P] [US1] Create `WorkoutInputPanel` component encapsulating student select, date input, optional workout type, workout text area, parse/example/save controls, and supported formats help with natural height independent of exercise count in `flexi-train-reports/src/components/parser/WorkoutInputPanel.tsx`
- [X] T010 [P] [US1] Create `WorkoutResultPanel` component with summary KPIs, responsive `flex-wrap` action bar (WhatsApp/phone destination badge, Story IG button, WhatsApp send button), and aligned exercise list (`tabular-nums`, no horizontal overflow, bounded vertical flow) in `flexi-train-reports/src/components/parser/WorkoutResultPanel.tsx`
- [X] T011 [US1] Refactor `flexi-train-reports/src/components/WorkoutParser.tsx` to compose `WorkoutInputPanel`, `WorkoutResultPanel`, and `WorkoutCardPreview` in an `items-start` 2-column responsive grid, remove dead `createWorkoutCanvas` code and the artificial `1500ms` parse timeout, and wire `captureElementAsPngDataUrl` / `downloadDataUrlAsPng`

**Checkpoint**: User Story 1 (MVP) is complete and independently testable for any exercise count (1..25+)

---

## Phase 4: User Story 2 - Exibição Estável e Sempre Atualizada do Gráfico Semanal no Painel Principal (Priority: P1)

**Goal**: Eliminar a atualização de estado durante o render em `Dashboard.tsx` e garantir atualização imediata e determinística do gráfico de Performance Semanal (últimos 7 dias locais) após criação, edição ou exclusão de treinos.

**Independent Test**: Abrir `/` com o console DevTools aberto (0 avisos/erros de render), criar um treino na data de hoje em `/parser`, retornar a `/` sem F5 verificando atualização imediata, excluir o treino em `/workouts` e retornar a `/` confirmando retorno imediato ao valor anterior/zero.

### Tests for User Story 2

- [X] T012 [P] [US2] Create unit tests for `formatLocalIsoDate` and `buildWeeklyVolumeSeries` (7 consecutive local days ending on `referenceDate`, multiple workouts summed and rounded per day, empty workout list returning 7 zeroed days, null/string `volume_total` handling, and updated outputs after add/edit/delete mutations) in `flexi-train-reports/src/lib/__tests__/weeklyVolume.test.ts`

### Implementation for User Story 2

- [X] T013 [P] [US2] Implement pure `formatLocalIsoDate(date)` (local `YYYY-MM-DD` via `getFullYear()`, `getMonth() + 1`, `getDate()`) and `buildWeeklyVolumeSeries(workouts, referenceDate?)` returning 7 ordered `WeeklyVolumePoint` objects (`{ name, volume, fullDate }`) in `flexi-train-reports/src/lib/weeklyVolume.ts`
- [X] T014 [US2] Remove `weeklyVolumeData` state and render-time `setWeeklyVolumeData` call from `flexi-train-reports/src/components/Dashboard.tsx`, replacing them with `useMemo(() => buildWeeklyVolumeSeries(workouts), [workouts])`
- [X] T015 [P] [US2] Add `useQueryClient()` and call `await queryClient.invalidateQueries({ queryKey: ['workouts'] })` after `deleteWorkout` succeeds in `flexi-train-reports/src/components/WorkoutHistory.tsx`

**Checkpoint**: User Story 2 is complete — Dashboard renders with 0 render-time state warnings and reflects workout mutations immediately

---

## Phase 5: User Story 3 - Preservação Integral dos Fluxos de Edição, Salvamento e Compartilhamento do Parser (Priority: P2)

**Goal**: Garantir preservação total dos fluxos existentes do Parser (carregamento de alunos via TanStack Query, edição vinda do histórico, salvamento/atualização com invalidação de cache e envio via WhatsApp desacoplado com prioridade `whatsapp > telefone`).

**Independent Test**: Executar exemplo → salvar novo treino → editar via `/workouts` → atualizar → conferir badge de destino WhatsApp/telefone e validar que parsing, salvamento e download do cartão funcionam normalmente mesmo com a Evolution API desligada.

### Implementation for User Story 3

- [X] T016 [US3] Replace manual `useEffect` student fetching with `useQuery({ queryKey: ['students'], queryFn: getAlunos })` and add `await queryClient.invalidateQueries({ queryKey: ['workouts'] })` after `createWorkout` and `updateWorkout` in `flexi-train-reports/src/components/WorkoutParser.tsx`
- [X] T017 [US3] Refactor edit-mode hydration from `location.state.editWorkout` to use `serializeWorkoutToText` and synchronous `parseWorkoutTextModel` (removing `setTimeout(..., 500)`) and clean history state in `flexi-train-reports/src/components/WorkoutParser.tsx`
- [X] T018 [US3] Wire WhatsApp media dispatch (`extractBase64FromDataUrl` + `sendWorkoutImage`) with dedicated `isExporting` and `isSendingWhatsapp` states, preserving `whatsapp > telefone` priority, explicit feedback when text yields 0 exercises, and graceful error toasts when Evolution API is offline in `flexi-train-reports/src/components/WorkoutParser.tsx`

**Checkpoint**: All 3 user stories are complete and independently verified

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final code quality verification, automated gates, and quickstart validation across all stories

- [X] T019 [P] Audit all created and modified TypeScript files under `flexi-train-reports/src/` to ensure zero `any` casts, no unused imports/variables, and consistent pt-BR user feedback
- [X] T020 Run automated quality gates (`npm test`, `npm run lint`, and `npm run build`) inside `flexi-train-reports/` and resolve any warnings or errors introduced
- [X] T021 Validate all scenarios in `specs/001-parser-alignment-dashboard-fix/quickstart.md` (1, 3, 6, 10, 15, 20 exercises visual/export alignment + Dashboard live updates after create/edit/delete)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — starts immediately (`T001` → `T002`)
- **Foundational (Phase 2)**: Depends on Phase 1 (`T003`, `T004`) — BLOCKS User Story 1 and User Story 3
- **User Story 1 (Phase 3 - P1)**: Depends on Phase 2 (`T003`)
  - `T005`, `T006`, `T007`, `T009`, `T010` can run in parallel
  - `T008` depends on `T003` and `T006`
  - `T011` depends on `T007`, `T008`, `T009`, and `T010`
- **User Story 2 (Phase 4 - P1)**: Depends only on Phase 1 (can run in parallel with Phase 2 and Phase 3!)
  - `T012`, `T013`, and `T015` can run in parallel
  - `T014` depends on `T013`
- **User Story 3 (Phase 5 - P2)**: Depends on `T011` (all three tasks modify `WorkoutParser.tsx` sequentially: `T016` → `T017` → `T018`)
- **Polish (Phase 6)**: Depends on completion of Phases 3, 4, and 5 (`T019` → `T020` → `T021`)

### Parallel Opportunities

- **Phase 2 + Phase 4**: `T004` (`workoutParserModel.test.ts`), `T012` (`weeklyVolume.test.ts`), `T013` (`weeklyVolume.ts`), and `T015` (`WorkoutHistory.tsx`) touch independent files and can run concurrently.
- **Within User Story 1**: `T005`, `T006`, `T007`, `T009`, and `T010` create five separate files with zero overlap.
- **Within User Story 2**: `T012`, `T013`, and `T015` touch three separate files and can run concurrently.

---

## Parallel Example: User Story 1

```text
# Launch independent pure modules, tests, and panels for User Story 1 in parallel:
T005: flexi-train-reports/src/lib/__tests__/workoutCardLayout.test.ts
T006: flexi-train-reports/src/lib/workoutCardLayout.ts
T007: flexi-train-reports/src/lib/workoutCardExport.ts
T009: flexi-train-reports/src/components/parser/WorkoutInputPanel.tsx
T010: flexi-train-reports/src/components/parser/WorkoutResultPanel.tsx

# Then build WorkoutCardPreview (T008) and wire WorkoutParser (T011):
T008: flexi-train-reports/src/components/parser/WorkoutCardPreview.tsx
T011: flexi-train-reports/src/components/WorkoutParser.tsx
```

---

## Parallel Example: User Story 2

```text
# Launch independent Dashboard & History tasks in parallel:
T012: flexi-train-reports/src/lib/__tests__/weeklyVolume.test.ts
T013: flexi-train-reports/src/lib/weeklyVolume.ts
T015: flexi-train-reports/src/components/WorkoutHistory.tsx

# Then update Dashboard.tsx (T014):
T014: flexi-train-reports/src/components/Dashboard.tsx
```

---

## Implementation Strategy

### MVP First (P1 Stories: User Story 1 + User Story 2)

1. Complete Phase 1 (Setup Vitest) and Phase 2 (Foundational parser helpers & tests).
2. Complete Phase 3 (**US1 — Alinhamento universal do Parser e cartão exportado**) and Phase 4 (**US2 — Correção de `setState` em render no Dashboard e invalidação de cache**).
3. **STOP and VALIDATE**: Run `npm test`, `npm run lint`, `npm run build` and verify US1 + US2 independently.

### Full Incremental Delivery

4. Complete Phase 5 (**US3 — TanStack Query para alunos, invalidação pós-save/update, hidratação síncrona de edição e envio WhatsApp desacoplado**).
5. Complete Phase 6 (**Polish & Quickstart validation**).

---

## Notes

- `[P]` tasks operate on distinct files with no unmet dependencies in the same phase.
- `[US#]` labels trace each task back to `specs/001-parser-alignment-dashboard-fix/spec.md`.
- Every task includes exact file paths and data-model constraints so `/speckit-implement` can execute directly without ambiguity.
