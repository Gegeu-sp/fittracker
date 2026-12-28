# Data Model: Acesso do Aluno com Check-in de Treino e Cronômetro Flutuante

**Feature**: `015-student-login-checkin-and-floating-timer`  
**Migration**: `flexi-train-reports/supabase/migrations/20261229120000_student_accounts_and_checkin.sql` (idempotente)

> **Garantia de não regressão**: **Zero** alterações estruturais nas 12 tabelas existentes (`alunos`, `app_settings`, `workouts`, `exercises`, `exercise_sets`, `workout_templates`, `student_active_plans`, `student_assessments`, `scheduled_sessions`, `student_plans`, `student_payments`, `student_share_links`).

---

## 1. Nova Tabela: `public.student_accounts`

Vincula de forma 1:1 um aluno cadastrado em `public.alunos` a uma conta própria no Supabase Auth (`auth.users`).

| Coluna | Tipo | Constraints / Default | Finalidade |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Identificador interno |
| `aluno_id` | `UUID` | `NOT NULL UNIQUE REFERENCES public.alunos(id) ON DELETE CASCADE` | Vínculo exclusivo com o aluno (limpa ao excluir aluno) |
| `trainer_user_id` | `UUID` | `NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE` | Personal responsável (proprietário dos treinos) |
| `auth_user_id` | `UUID` | `NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE` | Conta de login do aluno no Auth |
| `email` | `TEXT` | `NOT NULL CHECK (char_length(trim(email)) > 3)` | E-mail de login exibido na ficha do personal |
| `is_active` | `BOOLEAN` | `NOT NULL DEFAULT true` | Permite bloquear/reativar acesso sem perder histórico |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Data de criação do acesso |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Última alteração (ex.: troca de senha / status) |

### Índices
- `idx_student_accounts_trainer_id` em `(trainer_user_id)` (consultas e auditoria por personal).
- `UNIQUE` em `aluno_id` e `auth_user_id` já criam índices B-tree automáticos.

### Políticas RLS (`ALTER TABLE public.student_accounts ENABLE ROW LEVEL SECURITY`)
- `student_accounts_select_trainer`: `FOR SELECT TO authenticated USING ((select auth.uid()) = trainer_user_id)`
- `student_accounts_select_self`: `FOR SELECT TO authenticated USING ((select auth.uid()) = auth_user_id)`
- **Escritas (`INSERT`/`UPDATE`/`DELETE`)**: **nenhuma policy aberta para client-side**. Todas as mutações passam exclusivamente pela Edge Function `manage-student-auth` usando `service_role` após validar JWT + propriedade do `aluno_id`.

---

## 2. Funções RPC `SECURITY DEFINER` (`SET search_path = public, pg_temp`)

Todas as 3 funções aplicam `REVOKE ALL FROM PUBLIC` e `GRANT EXECUTE TO authenticated` (**zero** acesso para `anon`).

### 2.1 `public.get_my_account_role()`
Retorna `JSONB`:
```json
{
  "role": "trainer" | "student",
  "isActive": true,
  "alunoId": "uuid | null",
  "trainerUserId": "uuid | null"
}
```
- Se existir linha em `public.student_accounts` com `auth_user_id = auth.uid()` → `role: "student"` + `isActive`, `alunoId`, `trainerUserId`.
- Caso contrário → `role: "trainer"`, `isActive: true`, `alunoId: null`, `trainerUserId: auth.uid()`.
- Se `auth.uid() IS NULL` → retorna `NULL`.

### 2.2 `public.get_student_today_workspace(p_today_date DATE DEFAULT CURRENT_DATE)`
- Valida `student_accounts` onde `auth_user_id = auth.uid() AND is_active = true`; se não encontrar ou inativo, lança erro controlado (`STUDENT_ACCESS_INACTIVE`).
- Retorna `JSONB` whitelisted:
  - `student`: `{ nome, objetivo }` (zero `email`, `telefone`, `whatsapp`, `foto_url`);
  - `trainer`: `{ displayName, cref, instagram, signatureQuote, defaultRestSeconds }` (de `app_settings` chave `trainer_profile_v1`, fallback `defaultRestSeconds: 60`);
  - `todaySchedule`: `{ id, horaInicio, duracaoMin, focoDivisao, status } | null` (de `scheduled_sessions` onde `aluno_id = v.aluno_id AND user_id = v.trainer_user_id AND data_aula = p_today_date AND status <> 'remarcada'`, ordenado por `hora_inicio ASC LIMIT 1`);
  - `activePlan`: lista ordenada de `{ rotuloDivisao, templateNome, workoutText, totalExercicios, totalSeries, volumeTotal }`;
  - `recentWorkouts`: últimos 20 treinos (`id`, `dataTreino`, `tipoTreino`, `totalExercicios`, `totalSeries`, `totalRepeticoes`, `volumeTotal`, `isStudentCheckin`, `exercises: [{ nome, totalSeries, volumeTotal, sets: [{ series, repeticoes, peso, volume }] }]`) — **sem** `observacoes` internas do personal;
  - `stats`: `{ totalSessions, sessionsLast30d, hasCheckinToday }`.

