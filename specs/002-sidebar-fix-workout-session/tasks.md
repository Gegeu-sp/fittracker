---

description: "Actionable, dependency-ordered task list for Correção da Barra Lateral e Aba de Sessão de Treino ao Vivo"
---

# Tasks: Correção da Barra Lateral e Aba de Sessão de Treino ao Vivo

**Input**: Design documents from `/specs/002-sidebar-fix-workout-session/`

**Prerequisites**: `plan.md` (required), `spec.md` (required for user stories), `research.md`, `data-model.md`, `contracts/sidebar-and-session-contracts.md`, `quickstart.md`

**Tests**: Included for pure timer/notes logic (`sessionTimers.ts`) and Bluetooth GATT binary decoding/aggregation (`heartRateBluetooth.ts`) per Constitution Principle V (`plan.md` and `research.md`).

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (`US1`, `US2`, `US3`, `US4`)
- Exact file paths are included in every task description

## Path Conventions

- Application root: `flexi-train-reports/`
- Source code: `flexi-train-reports/src/`
- Unit tests: `flexi-train-reports/src/lib/__tests__/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm baseline test suite passes and prepare directory structure for the new Session feature

- [X] T001 Verify baseline Vitest suite passes (`npm --prefix flexi-train-reports test`) and prepare session component module folder `flexi-train-reports/src/components/session/`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Establish pure, deterministic domain helpers for session timers, rest input parsing, session notes, and Bluetooth Heart Rate Measurement GATT parsing

**⚠️ CRITICAL**: Complete Phase 2 before starting User Stories 2, 3, and 4 (User Story 1 can proceed immediately)

- [X] T002 [P] Implement pure `HEART_RATE_SERVICE_UUID` (`0x180d`), `HEART_RATE_MEASUREMENT_CHAR_UUID` (`0x2a37`), `INITIAL_HR_SUMMARY`, `parseHeartRateMeasurement(data: DataView)` (8-bit when `flags & 0x01 === 0`, 16-bit little-endian when `flags & 0x01 === 1`, returning `null` if buffer is too short or `bpm < 20 || bpm > 250`), `recordHeartRateSample(summary, bpm)` (immutable running `avgBpm = Math.round(sum / count)`, `maxBpm`, `minBpm`, `sampleCount`), `isWebBluetoothSupported`, and local Web Bluetooth TypeScript interfaces (zero `any`) in `flexi-train-reports/src/lib/heartRateBluetooth.ts`
- [X] T003 [P] Implement pure `REST_PRESETS_SECONDS` (`[30, 45, 60, 90, 120, 180]`), `formatSessionElapsed(totalSeconds)` (`HH:MM:SS`, clamping `< 0` or non-finite to `"00:00:00"`), `formatRestTime(totalSeconds)` (`MM:SS`, clamping `< 0` or non-finite to `"00:00"`), `parseRestDurationInput(raw, fallbackSeconds = 60)` (accepting seconds `"90"` or `"MM:SS"` `"1:30"`, rejecting `<= 0`/non-numeric/invalid seconds by returning `fallbackSeconds`, clamping valid values to `[5, 3600]`), and `buildSessionNotes` (composing pt-BR duration & optional Bluetooth HR summary + manual notes) in `flexi-train-reports/src/lib/sessionTimers.ts`

**Checkpoint**: Pure session helpers ready — all user stories can now proceed independently

---

## Phase 3: User Story 1 - Barra Lateral Funcional, Alinhada e Acessível em Desktop e Mobile (Priority: P1) 🎯 MVP

**Goal**: Corrigir os defeitos visuais e de usabilidade da barra lateral em desktop (expandida e recolhida) e mobile (gatilho visível e fechamento automático) e adicionar acesso à nova aba "Sessão de Treino" sem quebrar nenhuma rota existente.

**Independent Test**: Testar em desktop (expandida e recolhida com tooltips e ícones centralizados sem textos esmagados) e em mobile (`375px`, abrindo pelo botão do topo e confirmando fechamento automático ao selecionar qualquer aba).

### Implementation for User Story 1

- [X] T004 [US1] Fix `flexi-train-reports/src/components/Sidebar.tsx` to use proper expanded button height (`h-auto min-h-[48px]`) without clipping descriptions, center collapsed icons with `tooltip={item.title}` and `isActive={isActive(item.url)}`, hide brand text / "Resumo Rápido" / footer text when collapsed (`group-data-[collapsible=icon]:hidden`), adjust collapsed `SidebarContent` padding (`p-3 group-data-[collapsible=icon]:px-1.5 group-data-[collapsible=icon]:py-3`), auto-close the mobile drawer (`if (isMobile) setOpenMobile(false)`) on navigation, remove unused imports/state, and add the **"Sessão de Treino"** (`/session`, `Timer` icon) menu item
- [X] T005 [P] [US1] Create initial `WorkoutSession` page container shell with header and responsive grid layout in `flexi-train-reports/src/components/WorkoutSession.tsx`
- [X] T006 [US1] Update `flexi-train-reports/src/App.tsx` to add a mobile top bar (`md:hidden`) with `<SidebarTrigger />`, app brand label, and logout action (preventing overlap with desktop/mobile page headers) and register `<Route path="/session" element={<WorkoutSession />} />` preserving all existing routes untouched

**Checkpoint**: User Story 1 complete — Sidebar works cleanly in desktop expanded, desktop collapsed, and mobile modes, and navigates to `/session`

---

## Phase 4: User Story 2 - Controle de Tempo da Sessão: Cronômetro Geral e Descanso Editável (Priority: P1)

**Goal**: Fornecer na aba "Sessão de Treino" um cronômetro geral da aula (`HH:MM:SS`) e um temporizador de descanso editável com atalhos rápidos e alerta ao término, isolados para nunca interferir na digitação do treino.

**Independent Test**: Abrir `/session`, testar iniciar/pausar/retomar/zerar no cronômetro geral, editar descanso manualmente (`15`, `1:30`, valores inválidos `0`/`abc`), disparar descanso curto verificando alerta visual/sonoro e confirmar que digitar no Parser integrado não perde foco durante a contagem.

### Tests for User Story 2

- [X] T007 [P] [US2] Create unit tests for `formatSessionElapsed`, `formatRestTime`, `parseRestDurationInput` (`"90"`, `"1:30"`, `"0"`, `"-10"`, `"abc"`, `"1:75"`, bounds `5..3600`), and `buildSessionNotes` (with/without duration, HR summary, and manual notes) in `flexi-train-reports/src/lib/__tests__/sessionTimers.test.ts`

### Implementation for User Story 2

- [X] T008 [P] [US2] Implement `useSessionTimers` hook using monotonic `Date.now()` deltas (250 ms interval) for session stopwatch (`elapsedSeconds`, `formattedElapsed`, `isRunning`, `start`, `pause`, `toggle`, `reset`) and editable rest countdown (`configuredSeconds` default `60`, `remainingSeconds`, `formattedRemaining`, `status: 'idle' | 'running' | 'paused' | 'finished'`, `soundEnabled`, `setSoundEnabled`, `applyRestInput`, `selectPreset`, `start`, `pause`, `resume`, `reset`) with one-shot toast and safe `try/catch` Web Audio API beep on finish in `flexi-train-reports/src/hooks/useSessionTimers.ts`
- [X] T009 [US2] Create isolated `SessionTimerCard` component rendering the `HH:MM:SS` session stopwatch, editable rest duration input (seconds or `MM:SS`), quick preset buttons (`30s`, `45s`, `60s`, `90s`, `120s`, `180s`), countdown progress bar, sound alert switch, and syncing `elapsedSecondsRef.current` without triggering parent re-renders in `flexi-train-reports/src/components/session/SessionTimerCard.tsx`
- [X] T010 [US2] Integrate `SessionTimerCard` and `elapsedSecondsRef` into `flexi-train-reports/src/components/WorkoutSession.tsx`

**Checkpoint**: User Story 2 complete — Stopwatch and editable rest timer work independently with zero focus disruption

---

## Phase 5: User Story 3 - Parser Inteligente Integrado, Quantificação de Volume e Salvamento por Aluno (Priority: P1)

**Goal**: Permitir selecionar aluno cadastrado, digitar exercícios nos formatos do Parser Inteligente de Treinos, quantificar exatamente séries/repetições/volume usando os mesmos parâmetros do Parser e salvar o treino diretamente no histórico do aluno (atualizando Histórico e Dashboard imediatamente).

**Independent Test**: Selecionar um aluno cadastrado em `/session`, inserir exercícios incluindo unilateral `2x10/10x8kg` e decimal `3x12x57,5kg`, confirmar paridade de 100% com `/parser`, validar bloqueio ao tentar salvar sem aluno/exercícios, salvar e verificar aparição imediata em `/workouts` e `/`.

### Implementation for User Story 3

- [X] T011 [US3] Create `SessionParserSection` component loading enrolled students via `useQuery({ queryKey: ['students'], queryFn: getAlunos })`, local ISO date default (`formatLocalIsoDate`), optional workout type, editable observations with auto-summary toggle (`includeSessionSummaryInNotes` default `true`), integrated workout text area with live `useMemo(() => parseWorkoutTextModel(workoutText), [workoutText])` + `getExerciseTotalReps` volume quantification, aligned exercise summary cards, validation blocking empty student or 0 exercises, and `createWorkout` + `queryClient.invalidateQueries({ queryKey: ['workouts'] })` preserving draft on network error in `flexi-train-reports/src/components/session/SessionParserSection.tsx`
- [X] T012 [US3] Integrate `SessionParserSection` (passing `elapsedSecondsRef` and `hrSummaryRef`) into `flexi-train-reports/src/components/WorkoutSession.tsx` and confirm `/parser` remains untouched and regression-free

**Checkpoint**: User Story 3 complete — Full live session control + volume quantification + student workout saving works end-to-end

---

## Phase 6: User Story 4 - Monitor Cardíaco via Bluetooth durante a Sessão (Priority: P2)

**Goal**: Adicionar painel opcional de monitor cardíaco via Web Bluetooth (GATT `0x180D` / `0x2A37`) exibindo BPM em tempo real, média e máxima da sessão, com desconexão segura e degradação graciosa em navegadores sem suporte.

**Independent Test**: Testar cancelamento silencioso do pareamento e leitura em navegador compatível (Chrome/Edge) e confirmar banner orientativo sem erros em navegador sem Web Bluetooth, mantendo cronômetro, descanso, parser e salvamento 100% operacionais.

### Tests for User Story 4

- [X] T013 [P] [US4] Create unit tests for `parseHeartRateMeasurement` (8-bit and 16-bit little-endian GATT `0x2A37`, short buffers, out-of-range `< 20` / `> 250`), `recordHeartRateSample` (running `avgBpm`, `maxBpm`, `minBpm`, `sampleCount`), and `isWebBluetoothSupported` in `flexi-train-reports/src/lib/__tests__/heartRateBluetooth.test.ts`

### Implementation for User Story 4

- [X] T014 [P] [US4] Implement `useBluetoothHeartRate` hook handling `status: 'unsupported' | 'disconnected' | 'connecting' | 'connected'`, GATT `0x180D`/`0x2A37` notification subscription, silent return to `'disconnected'` on user cancel (`NotFoundError`), `gattserverdisconnected` handling preserving session summary, manual disconnect, and listener/GATT cleanup on unmount in `flexi-train-reports/src/hooks/useBluetoothHeartRate.ts`
- [X] T015 [US4] Create `HeartRateBluetoothCard` component rendering status badge, paired device name, live BPM (`tabular-nums`), session avg/max/sample count, connect/disconnect/reset controls, clear unsupported-browser fallback message, and syncing `hrSummaryRef.current` without re-rendering sibling parser input in `flexi-train-reports/src/components/session/HeartRateBluetoothCard.tsx`
- [X] T016 [US4] Integrate `HeartRateBluetoothCard` and `hrSummaryRef` into `flexi-train-reports/src/components/WorkoutSession.tsx`

**Checkpoint**: All 4 user stories complete and independently verified

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Final hygiene audit, automated quality gates, and end-to-end quickstart verification

- [X] T017 [P] Audit all created and modified files under `flexi-train-reports/src/` to confirm zero `any` casts, no unused imports/variables, responsive layout on desktop and mobile, and consistent pt-BR feedback
- [X] T018 Run automated quality gates (`npm test`, `npm run lint`, and `npm run build`) inside `flexi-train-reports/` and resolve any errors or warnings introduced
- [X] T019 Validate all scenarios in `specs/002-sidebar-fix-workout-session/quickstart.md` (Sidebar desktop/collapsed/mobile, stopwatch & editable rest timer, Parser parity & save cache sync, Bluetooth supported/unsupported states)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Starts immediately (`T001`)
- **Foundational (Phase 2)**: `T002` and `T003` can run in parallel after `T001` — BLOCKS Phases 4, 5, and 6
- **User Story 1 (Phase 3 - P1)**: Can run in parallel with Phase 2 (`T004`, `T005` → `T006`)
- **User Story 2 (Phase 4 - P1)**: Depends on `T003` and `T005` (`T007`, `T008` in parallel → `T009` → `T010`)
- **User Story 3 (Phase 5 - P1)**: Depends on `T003` and `T010` (`T011` → `T012`)
- **User Story 4 (Phase 6 - P2)**: Depends on `T002` and `T012` (`T013`, `T014` in parallel → `T015` → `T016`)
- **Polish (Phase 7)**: Depends on Phases 3–6 (`T017` → `T018` → `T019`)

### Parallel Opportunities

- **Phase 2**: `T002` (`heartRateBluetooth.ts`) and `T003` (`sessionTimers.ts`) are completely independent files.
- **Cross-Story Independent Files**: `T004` (`Sidebar.tsx`), `T007` (`sessionTimers.test.ts`), `T008` (`useSessionTimers.ts`), `T011` (`SessionParserSection.tsx`), `T013` (`heartRateBluetooth.test.ts`), and `T014` (`useBluetoothHeartRate.ts`) operate on distinct files and can be built in parallel once Phase 2 completes.
- **Sequential Coordination Point**: `WorkoutSession.tsx` is touched sequentially (`T005` → `T010` → `T012` → `T016`) to avoid merge conflicts.

---

## Parallel Example: Foundational + Tests + Hooks

```text
# Launch pure modules in parallel (Phase 2):
T002: flexi-train-reports/src/lib/heartRateBluetooth.ts
T003: flexi-train-reports/src/lib/sessionTimers.ts

