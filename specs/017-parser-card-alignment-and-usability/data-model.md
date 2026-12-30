# Data Model: Alinhamento do Cartão Exportado do Parser e Usabilidade

**Feature**: `017-parser-card-alignment-and-usability`

> **Zero migrações SQL / zero alterações estruturais nas 13 tabelas existentes do Supabase.**

## 1. Modelos Client-Side (`src/lib/parserDraft.ts`)
- **`WeightStepKg`**: `1 | 2 | 2.5 | 5` (padrão `2`)
- **`ParserDraft`**:
  - `schemaVersion`: `1`
  - `updatedAt`: `number`
  - `selectedAlunoId`: `string`
  - `dataTreino`: `string` (`YYYY-MM-DD`)
  - `tipoTreino`: `string`
  - `workoutText`: `string`
- Storage keys escopadas via `getScopedStorageKey(userId, ...)`:
  - `parser_draft_v1`
  - `session_weight_step_v1`

## 2. Atualização em `WorkoutCardLayoutConfig` (`src/lib/workoutCardLayout.ts`)
- Rebalanceamento das larguras de coluna (mantendo `cardWidth = 720`, `minHeight = 1280`):
  - `spacious`: `setsWidth: 74`, `repsWidth: 82`, `volumeWidth: 126`, `gap: 10`
  - `standard`: `setsWidth: 68`, `repsWidth: 76`, `volumeWidth: 122`, `gap: 8`
  - `compact`: `setsWidth: 62`, `repsWidth: 72`, `volumeWidth: 118`, `gap: 8`
  - `extended`: `setsWidth: 62`, `repsWidth: 72`, `volumeWidth: 118`, `gap: 8`

## 3. Extensão em `EditableCheckinExercise` (`src/lib/studentCheckin.ts`)
- Campo opcional `isExtra?: boolean` (permite exibir badge `Extra` e botão de excluir o exercício inteiro antes de finalizar o check-in).

## 4. Recorrência Semanal na Agenda (`src/lib/scheduleHelpers.ts`)
- **`WeeklyRecurrenceOptions`**: `{ startDateIso: string; weekdays: number[]; weeksCount: number }`
  - `weekdays`: valores `0..6` (Dom=0, Seg=1, ..., Sáb=6)
  - `weeksCount`: inteiro clamped em `1..12` (padrão `4`)
- Retorna `string[]` de datas ISO (`YYYY-MM-DD`) ordenadas e sem duplicatas.
