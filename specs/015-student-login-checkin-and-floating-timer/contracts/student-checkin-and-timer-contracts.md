# Contracts: Acesso do Aluno, Check-in Atômico e Cronômetro Flutuante

**Feature**: `015-student-login-checkin-and-floating-timer`

---

## 1. Edge Function: `manage-student-auth`

- **Path**: `POST /functions/v1/manage-student-auth`
- **File**: `flexi-train-reports/supabase/functions/manage-student-auth/index.ts`
- **Gateway JWT**: `verify_jwt: false` (padrão das demais funções do projeto; validação criptográfica obrigatória via `supabaseUserClient.auth.getUser()` no corpo da função).
- **Headers obrigatórios**: `Authorization: Bearer <trainer_jwt>`, `Content-Type: application/json`.
- **CORS**: `Access-Control-Allow-Origin: *`, `Access-Control-Allow-Headers: authorization, x-client-info, apikey, content-type`, suporte a `OPTIONS` (`204`).

### Ação 1 — Criar acesso (Opção A)
**Request**:
```json
{
  "action": "create",
  "alunoId": "uuid",
  "email": "aluno@exemplo.com",
  "password": "string (min 6 chars)"
}
```
**Response `200`**:
```json
{
  "account": {
    "id": "uuid",
    "aluno_id": "uuid",
    "trainer_user_id": "uuid",
    "auth_user_id": "uuid",
    "email": "aluno@exemplo.com",
    "is_active": true,
    "created_at": "iso",
    "updated_at": "iso"
  }
}
```

### Ação 2 — Redefinir senha
**Request**:
```json
{
  "action": "reset_password",
  "alunoId": "uuid",
  "password": "string (min 6 chars)"
}
```
**Response `200`**: `{ "success": true, "updated_at": "iso" }`

### Ação 3 — Ativar / Desativar acesso
**Request**:
```json
{
  "action": "set_active",
  "alunoId": "uuid",
  "isActive": false
}
```
**Response `200`**: `{ "account": { ... } }`

### Códigos de Erro Padronizados
| HTTP | `code` | Significado |
|---|---|---|
| `401` | `UNAUTHORIZED` | Token ausente ou inválido |
| `403` | `FORBIDDEN` | Chamador é aluno ou não é dono do `alunoId` |
| `400` | `INVALID_INPUT` | E-mail inválido, senha `< 6` chars ou ação desconhecida |
| `409` | `EMAIL_ALREADY_EXISTS` | E-mail já vinculado a outra conta no Auth |
| `409` | `ACCOUNT_ALREADY_EXISTS` | Aluno já possui acesso criado |
| `404` | `NOT_FOUND` | Aluno ou acesso não encontrado |
| `500` | `INTERNAL_ERROR` | Falha inesperada (com rollback automático se `create` falhar após criar no Auth) |

---

## 2. Contratos RPC (PostgreSQL → TypeScript)

### `get_my_account_role()`
```ts
// supabase.rpc("get_my_account_role")
export interface AccountRoleInfo {
  role: "trainer" | "student";
  isActive: boolean;
  alunoId: string | null;
  trainerUserId: string | null;
}
```

### `get_student_today_workspace(p_today_date: string)`
```ts
// supabase.rpc("get_student_today_workspace", { p_today_date: "2026-12-28" })
export interface StudentTodayWorkspace {
  student: {
    nome: string;
    objetivo: string | null;
  };
  trainer: {
    displayName: string;
    cref: string;
    instagram: string;
    signatureQuote: string;
    defaultRestSeconds: number;
  };
  todaySchedule: {
    id: string;
    horaInicio: string;
    duracaoMin: number;
    focoDivisao: string | null;
    status: string;
  } | null;
  activePlan: Array<{
    rotuloDivisao: string;
    templateNome: string;
    workoutText: string;
    totalExercicios: number;
    totalSeries: number;
    volumeTotal: number;
  }>;
  recentWorkouts: Array<{
    id: string;
    dataTreino: string;
    tipoTreino: string | null;
    totalExercicios: number;
    totalSeries: number;
    totalRepeticoes: number;
    volumeTotal: number;
    isStudentCheckin: boolean;
    exercises: Array<{
      nome: string;
      totalSeries: number;
      volumeTotal: number;
      sets: Array<{
        series: number;
        repeticoes: string;
        peso: number;
        volume: number;
      }>;
    }>;
  }>;
  stats: {
    totalSessions: number;
    sessionsLast30d: number;
    hasCheckinToday: boolean;
  };
}
```

