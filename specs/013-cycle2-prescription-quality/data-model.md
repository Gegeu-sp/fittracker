# Data Model: Ciclo 2 — Qualidade Técnica de Prescrição e Identidade Profissional

**Feature**: `013-cycle2-prescription-quality`  
**Date**: 2026-12-23

## 1. Alterações no Banco de Dados (Supabase / PostgreSQL)

> **Garantia de preservação**: **ZERO alterações** nas 5 tabelas existentes (`alunos`, `workouts`, `exercises`, `exercise_sets`, `app_settings`). Nenhuma linha histórica é alterada ou removida.

### 1.1 Nova Migração Idempotente
Arquivo: `flexi-train-reports/supabase/migrations/20261223120000_cycle2_templates_and_active_plans.sql`

#### Tabela `public.workout_templates`
| Coluna | Tipo | Restrições / Default | Descrição |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Identificador único do modelo. |
| `user_id` | `UUID` | `NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE` | Proprietário (isolamento RLS). |
| `nome` | `TEXT` | `NOT NULL CHECK (char_length(trim(nome)) > 0)` | Título do modelo (ex.: `"Empurrar A"`). |
| `categoria` | `TEXT` | `NULL` | Divisão/categoria opcional (`"A"`, `"B"`, `"Full Body"`). |
| `descricao` | `TEXT` | `NULL` | Orientações gerais opcionais. |
| `workout_text` | `TEXT` | `NOT NULL` | Roteiro no formato do Parser (fonte única de verdade). |
| `total_exercicios` | `INTEGER` | `NOT NULL DEFAULT 0` | Estimativa calculada por `parseWorkoutTextModel`. |
| `total_series` | `INTEGER` | `NOT NULL DEFAULT 0` | Estimativa calculada por `parseWorkoutTextModel`. |
| `total_repeticoes` | `INTEGER` | `NOT NULL DEFAULT 0` | Estimativa calculada por `parseWorkoutTextModel`. |
| `volume_total` | `NUMERIC(12,2)` | `NOT NULL DEFAULT 0` | Volume estimado (kg). |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Data de criação. |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Última atualização. |

Índices:
- `idx_workout_templates_user_id` em `(user_id)`
- `idx_workout_templates_user_updated` em `(user_id, updated_at DESC)`

RLS (`TO authenticated`): `SELECT`, `INSERT`, `UPDATE`, `DELETE` com `(select auth.uid()) = user_id`.

#### Tabela `public.student_active_plans`
| Coluna | Tipo | Restrições / Default | Descrição |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Identificador do vínculo. |
| `user_id` | `UUID` | `NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE` | Proprietário (isolamento RLS). |
| `aluno_id` | `UUID` | `NOT NULL REFERENCES public.alunos(id) ON DELETE CASCADE` | Aluno dono da ficha ativa. |
| `template_id` | `UUID` | `NOT NULL REFERENCES public.workout_templates(id) ON DELETE CASCADE` | Modelo vinculado (removido automaticamente se o modelo for excluído). |
| `rotulo_divisao` | `TEXT` | `NOT NULL` | Rótulo exibido na rotação (ex.: `"Treino A"`). |
| `ordem` | `INTEGER` | `NOT NULL DEFAULT 0` | Ordem na rotação (`0, 1, 2...`). |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Data do vínculo. |

Constraint:
- `UNIQUE (aluno_id, template_id)` (evita duplicar exatamente o mesmo modelo na ficha do aluno).

Índices:
- `idx_student_active_plans_user_id` em `(user_id)`
- `idx_student_active_plans_aluno_ordem` em `(aluno_id, ordem ASC)`
- `idx_student_active_plans_template_id` em `(template_id)`

RLS (`TO authenticated`):
- `SELECT`/`DELETE`: `(select auth.uid()) = user_id`.
- `INSERT`/`UPDATE`: `(select auth.uid()) = user_id` **E** `EXISTS` confirmando que `alunos.id = aluno_id AND alunos.user_id = (select auth.uid())` **E** `EXISTS` confirmando que `workout_templates.id = template_id AND workout_templates.user_id = (select auth.uid())`.

