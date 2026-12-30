# Contracts: Alinhamento do Cartão Exportado do Parser e Usabilidade

**Feature**: `017-parser-card-alignment-and-usability`

## 1. `src/lib/parserDraft.ts`
- `WEIGHT_STEP_OPTIONS = [1, 2, 2.5, 5] as const`
- `type WeightStepKg = (typeof WEIGHT_STEP_OPTIONS)[number]`
- `loadParserDraft(userId?: string | null): ParserDraft | null`
- `saveParserDraft(userId: string | null | undefined, draft: ParserDraft): void`
- `clearParserDraft(userId?: string | null): void`
- `hasMeaningfulParserDraft(draft: Partial<ParserDraft>): boolean`
- `loadWeightStepKg(userId?: string | null): WeightStepKg`
- `saveWeightStepKg(userId: string | null | undefined, step: WeightStepKg): void`

## 2. `src/lib/scheduleHelpers.ts` (extensão)
- `expandWeeklyRecurrenceDates(startDateIso: string, weekdays: number[], weeksCount: number): string[]`
- `formatRelativeDaysLabel(lastDateIso: string | null | undefined, referenceDate?: Date): string` (`"Hoje"`, `"Ontem"`, `"Há Xd"`, `"Sem treinos"`)

## 3. `src/lib/studentCheckin.ts` (extensão)
- `EditableCheckinExercise.isExtra?: boolean`
- `createExtraCheckinExercise(input: { name: string; series: number; repeticoes: string; peso: number }): EditableCheckinExercise`

## 4. `src/services/apiSchedule.ts` (extensão)
- `createScheduledSessionsBatch(inputs: UpsertScheduledSessionInput[]): Promise<ScheduledSession[]>`

## 5. Componentes Novos / Contratos de Props
- **`LoadPlanOrTemplatePopover`**:
  - Props: `{ alunoId?: string; onSelect: (payload: { tipoTreino: string; workoutText: string; sourceLabel: string }) => void; disabled?: boolean }`
  - Exibe grupo **Ficha Ativa do Aluno** (quando `alunoId` selecionado) e grupo **Modelos da Biblioteca**.
- **`MobileBottomNav`**:
  - Renderiza exclusivamente em `md:hidden` dentro do shell autenticado do personal (`SidebarProvider`).
  - 5 itens: `Início` (`/`), `Alunos` (`/students`), `Sessão` (`/session`), `Agenda` (`/schedule`), `Menu` (`setOpenMobile(true)`).
- **`WorkoutCardPreviewModal`**:
  - Adiciona prop opcional `trainerSignatureLine?: string` e recebe `effectiveCardPreferences` de `WorkoutParser.tsx`.
- **`WorkoutResultPanel`**:
  - Adiciona prop opcional `whatsappApiConfigured?: boolean` (controla exibição do botão **Enviar Cartão**).
