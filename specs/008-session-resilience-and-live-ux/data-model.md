# Data Model: Resiliência da Sessão ao Vivo e Experiência de Atendimento

**Feature**: `008-session-resilience-and-live-ux`  
**Date**: 2026-12-21  
**Scope**: Modelos em memória e persistência local isolada por usuário (zero migrações SQL no Supabase).

---

## 1. `SessionDraft` (`src/lib/sessionDraft.ts`)

Chave no `localStorage`: `getScopedStorageKey(userId, "active_session_draft")`

| Campo | Tipo | Descrição |
|---|---|---|
| `schemaVersion` | `1` | Versão do formato para validação segura |
| `updatedAt` | `number` | Timestamp (ms) da última atualização |
| `selectedAlunoId` | `string` | ID do aluno selecionado (`""` se nenhum) |
| `dataTreino` | `string` | Data local ISO (`YYYY-MM-DD`) |
| `tipoTreino` | `string` | Rótulo opcional (ex.: `"Treino A"`) |
| `workoutText` | `string` | Texto digitado no Parser |
| `manualNotes` | `string` | Observações manuais do professor |
| `includeAutoSummary` | `boolean` | Se inclui tempo e BPM ao salvar |
| `autoRestOnComplete` | `boolean` | Se inicia descanso ao marcar série concluída |
| `completedSetKeys` | `string[]` | Chaves das séries concluídas no checklist |
| `sessionBaseMs` | `number` | Tempo acumulado do cronômetro antes do início atual |
| `sessionStartedAtMs` | `number \| null` | Timestamp de início caso cronômetro esteja rodando |
| `configuredRestSeconds` | `number` | Duração padrão do descanso (`5`–`3600`s) |
| `restEndAtMs` | `number \| null` | Timestamp de término caso descanso esteja rodando |
| `restRemainingSeconds` | `number` | Segundos restantes quando pausado/parado |
| `restStatus` | `"idle" \| "running" \| "paused" \| "finished"` | Estado atual do descanso |
| `hrSummary` | `HeartRateSessionSummary` | Resumo e janela recente de BPM da sessão |

### Regras de Validação e Limpeza
1. Se JSON inválido, `schemaVersion !== 1` ou tipos críticos ausentes → descartar silenciosamente e retornar `null`.
2. Se não houver conteúdo útil (`sessionBaseMs === 0`, `sessionStartedAtMs === null`, `workoutText`, `manualNotes`, `selectedAlunoId` vazios e `hrSummary.sampleCount === 0`) → `hasMeaningfulSessionDraft(draft)` retorna `false`.
3. Ao salvar o treino com sucesso ou ao descartar rascunho → remover imediatamente a chave do `localStorage`.

---

## 2. `HeartRateSessionSummary` (estendido em `src/lib/heartRateBluetooth.ts`)

| Campo | Tipo | Novo? | Descrição |
|---|---|---|---|
| `currentBpm` | `number \| null` | Não | Última leitura válida (`20`–`250`) |
| `avgBpm` | `number \| null` | Não | Média arredondada |
| `maxBpm` | `number \| null` | Não | Maior leitura válida |
| `minBpm` | `number \| null` | Não | Menor leitura válida (agora exibida e registrada!) |
| `sampleCount` | `number` | Não | Total de leituras válidas |
| `sumBpm` | `number` | Não | Soma acumulada para cálculo exato de média |
| `recentSamples` | `number[]` | Sim | Últimas `60` amostras válidas (ordem cronológica) para o sparkline |

---

## 3. `UnrecognizedWorkoutLine` (novo em `src/lib/workoutParserModel.ts`)

| Campo | Tipo | Descrição |
|---|---|---|
| `lineNumber` | `number` | Número da linha (base 1) no texto digitado |
| `text` | `string` | Conteúdo da linha original (trimmed) |
| `reason` | `"invalid_format" \| "missing_exercise" \| "missing_sets"` | Motivo pelo qual a linha não foi contabilizada |
