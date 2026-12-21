---

description: "Lista de tarefas ordenada e acionável para a feature 008-session-resilience-and-live-ux"
---

# Tasks: Resiliência da Sessão ao Vivo e Experiência de Atendimento

**Input**: Documentos de design em `/specs/008-session-resilience-and-live-ux/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/session-contracts.md`, `quickstart.md`

**Tests**: Inclui testes unitários em Vitest para toda lógica pura nova/estendida (`sessionDraft.ts`, `workoutParserModel.ts`, `sessionTimers.ts`, `heartRateBluetooth.ts`), além de lint, typecheck, build e roteiro de validação em `quickstart.md`.

**Organization**: As tarefas estão organizadas por história de usuário para permitir implementação e validação independentes de cada incremento.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode rodar em paralelo (arquivos distintos, sem dependência bloqueante)
- **[Story]**: História de usuário correspondente (`US1`, `US2`, `US3`, `US4`) — aplicada exclusivamente às fases das histórias de usuário
- Todas as tarefas incluem caminhos exatos a partir da raiz do repositório

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirmar baseline de testes antes de iniciar alterações

- [X] T001 Confirmar a baseline de testes unitários em `flexi-train-reports/package.json` executando `npm --prefix flexi-train-reports test`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Módulos puros e contratos compartilhados que sustentam todas as histórias de `/session`

**⚠️ CRITICAL**: As histórias de usuário dependem destes helpers testados

- [X] T002 Criar módulo puro `flexi-train-reports/src/lib/sessionDraft.ts` com `SESSION_DRAFT_SCHEMA_VERSION = 1`, interface `SessionDraft`, `loadSessionDraft`, `saveSessionDraft`, `clearSessionDraft` (usando `getScopedStorageKey(userId, "active_session_draft")`) e `hasMeaningfulSessionDraft`
- [X] T003 [P] Estender `flexi-train-reports/src/lib/workoutParserModel.ts` adicionando `UnrecognizedWorkoutLine` e `findUnrecognizedWorkoutLines(text)` reutilizando os padrões existentes de parsing sem alterar o comportamento de `parseWorkoutTextModel`
- [X] T004 [P] Estender `flexi-train-reports/src/lib/heartRateBluetooth.ts` (adicionando `MAX_RECENT_HR_SAMPLES = 60` e janela `recentSamples` em `HeartRateSessionSummary`) e `flexi-train-reports/src/lib/sessionTimers.ts` (adicionando `adjustRestDuration` e incluindo `mín` em `buildSessionNotes`)
- [X] T005 [P] Criar `flexi-train-reports/src/lib/__tests__/sessionDraft.test.ts` e atualizar `flexi-train-reports/src/lib/__tests__/workoutParserModel.test.ts`, `flexi-train-reports/src/lib/__tests__/heartRateBluetooth.test.ts` e `flexi-train-reports/src/lib/__tests__/sessionTimers.test.ts` cobrindo toda lógica pura de `T002`–`T004`

**Checkpoint**: Base pura implementada e coberta por testes Vitest

---

## Phase 3: User Story 1 - Sessão Resiliente e Proteção contra Erros (Priority: P1) 🎯 MVP

**Goal**: Persistir/restaurar rascunho da sessão isolado por conta, proteger contra saída acidental, limpar aluno após salvar e alertar linhas não reconhecidas no Parser

**Independent Test**: Iniciar cronômetro, selecionar aluno, digitar exercícios com 1 linha inválida, recarregar `/session`, confirmar alerta e restauração; descartar rascunho; salvar treino e confirmar limpeza total (incluindo `selectedAlunoId`)

### Implementation for User Story 1