### `submit_student_workout_checkin(...)`
```ts
// supabase.rpc("submit_student_workout_checkin", { ... })
export interface SubmitCheckinArgs {
  p_data_treino: string; // "YYYY-MM-DD"
  p_tipo_treino: string | null;
  p_observacoes: string | null;
  p_pse: number | null; // 1..10
  p_exercises: Array<{
    nome: string;
    sets: Array<{
      series: number;
      repeticoes: string; // "12" ou "10/10"
      peso: number;
    }>;
  }>;
}

export interface SubmitCheckinResult {
  workoutId: string;
  dataTreino: string;
  totalExercicios: number;
  totalSeries: number;
  totalRepeticoes: number;
  volumeTotal: number;
}
```

---

## 3. Contratos de Módulos Puros (`src/lib/studentCheckin.ts`)

- `STUDENT_CHECKIN_TAG = "[Check-in do Aluno]"`
- `isStudentCheckinWorkout(observacoes?: string | null): boolean`
- `resolveSuggestedDivision(activePlan, recentWorkouts, todaySchedule?): { index: number; item: PlanItem | null; reason: "schedule" | "rotation" | "first" | "empty" }`
- `buildEditableWorkoutFromPlan(workoutText: string, recentWorkouts: RecentWorkout[]): EditableCheckinExercise[]`
  - Usa `parseWorkoutTextModel(workoutText)` (fonte única de verdade).
  - Preenche `lastReferenceSummary` / `lastReferenceDate` e sugere última carga real quando encontrada por nome normalizado.
- `computeCheckinTotals(exercises: EditableCheckinExercise[]): CheckinTotals`
  - Reutiliza `parseEffectiveReps` para garantir **0% divergência** com o Parser.
- `serializeCheckinForSubmit(exercises: EditableCheckinExercise[]): SubmitCheckinArgs["p_exercises"]`
  - Descarta exercícios sem séries válidas.
- `loadStudentCheckinDraft(authUserId: string): StudentCheckinDraft | null`
- `saveStudentCheckinDraft(authUserId: string, draft: StudentCheckinDraft): void`
- `clearStudentCheckinDraft(authUserId: string): void`
- `formatStudentCredentialsWhatsApp(studentName: string, email: string, password: string, appUrl: string, trainerSignature?: string): string`

---

## 4. Contrato `SessionTimerContext` (`src/components/session/SessionTimerContext.tsx`)

Split intencional para evitar re-renders no `Textarea` do Parser:
- `SessionTimerStateContext` (atualiza a cada `250ms` enquanto rodando):
  - `session`, `rest`, `getTimerSnapshot`
- `SessionTimerActionsContext` (referências estáveis via `useCallback` + refs):
  - `triggerAutoRest(): void` — inicia o descanso com o tempo configurado atual
  - `resetAllTimers(): void` — zera cronômetro e descanso (chamado após salvar sessão)
- Consumidores:
  - `SessionTimerCard` → `useSessionTimerState()` (renderiza dentro de wrapper observado por `IntersectionObserver`)
  - `SessionFloatingTimerBar` → `useSessionTimerState()` (renderizada apenas quando `isMainTimerVisible === false`)
  - `SessionParserSection` → `useSessionTimerActions()` (zero dependência de `elapsedSeconds` / `remainingSeconds`)