# Once Phase 2 finishes, launch tests and hooks across US2 and US4 in parallel:
T007: flexi-train-reports/src/lib/__tests__/sessionTimers.test.ts
T008: flexi-train-reports/src/hooks/useSessionTimers.ts
T013: flexi-train-reports/src/lib/__tests__/heartRateBluetooth.test.ts
T014: flexi-train-reports/src/hooks/useBluetoothHeartRate.ts
```

---

## Implementation Strategy

### MVP First (P1 Stories: US1 + US2 + US3)

1. Complete Phase 1 (Setup) and Phase 2 (Foundational pure helpers).
2. Complete Phase 3 (**US1 — Sidebar corrigida em desktop/mobile + rota `/session`**).
3. Complete Phase 4 (**US2 — Cronômetro + descanso editável**) and Phase 5 (**US3 — Parser integrado + quantificação de volume + salvamento por aluno**).
4. **STOP and VALIDATE**: Confirm `npm test`, `npm run lint`, and `npm run build` pass and all P1 user journeys work cleanly.

### Full Incremental Delivery

5. Complete Phase 6 (**US4 — Monitor cardíaco via Web Bluetooth com degradação graciosa**).
6. Complete Phase 7 (**Polish & Quickstart validation**).

---

## Notes

- `[P]` tasks operate on separate files with no unmet dependencies in the same phase.
- `[US#]` labels trace each task to `specs/002-sidebar-fix-workout-session/spec.md`.
- Every task includes exact file paths and verbatim constraints from `data-model.md` so `/speckit-implement` can execute directly.
