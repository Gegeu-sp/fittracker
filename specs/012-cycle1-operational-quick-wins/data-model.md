# Data Model: Ciclo 1 — Ganhos Rápidos Operacionais sem Alterar o Banco

**Feature**: `012-cycle1-operational-quick-wins`  
**Date**: 2026-12-22

> **Restrição garantida**: **ZERO migrações ou alterações de esquema no Supabase**. As tabelas `alunos`, `workouts`, `exercises`, `exercise_sets` e `app_settings` permanecem exatamente como estão em produção.

## 1. Estruturas de Persistência Reutilizadas (Sem Alteração)

| Tabela | Colunas Utilizadas | Papel no Ciclo 1 |
|---|---|---|
| `alunos` | `id`, `nome`, `whatsapp`, `telefone`, `status`, `foto_url` | Filtro por aluno, exibição no Histórico/Relatórios e resolução do telefone de destino no WhatsApp (`whatsapp` → `telefone`). |
| `workouts` | `id`, `aluno_id`, `data_treino`, `tipo_treino`, `observacoes`, `total_exercicios`, `total_series`, `total_repeticoes`, `volume_total`, `created_at` | Fonte para filtros do Histórico, comparativo anterior, Relatório Mensal, PRs e armazenamento legível da `PSE: X/10 (<rótulo>)` dentro de `observacoes`. |
| `exercises` | `id`, `workout_id`, `nome`, `ordem`, `total_series`, `volume_total` | Busca textual por exercício, comparativo da última sessão, cálculo de PRs e detalhe no drawer. |
| `exercise_sets` | `id`, `exercise_id`, `ordem`, `series`, `repeticoes`, `peso`, `volume` | Exibição detalhada no drawer, carregamento na Sessão ao Vivo, referência anterior e cálculo de 1RM/PRs. |

## 2. Entidades e Tipos de Domínio em Memória (Novos / Estendidos)

### 2.1 Filtros do Histórico (`src/lib/historyFiltering.ts`)

```ts
export type HistoryPeriodPreset = "7d" | "30d" | "90d" | "all" | "custom";

export interface HistoryFilterState {
  searchQuery: string;
  alunoId: string; // "all" ou UUID do aluno
  periodPreset: HistoryPeriodPreset;
  customStartDate: string; // YYYY-MM-DD ou ""
  customEndDate: string; // YYYY-MM-DD ou ""
  tipoTreino: string; // "all" ou rótulo exato
}
```

**Regras de validação**:
- `customStartDate > customEndDate` (quando ambos preenchidos): sinalizado como intervalo inválido (`isInvalidDateRange: true`) e exibe alerta claro sem retornar falso negativo silencioso.
- `searchQuery`: normalizada (trim, lowercase, sem acentos) e comparada contra `aluno.nome`, `tipo_treino`, `observacoes` e cada `exercise.nome`.

### 2.2 Escala PSE e Telemetria (`src/lib/sessionLiveHelpers.ts` + `src/lib/studentAnalytics.ts`)

```ts
export interface PseScaleEntry {
  value: number; // 1..10
  label: string; // ex.: "Muito leve", "Moderado", "Máximo"
  description: string;
}
```

Extensão retrocompatível em `SessionTelemetry` (`src/lib/studentAnalytics.ts`):
- `rpe: number | null` (inteiro `1..10`)
- `rpeLabel: string | null`
- `hasRpe: boolean`

Formato serializado em `workouts.observacoes`:
- `PSE: <valor>/10 (<rótulo>)` (ex.: `PSE: 8/10 (Muito difícil)`).
- Regex de extração case-insensitive tolerante a acentos e com ou sem rótulo entre parênteses:
  `/PSE:\s*(\d{1,2})\s*\/\s*10(?:\s*\(([^)]+)\))?/i` (aceitando apenas inteiros no intervalo `1..10`).

Extensão retrocompatível em `SessionDraft` (`src/lib/sessionDraft.ts`):
- `sessionRpe?: number | null` (mantendo `SESSION_DRAFT_SCHEMA_VERSION = 1`; `hasMeaningfulSessionDraft` passa a considerar `sessionRpe !== null && sessionRpe !== undefined` como rascunho significativo).