### 1.2 Chaves JSON em `public.app_settings` (Sem Migração)

1. **`key = 'trainer_profile_v1'`** (`M5`):
```json
{
  "schemaVersion": 1,
  "displayName": "Prof. Rafael Souza",
  "cref": "CREF 123456-G/SP",
  "instagram": "@rafael.personal",
  "signatureQuote": "Constância gera resultado.",
  "defaultRestSeconds": 90
}
```
- Validação: `defaultRestSeconds` inteiro entre `5` e `3600` (padrão `60`); campos textuais opcionais com limite de tamanho (`displayName <= 80`, `cref <= 40`, `instagram <= 60`, `signatureQuote <= 100`).

2. **`key = 'exercise_catalog_v1'`** (`F4`):
```json
{
  "schemaVersion": 1,
  "customExercises": [
    {
      "id": "custom-1",
      "canonicalName": "Elevação Pélvica Máquina",
      "primaryGroup": "Posterior",
      "secondaryGroups": ["Quadríceps"]
    }
  ],
  "groupOverrides": {
    "supino reto": {
      "primaryGroup": "Peito",
      "secondaryGroups": ["Ombros", "Braços"]
    }
  },
  "aliases": {
    "supino reto barra": "Supino Reto",
    "supino reto.": "Supino Reto"
  }
}
```
- Invariantes de aliases:
  - Chave normalizada (trim, lowercase, sem diacríticos, pontuação final removida).
  - Não pode ser vazia, não pode apontar para o próprio nome canônico (autorreferência), não pode duplicar alias já pertencente a outro exercício canônico e não pode criar ciclo (`A -> B -> A`).

## 2. Entidades TypeScript de Domínio

### 2.1 Modelos e Ficha Ativa (`src/lib/workoutTemplates.ts`)
- `WorkoutTemplate` (espelha `public.workout_templates["Row"]`)
- `StudentActivePlanItem` (`id`, `aluno_id`, `template_id`, `rotulo_divisao`, `ordem`, `template: WorkoutTemplate`)
- `NextDivisionSuggestion` (`item: StudentActivePlanItem | null`, `index: number`, `reason: "next_in_rotation" | "first_default" | "empty_plan"`, `lastWorkoutType: string | null`, `lastWorkoutDate: string | null`)

### 2.2 Catálogo de Exercícios (`src/lib/exerciseCatalog.ts`)
- `CatalogExercise` (`id`, `canonicalName`, `normalizedKey`, `primaryGroup: MuscleGroup`, `secondaryGroups: MuscleGroup[]`, `isCustom: boolean`, `aliases: string[]`)
- `ExerciseCatalogOverrides` (JSON de `exercise_catalog_v1`)
- `ResolvedExerciseInfo` (`canonicalName`, `normalizedKey`, `primaryGroup: MuscleGroup`, `secondaryGroups: MuscleGroup[]`, `matchedByCatalog: boolean`)
- `ResolvedExerciseCatalog` (`exercises: CatalogExercise[]`, `byNormalizedName: Map<string, CatalogExercise>`, `aliasToCanonicalKey: Map<string, string>`, `overrides: ExerciseCatalogOverrides`)
- `AliasValidationResult` (`{ valid: true; normalizedAlias: string } | { valid: false; error: string }`)

### 2.3 Perfil Profissional & Status WhatsApp (`src/lib/trainerProfile.ts` + `src/services/apiWhatsapp.ts`)
- `TrainerProfileSettings` (`schemaVersion: 1`, `displayName`, `cref`, `instagram`, `signatureQuote`, `defaultRestSeconds`)
- `WhatsappConnectionState = "not_configured" | "connected" | "connecting" | "disconnected" | "error"`
- `WhatsappInstanceStatus` (`state: WhatsappConnectionState`, `instanceName: string | null`, `detail: string | null`)
