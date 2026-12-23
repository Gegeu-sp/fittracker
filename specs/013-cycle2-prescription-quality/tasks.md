---

description: "Lista de tarefas ordenada e acionável para a feature 013-cycle2-prescription-quality"
---

# Tasks: Ciclo 2 — Qualidade Técnica de Prescrição e Identidade Profissional

**Input**: Documentos de design em `/specs/013-cycle2-prescription-quality/`  
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/cycle2-contracts.md`, `quickstart.md`

**Tests**: Incluídos conforme Princípio V da Constituição FitTracker v1.0.0 (toda lógica pura de domínio em `src/lib/` deve possuir testes Vitest automatizados).

**Organization**: Tarefas agrupadas por User Story (`US1`–`US3`) para entrega incremental e validação independente. **Estratégia híbrida de persistência**: `public.app_settings` (`trainer_profile_v1`, `exercise_catalog_v1`) + **1 migração SQL idempotente** (`public.workout_templates` e `public.student_active_plans`). **Zero alterações nas 5 tabelas legadas** e **zero novas dependências npm**.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode ser executada em paralelo (arquivos distintos, sem dependência de tarefa pendente)
- **[Story]**: User Story correspondente (`[US1]`, `[US2]`, `[US3]`)
- Todos os caminhos são relativos à raiz do repositório (`flexi-train-reports/...`)

---

## Phase 1: Setup

**Purpose**: Confirmar linha de base verde antes de iniciar o Ciclo 2.

- [X] T001 Confirmar baseline dos testes unitários existentes executando `npm --prefix flexi-train-reports test`

---

## Phase 2: Foundational (Migração SQL + Serviços Base + Rota Unificada)

**Purpose**: Infraestrutura compartilhada (tabelas relacionais com RLS, serviços Supabase e rota `/templates`) necessária antes das User Stories.

**⚠️ CRITICAL**: Nenhuma User Story deve iniciar antes da conclusão desta fase.

- [X] T002 Criar migração SQL idempotente `flexi-train-reports/supabase/migrations/20261223120000_cycle2_templates_and_active_plans.sql` criando `public.workout_templates` (`id`, `user_id` `NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE`, `nome` `NOT NULL CHECK (char_length(trim(nome)) > 0)`, `categoria`, `descricao`, `workout_text` `NOT NULL`, `total_exercicios`, `total_series`, `total_repeticoes`, `volume_total NUMERIC(12,2)`, `created_at`, `updated_at`) e `public.student_active_plans` (`id`, `user_id`, `aluno_id` `ON DELETE CASCADE`, `template_id` `ON DELETE CASCADE`, `rotulo_divisao` `NOT NULL`, `ordem` `NOT NULL DEFAULT 0`, `UNIQUE (aluno_id, template_id)`), índices em `user_id`, `(user_id, updated_at DESC)`, `(aluno_id, ordem ASC)` e `template_id`, e RLS `TO authenticated` usando `(select auth.uid()) = user_id` + `EXISTS` validando propriedade de `alunos` e `workout_templates` em `INSERT`/`UPDATE`; aplicar no Supabase `FitTracker Pro` e atualizar `flexi-train-reports/src/integrations/supabase/types.ts`
- [X] T003 [P] Criar serviço `flexi-train-reports/src/services/apiAppSettings.ts` com `getAppSetting(key: string): Promise<string | null>` e `upsertAppSetting(key: string, value: string): Promise<void>` usando `onConflict: "user_id,key"` e `user_id` da sessão autenticada
- [X] T004 [P] Criar serviço `flexi-train-reports/src/services/apiTemplates.ts` com `getWorkoutTemplates`, `createWorkoutTemplate`, `updateWorkoutTemplate`, `duplicateWorkoutTemplate` (sufixo `" (cópia)"`), `deleteWorkoutTemplate`, `getStudentActivePlans` (join com `workout_templates` ordenado por `ordem`) e `saveStudentActivePlans` (sincronizando a lista ordenada sem tocar em `workouts`)
- [X] T005 [P] Criar página unificada `flexi-train-reports/src/components/TemplatesAndCatalogPage.tsx` com 2 abas (**Modelos de Treino** e **Catálogo de Exercícios**), registrar rota `/templates` em `flexi-train-reports/src/App.tsx` e adicionar 1 único novo item **Modelos & Catálogo** em `flexi-train-reports/src/components/Sidebar.tsx`

**Checkpoint**: Migração aplicada com RLS verificada, tipos gerados/atualizados, serviços e rota `/templates` prontos — User Stories podem avançar de forma independente.

---

## Phase 3: User Story 1 - Biblioteca de Modelos de Treino e Fichas Ativas A/B/C (`F1`) (Priority: P1) 🎯 MVP

**Goal**: Permitir CRUD completo de modelos reutilizáveis de treino, vínculo ordenado como **Ficha Ativa** no perfil do aluno com sugestão automática da **Próxima divisão** na rotação e carregamento em 1 clique no Parser ou na Sessão ao Vivo.

**Independent Test**: Acessar `/templates`, criar 3 modelos (`Treino A`, `Treino B`, `Treino C`), confirmar cálculo automático de séries/reps/volume, pesquisar, duplicar e editar; vincular os 3 como Ficha Ativa de um aluno em `/students/:id`, conferir o badge **Próxima sugerida** e carregar em 1 clique no Parser e na Sessão ao Vivo sem alterar o modelo original.

- [X] T006 [US1] Criar módulo puro `flexi-train-reports/src/lib/workoutTemplates.ts` com `WorkoutTemplate`, `StudentActivePlanItem`, `NextDivisionSuggestion`, `computeTemplateMetrics` (delegando para `parseWorkoutTextModel`), `filterTemplates`, `extractTemplateCategories` e `suggestNextPlanDivision` (compara `tipo_treino` mais recente normalizado contra `rotulo_divisao`, `template.categoria` e `template.nome`, avançando `(i + 1) % length` ou retornando índice `0` sem correspondência)
- [X] T007 [P] [US1] Criar suíte de testes unitários `flexi-train-reports/src/lib/__tests__/workoutTemplates.test.ts` cobrindo cálculo de métricas, filtros/categorias, rotação A→B→C→A, aluno sem histórico e histórico sem correspondência
- [X] T008 [US1] Criar `flexi-train-reports/src/components/templates/WorkoutTemplatesTab.tsx` com busca, filtro por categoria, modal de criação/edição (preview em tempo real de exercícios/séries/reps/volume), duplicar, excluir (aviso claro sobre remoção automática de vínculos em fichas ativas sem afetar treinos históricos) e ações 1-clique **Usar no Parser** / **Sessão ao Vivo**, conectando em `TemplatesAndCatalogPage.tsx`
- [X] T009 [US1] Criar `flexi-train-reports/src/components/templates/StudentActivePlanCard.tsx` listando divisões ordenadas da Ficha Ativa com badge **Próxima sugerida**, dialog para adicionar/remover/reordenar divisões e botões **Parser** / **Sessão ao Vivo**, e integrar em `flexi-train-reports/src/components/StudentDetails.tsx`
- [X] T010 [US1] Atualizar `flexi-train-reports/src/components/WorkoutParser.tsx` e `flexi-train-reports/src/components/WorkoutSession.tsx` para consumir `location.state.prefillTemplate` (`{ alunoId?, tipoTreino?, workoutText }`) preenchendo os campos e limpando `history.replaceState` sem modificar o modelo original ao editar ou salvar

**Checkpoint**: User Story 1 (`F1`) completa e testável de forma independente como MVP.

---

## Phase 4: User Story 2 - Catálogo de Exercícios, Aliases e Mapa Muscular (`F4`) (Priority: P1)

**Goal**: Disponibilizar catálogo pré-populado (~70 exercícios em português), exercícios personalizados, edição de grupos musculares (primário/secundário), apelidos/sinônimos anti-duplicidade e anti-ciclo, autocompletar não bloqueante no Parser/Sessão e consolidação retroativa apenas na leitura (1RM, Pareto, PRs, última sessão e **Volume por Grupo Muscular**).

**Independent Test**: Em `/templates` (aba **Catálogo de Exercícios**), conferir a base inicial, filtrar por grupo muscular, criar exercício personalizado e adicionar alias unificando duas variações existentes no histórico (testando bloqueio de duplicidade/ciclo); digitar parte do nome ou alias no Parser e na Sessão ao Vivo confirmando sugestões clicáveis; validar consolidação sob nome canônico e **Volume por Grupo Muscular** em `/students/:id`.

- [X] T011 [US2] Criar módulo puro `flexi-train-reports/src/lib/exerciseCatalog.ts` com `EXERCISE_CATALOG_SETTINGS_KEY = "exercise_catalog_v1"`, `DEFAULT_EXERCISE_CATALOG` (~70 exercícios em português nos 8 grupos musculares + Core), `EMPTY_EXERCISE_CATALOG_OVERRIDES`, `normalizeCatalogKey`, `parseExerciseCatalogOverrides`, `mergeExerciseCatalog`, `validateAliasAddition` (bloqueia vazio, autorreferência, duplicidade em outro exercício e ciclos A→B→A), `resolveExerciseCanonical` (fallback para `classifyMuscleGroup`), `suggestExercisesForQuery` (default `limit = 6`) e `extractLineAtCursor` (`isSeriesLine` para linhas `^\d+\s*x`)
- [X] T012 [P] [US2] Criar suíte de testes unitários `flexi-train-reports/src/lib/__tests__/exerciseCatalog.test.ts` cobrindo normalização, merge com overrides, validação anti-duplicidade/anti-ciclo, resolução canônica com fallback, sugestões por alias e `extractLineAtCursor`
- [X] T013 [US2] Criar hook `flexi-train-reports/src/hooks/useExerciseCatalog.ts` usando TanStack Query (`["exercise-catalog-overrides"]`) sobre `apiAppSettings.ts`, expondo `catalog: ResolvedExerciseCatalog`, `overrides`, `isLoading` e mutation `saveOverrides` com invalidação
- [X] T014 [US2] Criar `flexi-train-reports/src/components/templates/ExerciseCatalogTab.tsx` com busca, filtro por grupo muscular, criação de exercício personalizado, edição de grupo muscular primário/secundário, gerenciamento de aliases com mensagens de validação inline e exclusão apenas de exercícios personalizados, plugando em `TemplatesAndCatalogPage.tsx`
- [X] T015 [US2] Criar `flexi-train-reports/src/components/parser/ExerciseAutocompleteBar.tsx` (chips clicáveis que substituem apenas a linha do cursor) e integrar de forma não bloqueante em `flexi-train-reports/src/components/parser/WorkoutInputPanel.tsx` e `flexi-train-reports/src/components/session/SessionParserSection.tsx`
- [X] T016 [US2] Injetar parâmetro opcional `catalog?: ResolvedExerciseCatalog` em `flexi-train-reports/src/lib/studentAnalytics.ts` (`computeStudentAnalytics`), `flexi-train-reports/src/lib/monthlyReportExport.ts` (`computeStudentMonthlyReport`) e `flexi-train-reports/src/lib/sessionLiveHelpers.ts` (`findLastExerciseExecutionMap`), garantindo consolidação retroativa apenas na leitura + testes em `flexi-train-reports/src/lib/__tests__/studentAnalytics.test.ts`, `monthlyReportExport.test.ts` e `sessionLiveHelpers.test.ts`
- [X] T017 [US2] Repassar `catalog` de `useExerciseCatalog` em `flexi-train-reports/src/components/StudentDetails.tsx`, `flexi-train-reports/src/components/StudentMonthlyReport.tsx` e `flexi-train-reports/src/components/session/SessionParserSection.tsx`, e adicionar o card **Volume por Grupo Muscular** (séries e tonelagem consolidadas) em `flexi-train-reports/src/components/student-analytics/LoadDistributionSection.tsx`

**Checkpoint**: User Stories 1 e 2 (`F1` e `F4`) completas e funcionando de forma integrada sem alterar treinos antigos.

---

## Phase 5: User Story 3 - Perfil Profissional e Preferências em Configurações (`M5`) (Priority: P2)

**Goal**: Permitir configurar Nome Profissional, CREF, Instagram, assinatura padrão e descanso padrão (`5–3.600s`) em Configurações com validação React Hook Form + Zod, refletindo nos cartões PNG, PDFs/impressões e novas sessões ao vivo, além de exibir status real/reconexão/desconexão na integração opcional de WhatsApp.

**Independent Test**: Em `/settings`, preencher Perfil Profissional e descanso padrão `90s`, salvar, recarregar confirmando persistência, abrir nova Sessão ao Vivo sem rascunho verificando `01:30`, conferir cartão PNG/PDF do Relatório Mensal exibindo apenas campos preenchidos e verificar status da integração opcional de WhatsApp.

- [X] T018 [US3] Criar módulo puro `flexi-train-reports/src/lib/trainerProfile.ts` com `TRAINER_PROFILE_SETTINGS_KEY = "trainer_profile_v1"`, `DEFAULT_TRAINER_PROFILE` (`defaultRestSeconds: 60`), `trainerProfileSchema` Zod (`displayName <= 80`, `cref <= 40`, `instagram <= 60`, `signatureQuote <= 100`, `defaultRestSeconds` inteiro `5..3600`), `parseTrainerProfile` e `formatTrainerSignatureLine` (omite campos vazios), mais suíte `flexi-train-reports/src/lib/__tests__/trainerProfile.test.ts`
- [X] T019 [P] [US3] Criar hook `flexi-train-reports/src/hooks/useTrainerProfile.ts` usando TanStack Query (`["trainer-profile"]`) sobre `apiAppSettings.ts`, com fallback seguro para `DEFAULT_TRAINER_PROFILE` e mutation `saveProfile`
- [X] T020 [P] [US3] Estender `flexi-train-reports/src/services/apiWhatsapp.ts` com `WhatsappConnectionState`, `WhatsappInstanceStatus`, `getInstanceStatus(name)` (`GET /instance/connectionState/{name}`) e `logoutInstance(name)` (`DELETE /instance/logout/{name}`) com tratamento gracioso de falhas/offline
- [X] T021 [US3] Atualizar `flexi-train-reports/src/components/Settings.tsx` adicionando o card **Perfil Profissional & Padrões** (validado com React Hook Form + Zod) e aprimorando a seção opcional de WhatsApp com status real, botão **Verificar Status**, **Gerar QR Code** e **Desconectar**
- [X] T022 [US3] Aplicar dados do Perfil Profissional (omitindo campos vazios) em `flexi-train-reports/src/lib/workoutCardTheme.ts`, `flexi-train-reports/src/components/parser/WorkoutCardPreview.tsx`, `flexi-train-reports/src/components/WorkoutParser.tsx`, `flexi-train-reports/src/components/StudentMonthlyReport.tsx` e `flexi-train-reports/src/components/WorkoutReports.tsx`
- [X] T023 [US3] Aplicar `defaultRestSeconds` de `useTrainerProfile` em `flexi-train-reports/src/components/WorkoutSession.tsx` somente ao inicializar uma nova sessão sem rascunho ativo (não interromper sessão em andamento)

**Checkpoint**: Todas as 3 User Stories (`F1`, `F4`, `M5`) funcionando de forma independente e integrada.

---

## Phase 6: Polish & Verification

**Purpose**: Verificação completa dos portões de qualidade, RLS no Supabase e critérios de `quickstart.md`.

- [X] T024 Executar `npm --prefix flexi-train-reports test`, `npm --prefix flexi-train-reports run lint`, `npx --prefix flexi-train-reports tsc --noEmit -p flexi-train-reports/tsconfig.app.json` e `npm --prefix flexi-train-reports run build` corrigindo qualquer erro encontrado
- [X] T025 Conferir todos os cenários de validação de `specs/013-cycle2-prescription-quality/quickstart.md` (incluindo confirmação de RLS nas novas tabelas, zero alteração nas 5 tabelas legadas e zero perda de dados históricos) e marcar todas as tarefas concluídas neste arquivo

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: Sem dependências (`T001`).
- **Phase 2 (Foundational)**: Depende de `T001` (`T002` bloqueia `T004` em runtime/tipos; `T003` e `T005` são paralelizáveis).
- **Phase 3 (US1 — F1)**: Depende da Phase 2 (`T002`, `T004`, `T005`).
- **Phase 4 (US2 — F4)**: Depende da Phase 2 (`T003`, `T005`).
- **Phase 5 (US3 — M5)**: Depende da Phase 2 (`T003`).
- **Phase 6 (Polish)**: Depende de todas as fases anteriores (`T024`–`T025`).

### Parallel Opportunities

- **Foundational**: `T003`, `T004` e `T005` tocam arquivos distintos e podem rodar em paralelo após `T002` atualizar `types.ts`.
- **US1**: `T006` e `T007` em paralelo antes de `T008`–`T010`.
- **US2**: `T011` e `T012` em paralelo antes de `T013`–`T017`.
- **US3**: `T018`, `T019` e `T020` em paralelo antes de `T021`–`T023`.

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Concluir Phase 1 (`T001`) + Phase 2 (`T002`–`T005`).
2. Concluir Phase 3 (`T006`–`T010` — Modelos reutilizáveis + Ficha Ativa A/B/C com rotação e carregamento 1-clique).
3. Validar `US1` de forma independente antes de seguir.

### Incremental Delivery

1. Setup + Foundational → migração idempotente aplicada com RLS + serviços base + rota `/templates`.
2. `US1` (`F1`) → Biblioteca de Modelos e Ficha Ativa no aluno.
3. `US2` (`F4`) → Catálogo de Exercícios, aliases anti-ciclo, autocompletar e Volume por Grupo Muscular.
4. `US3` (`M5`) → Perfil Profissional (CREF/assinatura/descanso padrão) e status real WhatsApp.
5. Phase 6 → Portões automatizados (`test`, `lint`, `tsc`, `build`), validação `quickstart.md` e deploy.