### 2.3 Referência Anterior e Ajuste Rápido (`src/lib/sessionLiveHelpers.ts`)

```ts
export interface LastExerciseReference {
  normalizedName: string;
  exerciseName: string;
  date: string; // YYYY-MM-DD
  setsSummary: string; // ex.: "3x10x60 kg" ou "1x12x40 kg • 1x10x50 kg"
  bestWeightKg: number;
  totalSets: number;
  totalReps: number;
}

export type SetQuickAdjustField = "weight" | "reps";

export interface SetQuickAdjustDelta {
  exerciseIndex: number;
  setIndex: number;
  field: SetQuickAdjustField;
  delta: number; // ex.: +2, -2, +1, -1
}
```

**Regras de validação**:
- Peso resultante limitado a `>= 0` (arredondado em até 2 casas decimais).
- Repetições resultantes limitadas a `>= 1` (para strings unilaterais `a/b`, aplica `delta` em ambas as partes com mínimo `1/1`, preservando a barra `/`).
- Índices fora dos limites retornam o `workoutText` inalterado (função total/segura).

### 2.4 Relatório Mensal, PRs e CSV (`src/lib/monthlyReportExport.ts`)

```ts
export interface MonthlyReportMonthOption {
  yearMonth: string; // YYYY-MM
  label: string; // ex.: "Dezembro de 2026"
  workoutCount: number;
}

export interface MonthlyWorkoutTypeBreakdown {
  tipoTreino: string;
  count: number;
  percentage: number;
}

export type PersonalRecordKind = "pr" | "first_record";
export type PersonalRecordMetric = "weight" | "estimated_1rm" | "both";

export interface MonthlyPersonalRecord {
  normalizedName: string;
  exerciseName: string;
  date: string; // YYYY-MM-DD dentro do mês selecionado
  kind: PersonalRecordKind;
  metric: PersonalRecordMetric;
  currentWeightKg: number;
  previousWeightKg: number | null;
  current1RmKg: number;
  previous1RmKg: number | null;
}

export interface StudentMonthlyReportData {
  yearMonth: string; // YYYY-MM
  monthLabel: string;
  totalCount: number;
  totalVolume: number;
  averageVolume: number;
  avgSessionsPerWeek: number;
  totalExercises: number;
  totalSets: number;
  typeBreakdown: MonthlyWorkoutTypeBreakdown[];
  personalRecords: MonthlyPersonalRecord[];
  workouts: WorkoutWithDetails[];
}
```

**Regras de validação**:
- Apenas séries com `weightKg > 0` e `effectiveReps > 0` são elegíveis para PRs de carga ou 1RM estimado (evita classificar peso corporal/zerados como PR).
- `previousWeightKg` e `previous1RmKg` consideram **exclusivamente** treinos com `data_treino < "${yearMonth}-01"`.
- `kind === "pr"` quando existe histórico prévio E (`currentWeightKg > previousWeightKg` OU `current1RmKg > previous1RmKg`).
- `kind === "first_record"` quando não existe registro anterior do exercício antes do mês selecionado (exibido de forma separada/identificada, sem confundir com superação de marca).
- CSV gerado com `\uFEFF` (UTF-8 BOM), separador `;`, CRLF (`\r\n`), escape RFC-4180 para `;`, `"` e quebras de linha, e valores numéricos em `pt-BR`.

### 2.5 Compartilhamento Rápido WhatsApp (`src/lib/whatsappShare.ts`)

```ts
export type PhoneSource = "whatsapp" | "telefone" | "none";

export interface ResolvedStudentPhone {
  raw: string | null;
  normalized: string | null; // apenas dígitos com DDI 55 quando válido
  display: string | null; // formato legível para exibir ao professor
  source: PhoneSource;
}
```

**Regras de validação**:
- Prioridade: `student.whatsapp` (não vazio) → `student.telefone` (não vazio) → `none`.
- Remove todos os não dígitos; se length 10 ou 11 (DDD + número BR), prefixa `55`; se já começa com `55` e tem 12 ou 13 dígitos, mantém; números com menos de 8 dígitos são tratados como inválidos (`source: "none"`, `normalized: null`).