- [X] T006 [US1] Atualizar `flexi-train-reports/src/hooks/useSessionTimers.ts` para aceitar estado inicial restaurado do rascunho, expor referências/snapshot (`getTimerSnapshot`) e suportar hidratação segura ao retomar sessão em andamento
- [X] T007 [US1] Atualizar `flexi-train-reports/src/components/WorkoutSession.tsx` para orquestrar persistência/restauração de `SessionDraft` por `userId` (`useAuth`), alerta `beforeunload` enquanto houver sessão ativa ou texto não salvo, banner discreto com ação **Descartar Rascunho** e limpeza completa ao salvar
- [X] T008 [US1] Atualizar `flexi-train-reports/src/components/session/SessionParserSection.tsx` para limpar `selectedAlunoId` ao salvar com sucesso (evitando salvar próximo treino no aluno anterior), sincronizar campos com o rascunho e exibir alerta visual das linhas retornadas por `findUnrecognizedWorkoutLines`

**Checkpoint**: User Story 1 funcional e testável de forma independente como MVP

---

## Phase 4: User Story 2 - Reaproveitamento Rápido e Checklist Integrado (Priority: P2)

**Goal**: Copiar último treino do aluno selecionado em 1 clique e oferecer checklist de séries integrado ao descanso automático

**Independent Test**: Selecionar aluno com histórico, clicar **Copiar último treino** e conferir preenchimento; ativar **Descanso automático ao concluir série**, marcar uma série e confirmar início imediato da contagem regressiva

### Implementation for User Story 2

- [X] T009 [US2] Adicionar em `flexi-train-reports/src/components/session/SessionParserSection.tsx` a ação **Copiar último treino** (usando `getWorkoutsByAluno` + `serializeWorkoutToText` e confirmação via `ConfirmDialog` caso haja texto digitado diferente) e aviso claro quando o aluno não possuir treinos anteriores
- [X] T010 [US2] Implementar checklist interativo por série/exercício (`completedSetKeys`, indicador `concluídas / total`) e toggle **Descanso automático ao concluir série** em `flexi-train-reports/src/components/session/SessionParserSection.tsx`, acionando o timer via sinal/ref em `flexi-train-reports/src/components/WorkoutSession.tsx` sem causar re-render do editor no tick do relógio

**Checkpoint**: User Stories 1 e 2 funcionais de forma independente

---

## Phase 5: User Story 3 - Ergonomia Mobile e Telemetria Cardíaca Completa (Priority: P3)

**Goal**: Ajustes rápidos `-15s`/`+15s`, Wake Lock, vibração no fim do descanso, exibição de `minBpm` + sparkline SVG e reconexão rápida ao sensor BLE

**Independent Test**: Acionar `-15s`/`+15s` durante o descanso, testar toggle **Manter tela acesa**, verificar `Mínima` / `Média` / `Máxima` / `Leituras` + sparkline SVG e ação **Reconectar** após desconexão

### Implementation for User Story 3

- [X] T011 [P] [US3] Criar hook `flexi-train-reports/src/hooks/useScreenWakeLock.ts` encapsulando Screen Wake Lock com degradação graciosa e reaquisição em `visibilitychange`
- [X] T012 [P] [US3] Atualizar `flexi-train-reports/src/hooks/useBluetoothHeartRate.ts` e `flexi-train-reports/src/components/session/HeartRateBluetoothCard.tsx` para hidratar `recentSamples`/resumo do rascunho, exibir `Mínima BPM`, renderizar sparkline SVG compacto e oferecer botão **Reconectar** para o mesmo dispositivo pareado (`canReconnect` / `reconnect`)
- [X] T013 [US3] Atualizar `flexi-train-reports/src/hooks/useSessionTimers.ts` e `flexi-train-reports/src/components/session/SessionTimerCard.tsx` para adicionar `adjustRest` (`-15s` / `+15s`), vibração (`navigator.vibrate`) ao finalizar descanso e toggle **Manter tela acesa** via `useScreenWakeLock`

**Checkpoint**: User Stories 1, 2 e 3 funcionais de forma independente

---

## Phase 6: User Story 4 - Seleção Qualificada de Aluno e Acessibilidade (Priority: P4)

**Goal**: Priorizar alunos ativos com resumo compacto de status/objetivos, aplicar descanso válido no `onBlur` e garantir associação de rótulos acessíveis

**Independent Test**: Conferir ordem `ativo` → `pausado` → `inativo` no seletor, visualização de objetivos do aluno selecionado, aplicação automática do descanso ao sair do campo e associação `htmlFor`/`id`

