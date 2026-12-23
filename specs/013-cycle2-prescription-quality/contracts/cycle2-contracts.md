# Contracts: Ciclo 2 — Qualidade Técnica de Prescrição e Identidade Profissional

**Feature**: `013-cycle2-prescription-quality`  
**Date**: 2026-12-23

## 1. Contratos de Módulos Puros Novos (`flexi-train-reports/src/lib/`)

### 1.1 `exerciseCatalog.ts`
- `EXERCISE_CATALOG_SETTINGS_KEY = "exercise_catalog_v1"`
- `DEFAULT_EXERCISE_CATALOG`: array estático (~70 exercícios em português cobrindo `Peito`, `Costas`, `Quadríceps`, `Posterior`, `Ombros`, `Braços`, `Panturrilha`, `Core`).
- `EMPTY_EXERCISE_CATALOG_OVERRIDES: ExerciseCatalogOverrides`
- `normalizeCatalogKey(name: string): string` — lowercase, `NFD`, remove acentos, remove pontuação terminal (`.,;:`) e colapsa espaços.
- `parseExerciseCatalogOverrides(raw: string | null | undefined): ExerciseCatalogOverrides` — parse defensivo com fallback para `EMPTY_EXERCISE_CATALOG_OVERRIDES`.
- `mergeExerciseCatalog(overrides?: ExerciseCatalogOverrides): ResolvedExerciseCatalog`
- `validateAliasAddition(catalog: ResolvedExerciseCatalog, targetCanonicalName: string, rawAlias: string): AliasValidationResult`
- `resolveExerciseCanonical(rawName: string, catalog?: ResolvedExerciseCatalog): ResolvedExerciseInfo`
- `suggestExercisesForQuery(query: string, catalog: ResolvedExerciseCatalog, limit?: number): CatalogExercise[]` — busca em `canonicalName` e `aliases` ignorando caixa/acentos (default `limit = 6`).
- `extractLineAtCursor(text: string, cursorIndex: number): { lineText: string; lineStart: number; lineEnd: number; isSeriesLine: boolean }` — identifica a linha editada e evita sugerir exercícios quando a linha é uma série (`^\d+\s*x`).

### 1.2 `workoutTemplates.ts`
- `computeTemplateMetrics(workoutText: string): { totalExercicios: number; totalSeries: number; totalRepeticoes: number; volumeTotal: number }` — delega para `parseWorkoutTextModel`.
- `filterTemplates(templates: WorkoutTemplate[], query: string, category?: string): WorkoutTemplate[]`
- `extractTemplateCategories(templates: WorkoutTemplate[]): string[]`
- `suggestNextPlanDivision(activePlans: StudentActivePlanItem[], studentWorkouts: WorkoutWithDetails[]): NextDivisionSuggestion`

### 1.3 `trainerProfile.ts`
- `TRAINER_PROFILE_SETTINGS_KEY = "trainer_profile_v1"`
- `DEFAULT_TRAINER_PROFILE: TrainerProfileSettings` (`defaultRestSeconds: 60`, strings vazias).
- `trainerProfileSchema` (Zod): valida `displayName` (`<= 80`), `cref` (`<= 40`), `instagram` (`<= 60`), `signatureQuote` (`<= 100`), `defaultRestSeconds` (inteiro `5..3600`).
- `parseTrainerProfile(raw: string | null | undefined): TrainerProfileSettings`
- `formatTrainerSignatureLine(profile?: Partial<TrainerProfileSettings> | null): string` — junta apenas campos preenchidos (`Nome • CREF • @instagram`), nunca retornando rótulos órfãos.

## 2. Contratos de Serviços e Hooks

### 2.1 `src/services/apiAppSettings.ts`
- `getAppSetting(key: string): Promise<string | null>` — consulta `app_settings` por `key` (RLS filtra por `user_id`).
- `upsertAppSetting(key: string, value: string): Promise<void>` — faz `upsert` com `{ onConflict: "user_id,key" }` garantindo `user_id` do usuário autenticado.

