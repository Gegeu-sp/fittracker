# Modelo de Dados Analítico: Painel Avançado de Controle de Treino do Aluno

**Feature**: `004-student-training-analytics` | **Data**: 2026-12-16 | **Spec**: [spec.md](./spec.md)

## 1. Fonte de Dados Persistida (Somente Leitura)

Nenhum schema ou tabela é alterado no Supabase. Todas as entradas vêm de `getAlunoById(id)` e `getWorkoutsByAluno(id)` (`WorkoutWithDetails[]`):

- `workouts`: `id`, `aluno_id`, `data_treino` (`YYYY-MM-DD`), `tipo_treino`, `observacoes`, `total_exercicios`, `total_series`, `total_repeticoes`, `volume_total`
- `exercises`: `id`, `workout_id`, `nome`, `ordem`, `total_series`, `volume_total`
- `exercise_sets`: `id`, `exercise_id`, `series`, `repeticoes` (ex.: `"10"` ou `"10/10"`), `peso`, `volume`, `ordem`

### Extração Determinística de Telemetria (`observacoes`)

Quando presente na string `observacoes` gravada por `WorkoutSession`:
- `Duração da sessão: HH:MM:SS` → convertido para `durationMinutes: number | null`
- `FC Bluetooth: média (\d+) bpm | máx (\d+) bpm \((\d+) leituras\)` → convertido para `{ avgHrBpm: number | null; maxHrBpm: number | null; hrSampleCount: number }`

---

## 2. Contratos de Domínio em Memória (`src/lib/studentAnalytics.ts`)

```ts
export type VolumeMetric = "tonnage" | "sets" | "reps";
export type PeriodPreset = "28d" | "56d" | "84d" | "all" | "custom";
export type MovingAverageMethod = "sma" | "ewma";
export type OneRmFormula = "epley" | "brzycki" | "lombardi";
export type MuscleGroup =
  | "Peito"
  | "Costas"
  | "Quadríceps"
  | "Posterior"
  | "Ombros"
  | "Braços"
  | "Panturrilha"
  | "Core"
  | "Outros / Geral";

export interface AnalyticsConfig {
  periodPreset: PeriodPreset;
  customStartDate?: string; // YYYY-MM-DD
  customEndDate?: string;   // YYYY-MM-DD
  metric: VolumeMetric;
  acuteWindowDays: number;   // 3..14, padrão 7
  chronicWindowDays: number; // 14..42, padrão 28 (> acuteWindowDays)
  movingAverageMethod: MovingAverageMethod;
  uncoupledChronic: boolean;
  showAcwrOverlay: boolean;
  oneRmFormula: OneRmFormula;
  weeklySetTargets: { mev: number; mav: number; mrv: number };
  prilepinHypertrophyAdapt: boolean;
  referenceDate?: Date;
}
```

### Entidades Derivadas

- **`SessionTelemetry`**:
  - `durationSeconds: number | null`
  - `durationMinutes: number | null`
  - `avgHrBpm: number | null`
  - `maxHrBpm: number | null`
  - `hrSampleCount: number`
  - `hasDuration: boolean`
  - `hasHeartRate: boolean`
- **`NormalizedSet`**:
  - `series: number`, `repeticoesRaw: string`, `effectiveRepsPerSet: number`, `singleSideRepsPerSet: number`, `totalReps: number`, `weightKg: number`, `volumeKg: number`, `estimated1RmKg: number`, `isHighRepLowPrecision: boolean` (`singleSideRepsPerSet > 12`)
- **`NormalizedExercise`**:
  - `id: string`, `name: string`, `normalizedName: string`, `muscleGroup: MuscleGroup`, `setsCount: number`, `totalReps: number`, `tonnageKg: number`, `bestEstimated1RmKg: number`, `hasHighRepSets: boolean`, `sets: NormalizedSet[]`
- **`NormalizedSession`**:
  - `id: string`, `date: string` (`YYYY-MM-DD`), `tipoTreino: string | null`, `observacoes: string | null`, `tonnageKg: number`, `setsCount: number`, `repsCount: number`, `exercisesCount: number`, `telemetry: SessionTelemetry`, `exercises: NormalizedExercise[]`, `acwrAtDate: number | null`
