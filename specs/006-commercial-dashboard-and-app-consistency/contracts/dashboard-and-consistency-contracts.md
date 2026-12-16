# Contracts: Dashboard Comercial, Cache e Consistência entre Abas

**Feature**: `006-commercial-dashboard-and-app-consistency`  
**Date**: 2026-12-16

---

## 1. Contrato do Motor Puro (`src/lib/dashboardMetrics.ts`)

```ts
export function computeDashboardOverview(
  students: AlunoRow[],
  workouts: WorkoutWithDetails[],
  referenceDate?: Date,
): DashboardOverview;

export function computeReportsSummary(
  students: AlunoRow[],
  workouts: WorkoutWithDetails[],
  periodDays: number,
  referenceDate?: Date,
): ReportsSummary;

export function computeHistoryStats(
  workouts: WorkoutWithDetails[],
): HistoryStats;
```

### Garantias de Contrato
- `sessionsLast7Days` equivale exatamente à soma dos últimos 7 itens de `dailySessionsSeries` (excluindo datas futuras além de `referenceDate`).
- `portfolio.active + portfolio.paused + portfolio.inactive === portfolio.total` (para status válidos; qualquer valor fora do padrão conta separadamente no total sem inflar `inactive` falsamente com `paused`).
- Nenhuma função retorna `NaN` ou `Infinity` quando `students` ou `workouts` estiverem vazios.

---

## 2. Contrato de Invalidação de Cache (`src/lib/queryInvalidation.ts`)

```ts
export async function invalidateTrainingQueries(
  queryClient: QueryClient,
  alunoId?: string,
): Promise<void>;
```

- Deve invalidar: `["students"]`, `["workouts"]`, `["student-workouts"]`, e se `alunoId` informado: `["student", alunoId]` e `["student-workouts", alunoId]`.

---

## 3. Contrato do Hook `useMetrics` (`src/hooks/useMetrics.ts`)

- Remove completamente o campo fictício `avgWorkoutDuration`.
- Expõe `overview: DashboardOverview`, `totalStudents`, `activeStudents`, `pausedStudents`, `inactiveStudents`, `sessionsLast7Days`, `sessionsDelta7d`, `adherenceRate7d`, `engagedActiveStudents7d`, `attentionStudentCount`, `loading`.
- Mantém `getStudentTotalLifetimeVolume(workouts)`.

---

## 4. Contrato WhatsApp sem Segredos (`src/services/apiWhatsapp.ts`)

```ts
export function isWhatsappConfigured(): boolean;
export async function createInstance(name: string): Promise<unknown>;
export async function connectInstance(name: string): Promise<string>;
export async function sendWorkoutImage(
  instance: string,
  phone: string,
  base64Image: string,
  caption: string,
): Promise<unknown>;
```

- Lê `import.meta.env.VITE_WHATSAPP_API_URL` e `import.meta.env.VITE_WHATSAPP_API_KEY`.
- Nunca contém URLs locais nem chaves hardcoded no código-fonte.