### 2.2 `src/services/apiTemplates.ts`
- `getWorkoutTemplates(): Promise<WorkoutTemplate[]>`
- `createWorkoutTemplate(input): Promise<WorkoutTemplate>` (recalcula totais via `computeTemplateMetrics`)
- `updateWorkoutTemplate(id, input): Promise<WorkoutTemplate>`
- `duplicateWorkoutTemplate(template: WorkoutTemplate): Promise<WorkoutTemplate>` (cria cópia com sufixo `" (cópia)"`)
- `deleteWorkoutTemplate(id: string): Promise<void>`
- `getStudentActivePlans(alunoId: string): Promise<StudentActivePlanItem[]>` (join com `workout_templates`, ordenado por `ordem`)
- `saveStudentActivePlans(alunoId: string, items: { templateId: string; rotuloDivisao: string; ordem: number }[]): Promise<void>` (sincroniza a lista ordenada do aluno sem tocar em `workouts`).

### 2.3 Extensões em `src/services/apiWhatsapp.ts`
- `getInstanceStatus(name: string): Promise<WhatsappInstanceStatus>` (`GET /instance/connectionState/{name}`)
- `logoutInstance(name: string): Promise<void>` (`DELETE /instance/logout/{name}`)

### 2.4 Hooks Dedicados (`src/hooks/`)
- `useTrainerProfile.ts`: query `["trainer-profile"]` + mutation `saveProfile` com invalidação e fallback seguro para `DEFAULT_TRAINER_PROFILE`.
- `useExerciseCatalog.ts`: query `["exercise-catalog-overrides"]` + retorno memorizado `catalog: ResolvedExerciseCatalog` + mutation `saveOverrides` com invalidação de cache.

## 3. Extensões Retrocompatíveis em Módulos Existentes

- `studentAnalytics.ts`: `computeStudentAnalytics(workouts, config, catalog?)` — quando `catalog` é fornecido, usa `resolveExerciseCanonical` para agrupar exercícios (1RM, Pareto, Prilepin) e determinar `muscleGroup` (primário).
- `monthlyReportExport.ts`: `computeStudentMonthlyReport(workouts, yearMonth, catalog?)` — unifica variações de nome ao calcular PRs mensais.
- `sessionLiveHelpers.ts`: `findLastExerciseExecutionMap(workouts, excludeDate?, catalog?)` — unifica variações de nome ao buscar a última execução.
- `workoutCardTheme.ts`: `WorkoutCardPreferences` aceita campos opcionais de exibição (`trainerName?`, `trainerCref?`) sem quebrar preferências salvas.

## 4. Contratos de Rotas e Componentes UI

- Nova rota `/templates` (`TemplatesAndCatalogPage.tsx`) com abas **Modelos de Treino** e **Catálogo de Exercícios**, adicionada como 1 item na Sidebar (`Modelos & Catálogo`).
- `location.state` para `/parser` e `/session`:
  - `/parser`: `{ prefillTemplate: { alunoId?: string; tipoTreino?: string; workoutText: string } }` (ou reaproveitar `prefillParser` já existente!).
  - `/session`: `{ prefillTemplate: { alunoId?: string; tipoTreino?: string; workoutText: string } }`.
- `ExerciseAutocompleteBar.tsx`: recebe `{ textareaRef, value, onChange, catalog }` e substitui a linha atual do cursor com o nome canônico clicado.
- `StudentActivePlanCard.tsx` (exibido em `StudentDetails.tsx`): lista divisões da ficha ativa, destaca a badge **"Próxima sugerida"**, permite gerenciar divisões (dialog com adicionar/remover/reordenar) e oferece botões **Parser** e **Sessão ao Vivo** por divisão.
- `LoadDistributionSection.tsx`: adiciona resumo limpo de **Volume por Grupo Muscular** (séries e tonelagem consolidadas usando o catálogo) junto à distribuição semanal já existente.
- `Settings.tsx`: seção **Perfil Profissional & Padrões** (React Hook Form + Zod) + status real/atualizar/reconectar/desconectar na seção opcional de WhatsApp.