- **`DailyLoadPoint`**:
  - `date: string`, `displayDate: string`, `tonnageKg: number`, `setsCount: number`, `repsCount: number`, `metricValue: number`, `acuteAvg: number | null`, `chronicAvg: number | null`, `acwr: number | null`, `trained: boolean`, `sessionCount: number`
- **`WeeklyLoadPoint`**:
  - `weekKey: string`, `weekLabel: string`, `startDate: string`, `endDate: string`, `tonnageKg: number`, `setsCount: number`, `repsCount: number`, `metricValue: number`, `byMuscleGroup: Record<MuscleGroup, number>`
- **`AcwrZoneStatus`**:
  - `key: "none" | "low" | "ideal" | "warn" | "risk"`
  - `label: string` (`"Sem base"` | `"Destreino / deload"` | `"Zona ideal"` | `"Alerta moderado"` | `"Pico de risco"`)
  - `value: number | null`
- **`ExerciseStrengthSummary`**:
  - `exerciseKey: string`, `exerciseName: string`, `muscleGroup: MuscleGroup`, `initial1Rm: number`, `current1Rm: number`, `deltaPercent: number`, `bestLoadKg: number`, `totalSets: number`, `totalVolumeKg: number`, `hasHighRepWarning: boolean`, `weekly1Rm: { weekLabel: string; estimated1Rm: number | null }[]`
- **`ParetoExerciseItem`**:
  - `exerciseName: string`, `muscleGroup: MuscleGroup`, `metricValue: number`, `sharePercent: number`, `cumulativePercent: number`, `setsCount: number`, `repsCount: number`
- **`PrilepinAnalysis`**:
  - `sessionId: string`, `exerciseName: string`, `reference1RmKg: number`, `avgIntensityPercent: number`, `totalReps: number`, `zoneLabel: string | null` (`"55–70%"` | `"70–80%"` | `"80–90%"` | `"90%+"`), `recommendedRange: [number, number] | null`, `optimalReps: number | null`, `status: "below_55" | "under" | "optimal" | "excess" | "no_ref"`, `excessReps: number`
- **`ReconciliationRow`** & **`AuditCheckItem`**:
  - `ReconciliationRow`: `metricLabel`, `bySetTotal`, `byDailyTotal`, `byWeeklyTotal`, `matches` (`max diff < 0.01`), `unit`
  - `AuditCheckItem`: `id`, `title`, `status: "ok" | "warn"`, `detail`

---

## 3. Modelo de Extração e Parser por Período (`src/lib/studentPeriodExport.ts`)

```ts
export type PeriodParserMode = "consolidated" | "chronological";

export interface PrefillParserState {
  alunoId: string;
  workoutText: string;
  tipoTreino?: string;
  dataTreino?: string;
}
```

- **Saída consolidada (`consolidated`)**: agrupa exercícios executados dentro do intervalo filtrado mantendo o formato aceito por `parseWorkoutTextModel`:
  - Cabeçalho com nome do exercício (`ex.name`)
  - Linhas `${series}x${repeticoes}x${peso}kg` preservando formatos unilaterais (`10/10`) e decimais.
- **Saída cronológica (`chronological`)**: lista cada sessão em ordem cronológica preservando comentários/cabeçalho ou mantendo compatibilidade de parse por exercício/série; o contrato explícito de `buildPeriodParserText(..., "consolidated")` garante 100% de round-trip em `parseWorkoutTextModel`.

---

## 4. Invariantes e Regras de Validação

1. **Intervalo personalizado**: se `customStartDate > customEndDate`, sinaliza erro de validação de intervalo (`dateRangeError`) e preserva estado seguro sem quebrar gráficos.
2. **ACWR seguro**: `acuteWindowDays` sempre estritamente menor que `chronicWindowDays`; quando dias disponíveis < `chronicWindowDays` ou `chronicAvg <= 0.0001`, retorna `acwr = null` e `AcwrZoneStatus.key = "none"`.
3. **Tolerância de auditoria**: diferença absoluta máxima entre somatória direta série a série, agregação diária e agregação semanal inferior a `0.01` para tonelagem, séries e repetições.
4. **Zero dados simulados**: se nenhuma sessão no período possuir `hasHeartRate` ou `hasDuration`, todos os campos de telemetria permanecem `null` / contagem `0`.