### Implementation for User Story 4

- [X] T014 [US4] Atualizar `flexi-train-reports/src/components/session/SessionParserSection.tsx` (ordenação de alunos ativos no topo, resumo compacto de status e objetivos via `parseStudentObjectives`, `htmlFor="session-student-select"` / `id="session-student-select"`) e `flexi-train-reports/src/components/session/SessionTimerCard.tsx` (aplicação automática de valor válido no `onBlur` do campo de descanso)

**Checkpoint**: Todas as histórias de usuário (`US1`–`US4`) implementadas e verificáveis

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Verificação automatizada completa, build de produção e conferência ponta a ponta

- [X] T015 [P] Executar suíte completa de testes (`npm --prefix flexi-train-reports test`), lint (`npm --prefix flexi-train-reports run lint`), typecheck (`npx --prefix flexi-train-reports tsc --noEmit -p flexi-train-reports/tsconfig.app.json`) e build de produção (`npm --prefix flexi-train-reports run build`) conforme `specs/008-session-resilience-and-live-ux/quickstart.md`
- [X] T016 Conferir todos os cenários do checklist em `specs/008-session-resilience-and-live-ux/quickstart.md` cobrindo `S1`–`S9` (rascunho, isolamento por conta, `beforeunload`, limpeza do aluno, linhas inválidas, copiar último treino, checklist + descanso automático, `-15s`/`+15s`, Wake Lock, vibração, `minBpm`/sparkline/reconexão BLE, ordenação de alunos e acessibilidade)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Sem dependências (`T001`)
- **Foundational (Phase 2)**: Depende de `T001`; `T002`, `T003` `[P]` e `T004` `[P]` podem rodar em paralelo; `T005` `[P]` valida todos eles
- **User Story 1 (Phase 3 - P1 🎯 MVP)**: Depende de Phase 2 (`T002`, `T003`)
- **User Story 2 (Phase 4 - P2)**: Depende de `T008` (mesmo arquivo `SessionParserSection.tsx`) e `T007` (sinal de disparo em `WorkoutSession.tsx`)
- **User Story 3 (Phase 5 - P3)**: `T011` `[P]` e `T012` `[P]` podem rodar em paralelo; `T013` depende de `T011` e `T006`
- **User Story 4 (Phase 6 - P4)**: Roda após `T010` e `T013` para evitar conflito em `SessionParserSection.tsx` e `SessionTimerCard.tsx`
- **Polish (Phase 7)**: Depende da conclusão de `T001`–`T014`

### Parallel Opportunities

- `T003` `[P]`, `T004` `[P]` e `T005` `[P]` em arquivos distintos na Fase 2
- `T011` `[P]` (`useScreenWakeLock.ts`) e `T012` `[P]` (`useBluetoothHeartRate.ts` / `HeartRateBluetoothCard.tsx`) em paralelo na Fase 5
- `T015` `[P]` (testes, lint, tsc, build) junto à revisão de `T016`

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Concluir Phase 1 (`T001`) e Phase 2 (`T002`–`T005`)
2. Concluir Phase 3 (`T006`–`T008` — User Story 1)
3. **STOP and VALIDATE**: Confirmar recuperação de rascunho, `beforeunload`, limpeza do aluno e alerta de linhas inválidas

### Incremental Delivery

1. Setup + Foundational (`T001`–`T005`) → módulos puros testados
2. US1 (`T006`–`T008`) → resiliência e proteção operacional (MVP)
3. US2 (`T009`–`T010`) → produtividade com cópia do último treino e checklist integrado
4. US3 (`T011`–`T013`) → ergonomia mobile e telemetria cardíaca completa
5. US4 (`T014`) → priorização de alunos e acessibilidade
6. Polish (`T015`–`T016`) → testes, lint, typecheck, build e roteiro final

---

## Notes

- Zero novas dependências npm e zero migrações SQL
- Todos os dados de rascunho permanecem isolados por `userId` via `getScopedStorageKey`
- Para iniciar a implementação ordenada, execute `/speckit-implement`
