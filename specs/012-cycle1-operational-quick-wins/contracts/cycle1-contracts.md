# Contracts: Ciclo 1 — Ganhos Rápidos Operacionais sem Alterar o Banco

**Feature**: `012-cycle1-operational-quick-wins`  
**Date**: 2026-12-22

## 1. Contratos de Módulos Puros Novos (`flexi-train-reports/src/lib/`)

### 1.1 `historyFiltering.ts`
- `normalizeSearchText(value: string): string` — lowercase, `NFD`, remove diacríticos e colapsa espaços.
- `DEFAULT_HISTORY_FILTERS: HistoryFilterState`
- `extractWorkoutTypes(workouts: WorkoutWithDetails[]): string[]` — lista única ordenada alfabeticamente (`pt-BR`) dos `tipo_treino` não vazios.
- `isHistoryDateRangeInvalid(filters: Pick<HistoryFilterState, "periodPreset" | "customStartDate" | "customEndDate">): boolean`
- `filterWorkouts(workouts: WorkoutWithDetails[], filters: HistoryFilterState, referenceDate?: Date): WorkoutWithDetails[]`
- `hasActiveHistoryFilters(filters: HistoryFilterState): boolean`
- `toNormalizedSessionFromWorkout(workout: WorkoutWithDetails): NormalizedSession` — converte `WorkoutWithDetails` para `NormalizedSession` reutilizando `parseSessionTelemetry` e `parseEffectiveReps` sem alterar fórmulas existentes.

### 1.2 `sessionLiveHelpers.ts`
- `PSE_SCALE: readonly PseScaleEntry[]` — escala CR-10 (`1` a `10`) com rótulo e descrição em `pt-BR`.
- `DEFAULT_WEIGHT_STEP_KG = 2`
- `getPseEntry(value: number | null | undefined): PseScaleEntry | null`
- `formatPseSummary(value: number | null | undefined): string | null` — retorna `"PSE: X/10 (Rótulo)"` ou `null`.
- `normalizeExerciseKey(name: string): string`
- `findLastExerciseExecutionMap(workouts: WorkoutWithDetails[], excludeWorkoutDate?: string): Map<string, LastExerciseReference>`
- `adjustWorkoutSetInText(workoutText: string, delta: SetQuickAdjustDelta): string` — ajusta peso (`>= 0`) ou repetições (`>= 1`, preservando `a/b`) e re-serializa mantendo todos os demais exercícios e séries intactos.

### 1.3 `monthlyReportExport.ts`
- `listAvailableMonths(workouts: WorkoutWithDetails[], referenceDate?: Date): MonthlyReportMonthOption[]`
- `computeStudentMonthlyReport(workouts: WorkoutWithDetails[], yearMonth: string): StudentMonthlyReportData`
- `formatMonthlyReportShareText(studentName: string, report: StudentMonthlyReportData): string` — texto pronto para cópia e WhatsApp com formatação numérica `pt-BR`.
- `escapeCsvCell(value: string | number | null | undefined): string`
- `buildReportsCsv(workouts: WorkoutWithDetails[]): string` — CSV com `\uFEFF`, separador `;`, cabeçalhos em português (`Data;Aluno;Tipo de Treino;Exercícios;Séries;Repetições;Volume (kg);Duração (min);FC Média (bpm);PSE;Observações`).

### 1.4 `whatsappShare.ts`
- `resolveStudentPhone(student?: { whatsapp?: string | null; telefone?: string | null } | null): ResolvedStudentPhone`
- `buildWhatsAppShareUrl(message: string, student?: { whatsapp?: string | null; telefone?: string | null } | null): string`
- `formatSessionShareText(studentName: string, session: NormalizedSession): string`

## 2. Extensões Retrocompatíveis em Módulos Existentes

- `src/lib/sessionTimers.ts`:
  - `BuildSessionNotesParams` ganha `sessionRpe?: number | null`.
  - `buildSessionNotes` inclui `PSE: X/10 (Rótulo)` sempre que `sessionRpe` for inteiro `1..10`, mesmo se `includeAutoSummary === false`.
- `src/lib/sessionDraft.ts`:
  - `SessionDraft` ganha `sessionRpe?: number | null`.
  - `loadSessionDraft` sanitiza `sessionRpe` (`1..10` ou `null`).
  - `hasMeaningfulSessionDraft` considera `sessionRpe` válido.
- `src/lib/studentAnalytics.ts`:
  - `SessionTelemetry` ganha `rpe: number | null`, `rpeLabel: string | null`, `hasRpe: boolean`.
  - `parseSessionTelemetry` extrai `PSE: X/10 (...)` de `observacoes`.
- `src/lib/dashboardMetrics.ts`:
  - `computeReportsSummary(students, workouts, periodDays, referenceDate?, alunoId?)` — novo parâmetro opcional `alunoId` (quando definido e `!== "all"`, filtra as sessões apenas desse aluno).

## 3. Contratos de Navegação e Componentes UI

- **`/workouts` (`WorkoutHistory.tsx`) → `/session` (`WorkoutSession.tsx`)**:
  - `navigate("/session", { state: { loadWorkout: workout } })`
  - `WorkoutSession.tsx` consome `loadWorkout` (prioridade sobre `preselectedAlunoId` e rascunho vazio), serializa os exercícios via `serializeWorkoutToText`, define `dataTreino = formatLocalIsoDate(new Date())`, `tipoTreino`, `selectedAlunoId`, limpa o `history.replaceState` e persiste no rascunho.
- **`SessionDetailDrawer.tsx`**:
  - Novas props opcionais: `student?: { nome?: string; whatsapp?: string | null; telefone?: string | null } | null`, `onLoadInLiveSession?: (workout: WorkoutWithDetails) => void`.
  - Exibe badge/indicador de **PSE** quando `session.telemetry.hasRpe`.
  - Exibe botão **"Abrir no WhatsApp"** (com indicação do número priorizado ou aviso de seleção manual) e botão opcional **"Sessão ao Vivo"**.
- **`SessionParserSection.tsx`**:
  - `SessionParserFormState` ganha `sessionRpe: number | null`.
  - Exibe badge/linha de referência anterior (`LastExerciseReference`) para cada exercício do roteiro reconhecido.
  - Exibe botões rápidos `−2 kg` / `+2 kg` e `−1` / `+1 rep` por série (com label acessível).
  - Exibe seletor opcional de **PSE (1–10)** com rótulo descritivo e botão "Limpar".
- **`StudentMonthlyReport.tsx`**:
  - Seletor de mês/ano (`listAvailableMonths`).
  - Cartões de resumo, distribuição por tipo, lista de PRs (`Novo Recorde` vs `Primeiro Registro`), botões **"Copiar"**, **"Abrir no WhatsApp"** e **"Imprimir / PDF"**.
- **`WorkoutReports.tsx`**:
  - Filtro opcional por aluno (`all` ou `alunoId`) combinado ao seletor de período.
  - Botões **"Exportar CSV"** (download direto `.csv`) e **"Imprimir / PDF"** (`window.print()` com CSS `@media print`).
- **`WorkoutParser.tsx` / `WorkoutResultPanel.tsx`**:
  - Adiciona botão **"Abrir no WhatsApp"** (sempre habilitado quando há treino parseado) exibindo o número priorizado do aluno quando selecionado, mantendo intacto o botão existente de envio de imagem via Evolution API.