### 2.3 `public.submit_student_workout_checkin(p_data_treino DATE, p_tipo_treino TEXT, p_observacoes TEXT, p_pse INTEGER, p_exercises JSONB)`
- Valida `auth.uid()` e vínculo ativo em `public.student_accounts` (`is_active = true`).
- Valida `p_pse`: `NULL` ou inteiro entre `1` e `10`.
- Valida `p_exercises`: array JSON não vazio; cada exercício exige `nome` não vazio e array `sets` não vazio; cada série exige:
  - `series`: inteiro `>= 1` e `<= 100`
  - `repeticoes`: regex `^\d+(/\d+)?$` (cada parte inteira `> 0`)
  - `peso`: numérico `>= 0` e `<= 2000`
- Calcula no servidor (idêntico a `workoutParserModel.ts`):
  - `effectiveReps`: soma das partes separadas por `/` (ex.: `'10/10'` → `20`; `'12'` → `12`)
  - `setVolume = series * effectiveReps * peso`
  - `total_exercicios`, `total_series`, `total_repeticoes`, `volume_total`
- Monta `observacoes`:
  - Sempre inicia com `[Check-in do Aluno]` (token canônico para identificação nas telas do personal)
  - Se `p_pse IS NOT NULL`: concatena `PSE: X/10`
  - Se `p_observacoes` não vazio: concatena linha separada (limitado a 1000 chars)
- Insere **em uma única transação** em `public.workouts` (`user_id = trainer_user_id`, `aluno_id = aluno_id`), `public.exercises` e `public.exercise_sets`.
- Retorna `JSONB` `{ workoutId, dataTreino, totalExercicios, totalSeries, totalRepeticoes, volumeTotal }`.

---

## 3. Entidades de Domínio no Front-End

### `AccountRoleState`
```ts
export type AccountRole = "trainer" | "student";

export interface AccountRoleInfo {
  role: AccountRole;
  isActive: boolean;
  alunoId: string | null;
  trainerUserId: string | null;
}
```

### `EditableCheckinSet` e `EditableCheckinExercise` (`src/lib/studentCheckin.ts`)
```ts
export interface EditableCheckinSet {
  id: string;
  series: number;
  repeticoes: string; // Ex: "12" ou "10/10"
  peso: number;       // >= 0 (kg)
  completed: boolean;
}

export interface EditableCheckinExercise {
  id: string;
  name: string;
  sets: EditableCheckinSet[];
  lastReferenceSummary?: string | null;
  lastReferenceDate?: string | null;
}

export interface CheckinTotals {
  exercisesCount: number;
  totalSets: number;
  totalReps: number;
  totalVolume: number;
  completedSetsBlocks: number;
  totalSetsBlocks: number;
  summary: string;
}

export interface StudentCheckinDraft {
  schemaVersion: 1;
  updatedAt: number;
  selectedDivisionLabel: string;
  dataTreino: string;
  exercises: EditableCheckinExercise[];
  sessionRpe: number | null;
  observacoes: string;
}
```

### Convenção de Origem (Check-in do Aluno)
- Prefixo canônico em `workouts.observacoes`: `[Check-in do Aluno]`
- Helper puro `isStudentCheckinWorkout(observacoes?: string | null): boolean` verifica `observacoes.includes("[Check-in do Aluno]")` — sem necessidade de adicionar coluna na tabela `workouts`.

---

## 4. Transições de Estado

### Acesso do Aluno (`student_accounts.is_active`)
- `Inexistente` → *(Personal executa `create`)* → `Ativo (is_active = true)`
- `Ativo` → *(Personal executa `set_active(false)`)* → `Desativado (is_active = false, Auth banido)`
- `Desativado` → *(Personal executa `set_active(true)`)* → `Ativo (is_active = true, Auth desbanido)`
- `Ativo | Desativado` → *(Personal executa `reset_password`)* → Mesma situação com nova senha exigida no próximo login.

### Rascunho de Check-in do Aluno
- `Carregado da Ficha Ativa` → *(Ajuste de carga/reps/séries/concluído)* → `Rascunho salvo localmente`
- `Rascunho salvo localmente` → *(Falha de rede no envio)* → `Rascunho preservado`
- `Rascunho salvo localmente` → *(Check-in confirmado no servidor)* → `Limpo + Workspace recarregado`
