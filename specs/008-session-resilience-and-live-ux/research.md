# Research & Technical Decisions: Resiliência da Sessão ao Vivo e Experiência de Atendimento

**Feature**: `008-session-resilience-and-live-ux`  
**Date**: 2026-12-21  
**Status**: Concluído

---

## 1. Persistência Local do Rascunho de Sessão Isolada por Conta (`S1`, `FR-001`–`FR-003`)

- **Decision**: Criar módulo puro `flexi-train-reports/src/lib/sessionDraft.ts` utilizando `getScopedStorageKey(userId, "active_session_draft")` (de `src/lib/authValidation.ts`) para salvar/restaurar/limpar o estado em andamento no `localStorage`, com validação defensiva de versão (`schemaVersion: 1`) e fallback seguro para rascunhos corrompidos.
- **Rationale**:
  - Garante isolamento absoluto entre contas no mesmo dispositivo (Princípio II e isolamento de `003-auth-account-isolation`).
  - Salva os timestamps de referência (`sessionBaseMs`, `sessionStartedAtMs`, `restEndAtMs`) em vez de apenas segundos estáticos, garantindo precisão real mesmo quando a aba móvel fica suspensa em segundo plano.
  - Em `WorkoutSession.tsx`, um hook leve registra `beforeunload` apenas quando há sessão ativa (`elapsedSeconds > 0`, `workoutText.trim().length > 0`, `manualNotes.trim().length > 0` ou `sampleCount > 0`).
- **Alternatives considered**:
  - *Salvar rascunho no Supabase*: rejeitado para v1 por exigir migração SQL, aumentar latência de digitação ao vivo e falhar em quedas de internet na academia.

## 2. Prevenção de Salvamento no Aluno Anterior (`S2`, `FR-004`)

- **Decision**: Após `createWorkout` concluir com sucesso em `SessionParserSection.tsx`, limpar `selectedAlunoId` (`""`), limpar o rascunho persistido, zerar cronômetro/descanso/resumo de BPM e exibir no toast o nome do aluno salvo + aviso claro de que o campo foi limpo para o próximo atendimento.
- **Rationale**: Elimina o risco silencioso de salvar o próximo treino no aluno errado sem adicionar modais extras.
- **Alternatives considered**:
  - *Manter o aluno selecionado com banner*: menor segurança operacional quando professores atendem vários alunos seguidos.

## 3. Detecção de Linhas Não Reconhecidas no Parser (`S5`, `FR-008`)

- **Decision**: Adicionar função pura `findUnrecognizedWorkoutLines(text: string): UnrecognizedWorkoutLine[]` em `flexi-train-reports/src/lib/workoutParserModel.ts` (reutilizando exatamente as mesmas regex de `parseWorkoutTextModel`), identificando:
  1. Linhas de tentativa de série que não fecharam um conjunto válido ou apareceram antes de qualquer exercício;
  2. Linhas que não corresponderam a nenhum padrão de série nem de nome de exercício;
  3. Cabeçalhos de exercício que terminaram sem nenhuma série válida (`reason: "missing_sets"`).
- **Rationale**: Evita regressão no comportamento consolidado de `parseWorkoutTextModel` e mantém uma única fonte de verdade para parsing (Princípio I).

## 4. Copiar Último Treino do Aluno (`S3`, `FR-005`)

- **Decision**: Em `SessionParserSection.tsx`, usar TanStack Query (`["student-workouts", selectedAlunoId]` ou `getWorkoutsByAluno`) sob demanda ao clicar em **"Copiar último treino"**, convertendo o treino mais recente com `serializeWorkoutToText` (já existente em `workoutParserModel.ts`). Se já houver texto digitado diferente, pedir confirmação via `ConfirmDialog` (já existente no projeto).
- **Rationale**: Reaproveita código existente sem criar novas APIs ou dependências.

## 5. Checklist de Séries Integrado ao Descanso Automático (`S4`, `FR-006`–`FR-007`)

- **Decision**: Gerenciar estado do checklist (`completedSetKeys: string[]`) em `SessionParserSection.tsx` (persistido no rascunho da sessão), onde cada bloco de série expandido ou linha de exercício recebe chave determinística (`${exerciseIdx}:${detailIdx}:${unitIdx}`). Ao marcar uma série como concluída com `autoRestOnComplete === true`, dispara `onTriggerRest()` passado por `WorkoutSession.tsx` (via ref/sinal numérico para manter o cronômetro isolado da digitação do parser).
- **Rationale**: Mantém o isolamento de re-render entre `SessionTimerCard` e `SessionParserSection` (o tick de 250ms continua não re-renderizando o editor de texto).

## 6. Ergonomia Mobile: `-15s`/`+15s`, Wake Lock e Vibração (`S6`, `FR-009`–`FR-011`)

- **Decision**:
  - Adicionar `adjustRestSeconds(deltaSeconds: number)` em `useSessionTimers.ts` usando helper puro `clampRestSeconds` (respeitando `[MIN_REST_SECONDS, MAX_REST_SECONDS]` ou finalizando em `0` quando decrementado para `<= 0` durante corrida).
  - Criar hook isolado `flexi-train-reports/src/hooks/useScreenWakeLock.ts` encapsulando `navigator.wakeLock.request("screen")`, com degradação graciosa se não suportado e reaquisição automática em `visibilitychange`.
  - Acionar `navigator.vibrate?.([150, 80, 150])` junto ao alerta sonoro/visual ao terminar o descanso.

## 7. Telemetria Cardíaca Completa & Reconexão Rápida BLE (`S7`, `FR-012`–`FR-014`)

- **Decision**:
  - Estender `HeartRateSessionSummary` em `flexi-train-reports/src/lib/heartRateBluetooth.ts` com `recentSamples: number[]` (janela circular limitada a `60` amostras recentes), mantendo compatibilidade retroativa com `INITIAL_HR_SUMMARY` e `minBpm`.
  - Exibir `minBpm`, `avgBpm`, `maxBpm`, `sampleCount` e um mini-gráfico SVG leve (sparkline sem nova lib) em `HeartRateBluetoothCard.tsx`.
  - Atualizar `buildSessionNotes` em `src/lib/sessionTimers.ts` para incluir `mín ${hrSummary.minBpm} bpm` quando disponível.
  - Em `useBluetoothHeartRate.ts`, expor `canReconnect` (`Boolean(deviceRef.current && status === "disconnected")`) e `reconnect()` que chama `deviceRef.current.gatt.connect()` direto no dispositivo já pareado, com fallback automático para `connect()` se falhar.

## 8. Priorização de Alunos & Acessibilidade (`S8`, `S9`, `FR-015`–`FR-017`)

- **Decision**: Ordenar `alunos` com `ativo` primeiro (depois `pausado`, depois `inativo`) via função pura/memoizada, exibir resumo compacto de status e objetivos (`parseStudentObjectives`) abaixo do seletor de aluno, associar `<Label htmlFor="session-student-select">` ao `<SelectTrigger id="session-student-select">`, e aplicar `onBlur` no campo de duração do descanso com validação visual.
