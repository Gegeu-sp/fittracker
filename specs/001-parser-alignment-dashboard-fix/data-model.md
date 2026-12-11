# Data Model: Alinhamento Universal do Parser de Treinos e Estabilidade do Painel Principal

**Feature**: `001-parser-alignment-dashboard-fix` | **Date**: 2026-12-11

> Nenhuma alteração de esquema de banco de dados (tabelas Supabase ou migrações SQL) é necessária para esta funcionalidade. O modelo de dados abaixo documenta as entidades de domínio client-side, regras de validação e transições de estado.

## Entities

### 1. `ExerciseSet` (`src/lib/workoutParserModel.ts`)
Representa um bloco de séries de um exercício.

| Field | Type | Validation / Rules |
|-------|------|--------------------|
| `sets` | `number` | Inteiro positivo (`>= 1`). |
| `reps` | `number \| string` | Inteiro positivo ou formato unilateral `"N/N"` (ex.: `"10/10"`). |
| `weight` | `number` | Número `>= 0` em kg (aceita vírgula ou ponto na entrada, armazenado como `number`). |
| `volume` | `number` | Derivado deterministicamente: `sets * effectiveReps * weight`, onde `effectiveReps` soma ambos os lados quando unilateral (`10/10` → `20`). |

### 2. `Exercise` (`src/lib/workoutParserModel.ts`)
Representa um exercício estruturado dentro de um treino processado.

| Field | Type | Validation / Rules |
|-------|------|--------------------|
| `name` | `string` | Nome normalizado (inicial maiúscula, trim aplicado), não vazio. |
| `details` | `ExerciseSet[]` | Lista ordenada não vazia de blocos de séries. |
| `totalSets` | `number` | Soma exata de `detail.sets` em `details`. |
| `totalVolume` | `number` | Soma exata de `detail.volume` em `details`. |

*Derived helper*: `getExerciseTotalReps(exercise: Exercise): number` — calcula `sum(detail.sets * parseEffectiveReps(detail.reps))`, garantindo paridade entre tela do Parser, cartão exportado e persistência.

### 3. `ParsedWorkout` (`src/lib/workoutParserModel.ts`)
Representa o resultado consolidado do parser de texto.

| Field | Type | Validation / Rules |
|-------|------|--------------------|
| `exercises` | `Exercise[]` | Lista ordenada de exercícios (1 a 25+ itens suportados sem limite rígido). |
| `totalSets` | `number` | Soma exata de `exercise.totalSets`. |
| `totalReps` | `number` | Soma exata de `getExerciseTotalReps(exercise)`. |
| `totalVolume` | `number` | Soma exata de `exercise.totalVolume`. |
| `summary` | `string` | Resumo textual consolidado (`N exercícios • S séries • R repetições • V kg volume total`). |

### 4. `WorkoutCardLayoutConfig` (`src/lib/workoutCardLayout.ts`)
Define os parâmetros determinísticos de alinhamento e densidade do cartão visual exportado conforme a quantidade de exercícios e tamanho do nome do aluno.

| Field | Type | Validation / Rules |
|-------|------|--------------------|
| `tier` | `'spacious' \| 'standard' \| 'compact' \| 'extended'` | `<= 3` → `'spacious'`; `4..6` → `'standard'`; `7..10` → `'compact'`; `>= 11` → `'extended'`. |
| `cardWidth` | `number` | Fixo em `720` (px). |
| `minHeight` | `number` | Fixo em `1280` (px, garantindo proporção mínima 9:16). |
| `allowVerticalGrowth` | `boolean` | `true` (em `extended` o cartão expande além de `1280px` conforme altura natural do conteúdo, evitando qualquer corte). |
| `titleFontSize` | `number` | Escala adaptativa por comprimento de `studentName` (`> 24` → `30`, `> 18` → `36`, `> 14` → `40`, senão `46`). |
| `columns` | `{ setsWidth: number; repsWidth: number; volumeWidth: number; gap: number }` | Larguras fixas de trilha de Grid por `tier` (ex.: `74 / 78 / 102` em `standard`, `66 / 70 / 94` em `compact`/`extended`) com `tabular-nums`, assegurando alinhamento vertical perfeito para valores até 6+ dígitos. |
| `spacing` | `{ contentPadding: string; sectionPadding: string; sectionGap: number; itemPaddingY: number; headerMarginBottom: number }` | Espaçamento proporcional à faixa de densidade. |
| `typography` | `{ dateFontSize: number; sectionTitleFontSize: number; exerciseNameFontSize: number; statValueFontSize: number; statLabelFontSize: number; summaryValueFontSize: number; summaryLabelFontSize: number; footerFontSize: number }` | Escala legível mínima garantida mesmo para 20+ exercícios (`exerciseNameFontSize >= 15`, `statValueFontSize >= 16`). |

