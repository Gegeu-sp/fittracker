# Contracts: Ciclo 3 — Gestão Completa do Personal

**Feature**: `014-cycle3-personal-management`  
**Date**: 2026-12-28

## 1. Módulos Puros Novos (`flexi-train-reports/src/lib/`)

### 1.1 `assessments.ts` (`F2`)
- `ASSESSMENT_METRIC_OPTIONS`: lista de métricas selecionáveis (peso, % gordura, cintura, abdômen, quadril, tórax, braços, coxas, panturrilhas).
- `computeBmi(pesoKg: number, alturaCm?: number | null): number | null`
- `getBmiClassification(bmi: number | null): string | null`
- `computeAssessmentDiff(previous: StudentAssessment, current: StudentAssessment): AssessmentComparisonItem[]` — retorna diferenças absolutas com sinal (`delta`, `formatted`).
- `buildAssessmentChartSeries(assessments: StudentAssessment[], metricKey: AssessmentMetricKey): { date: string; label: string; value: number }[]`

### 1.2 `scheduleHelpers.ts` (`F3`)
- `SCHEDULE_STATUS_META`: rótulo/cor para `agendada`, `presente`, `falta`, `remarcada`.
- `parseTimeToMinutes(timeHHMM: string): number | null`
- `detectScheduleConflicts(sessions: ScheduledSession[]): Set<string>` — retorna IDs com sobreposição de horário no mesmo dia.
- `computeAttendanceStats(sessions: ScheduledSession[]): AttendanceStats` (`total`, `presentes`, `faltas`, `remarcadas`, `agendadas`, `attendanceRatePct`).
- `getTodaySessions(sessions: ScheduledSession[], referenceDate?: Date): ScheduledSession[]` — ordenado por `hora_inicio`.
- `getWeekDates(referenceDate: Date): string[]` — segunda a domingo em ISO local `YYYY-MM-DD`.

### 1.3 `financeHelpers.ts` (`F5`)
- `PERIODICIDADE_LABELS`, `FORMA_PAGAMENTO_LABELS`
- `formatCurrencyBrl(centavos: number): string` (`R$ 1.250,00`)
- `parseBrlToCentavos(raw: string): number | null`
- `computeDueDateForMonth(yearMonth: string, dueDay: number): string` — ajusta `29–31` ao último dia válido de meses curtos.
- `getPaymentDisplayStatus(payment: Pick<StudentPayment, "status" | "data_vencimento">, referenceDate?: Date): PaymentDisplayStatus` (`"pago" | "pendente" | "vencendo" | "atrasado" | "cancelado"`).
- `computeMonthlyFinanceSummary(payments: StudentPayment[], referenceDate?: Date): MonthlyFinanceSummary` (`recebidoCentavos`, `aReceberCentavos`, `emAtrasoCentavos`, `alunosEmDia`, `alunosEmAtraso`).
- `formatPaymentReminderText(studentName: string, payment: StudentPayment, trainerSignature?: string): string`

### 1.4 `studentPortal.ts` (`F6`)
- `generatePortalToken(): string` — 32 caracteres aleatórios seguros via `crypto.getRandomValues` (hex/base64url).
- `buildPortalShareUrl(token: string, origin?: string): string` — `${origin}/portal/${token}`.
- `formatPortalShareText(studentName: string, url: string, trainerSignature?: string): string`

## 2. Serviços Novos (`flexi-train-reports/src/services/`)
- `apiAssessments.ts`: `getAssessmentsByAluno`, `createAssessment`, `updateAssessment`, `deleteAssessment`, `uploadAssessmentPhoto` (bucket `assessment-photos`, `{userId}/{alunoId}/{assessmentId}/{side}.{ext}`), `getSignedAssessmentPhotoUrl` (`3600s`).
- `apiSchedule.ts`: `getScheduledSessions(startDate, endDate)`, `getTodayScheduledSessions(todayIso)`, `createScheduledSession`, `updateScheduledSession`, `updateSessionStatus`, `deleteScheduledSession`.
- `apiFinance.ts`: `getStudentPlan`, `upsertStudentPlan`, `getAllActivePlans`, `getPaymentsByMonth(competencia)`, `createPayment`, `generateMonthlyCharges(competencia)` (idempotente), `markPaymentPaid(id, dataPagamento, formaPagamento?)`, `deletePayment`.
- `apiPortal.ts`: `getStudentShareLink(alunoId)`, `upsertStudentShareLink(alunoId, { isActive, showAssessmentSummary })`, `regenerateStudentShareLink(alunoId)`, `fetchPublicStudentPortal(token)` (via `supabase.rpc("get_public_student_portal", { p_token: token })`).

## 3. Rotas e Componentes UI
- `/schedule` → `SchedulePage.tsx` (Sidebar: **Agenda**)
- `/finance` → `FinancePage.tsx` (Sidebar: **Financeiro**)
- `/portal/:token` → `PublicStudentPortalPage.tsx` (pública, renderizada antes do gatekeeper em `App.tsx`)
- `Dashboard.tsx`: novo card **"Quem treina hoje"** com botão **Iniciar Sessão ao Vivo** (`navigate("/session", { state: { preselectedAlunoId, prefillFocus } })`).
- `StudentDetails.tsx`: nova aba **Avaliação Física** (`StudentAssessmentsTab.tsx`) + cards compactos **Plano Comercial** (`StudentPlanCard.tsx`) e **Portal do Aluno** (`StudentPortalCard.tsx`).