### 5. `EditWorkoutState` (`src/lib/workoutParserModel.ts` / navegação `WorkoutHistory` → `WorkoutParser`)
Contrato de estado recebido via `react-router-dom` `location.state` ao editar um treino existente.

| Field | Type | Validation / Rules |
|-------|------|--------------------|
| `id` | `string \| null` | UUID do treino em edição (ou `null` para cópia/novo). |
| `aluno_id` | `string` | UUID do aluno proprietário. |
| `data_treino` | `string` | Data ISO `YYYY-MM-DD`. |
| `tipo_treino` | `string \| null \| undefined` | Rótulo opcional do treino. |
| `exercises` | `{ nome: string; exercise_sets: { series: number; repeticoes: string; peso: number }[] }[]` | Exercícios ordenados para serialização via `serializeWorkoutToText`. |

### 6. `WeeklyVolumePoint` (`src/lib/weeklyVolume.ts`)
Ponto diário derivado para o gráfico de Performance Semanal do Painel Principal.

| Field | Type | Validation / Rules |
|-------|------|--------------------|
| `name` | `string` | Rótulo curto do dia da semana em `pt-BR` (ex.: `seg.`, `ter.`). |
| `volume` | `number` | Soma arredondada (`Math.round`) de `volume_total` (kg) de todos os treinos naquela data local (`>= 0`). |
| `fullDate` | `string` | Chave de data local ISO `YYYY-MM-DD` (construída com ano/mês/dia locais, sem UTC shift). |

## State Transitions

### Fluxo do Parser de Treinos
1. **Idle / Editing Input**: Usuário seleciona aluno, data, tipo e texto (ou hidrata de `location.state.editWorkout` via `serializeWorkoutToText` + parsing imediato).
2. **Parsed**: `parseWorkoutTextModel(text)` gera `ParsedWorkout` sincronamente; se `exercises.length === 0`, exibe feedback de formato inválido e mantém `parsedWorkout = null`.
3. **Rendered & Ready**: `WorkoutResultPanel` exibe resumo + lista alinhada; `WorkoutCardPreview` renderiza off-screen usando `computeWorkoutCardLayout(exercises.length, studentName.length)`.
4. **Export / Send**: `exportWorkoutCardToDataUrl` mede `scrollHeight` real (`Math.max(1280, scrollHeight)`) e gera PNG alinhado para download (Story) ou envio base64 (WhatsApp, desacoplado de falhas).
5. **Persisted & Synced**: `createWorkout` ou `updateWorkout` salva no Supabase → `queryClient.invalidateQueries({ queryKey: ['workouts'] })` → limpa formulário.

### Fluxo do Gráfico Semanal no Painel Principal
1. **Loaded / Updated (`workouts`)**: TanStack Query fornece `workouts` (e refaz fetch automaticamente após invalidação de `['workouts']` em `WorkoutParser` ou `WorkoutHistory`).
2. **Derived (`useMemo`)**: `buildWeeklyVolumeSeries(workouts)` deriva os 7 `WeeklyVolumePoint` de forma pura durante o render, sem nenhum `setState`.
3. **Rendered**: O gráfico de barras exibe os 7 dias imediatamente consistentes com os dados atuais (inclusive retorno a zero quando todos os treinos recentes forem excluídos).
