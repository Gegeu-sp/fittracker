---

description: "Lista de tarefas ordenada e acionável para a feature 014-cycle3-personal-management"
---

# Tasks: Ciclo 3 — Gestão Completa do Personal

**Input**: Documentos de design em `/specs/014-cycle3-personal-management/`  
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/cycle3-contracts.md`, `quickstart.md`

**Tests**: Incluídos conforme Princípio V da Constituição FitTracker v1.0.0 (toda lógica pura em `src/lib/` acompanhada de testes Vitest).

**Organization**: Agrupadas por User Story (`US1`–`US4`) para entrega incremental e validação independente. **1 migração SQL idempotente**, **bucket privado `assessment-photos`**, **RPC `SECURITY DEFINER`** para o portal público (**zero policies `anon` em tabelas privadas**), **zero alterações nas 7 tabelas existentes** e **zero novas dependências npm**.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode ser executada em paralelo (arquivos distintos, sem dependência pendente)
- **[Story]**: User Story correspondente (`[US1]`, `[US2]`, `[US3]`, `[US4]`)
- Todos os caminhos são relativos à raiz do repositório (`flexi-train-reports/...`)

---

## Phase 1: Setup

**Purpose**: Confirmar baseline de testes antes do Ciclo 3.

- [X] T001 Confirmar baseline dos testes unitários existentes executando `npm --prefix flexi-train-reports test`

---

## Phase 2: Foundational (Migração SQL + Bucket Privado + RPC `SECURITY DEFINER` + Rotas)

**Purpose**: Infraestrutura compartilhada obrigatória antes de iniciar as User Stories.

**⚠️ CRITICAL**: Nenhuma User Story deve iniciar antes da conclusão desta fase.

- [X] T002 Criar migração SQL idempotente `flexi-train-reports/supabase/migrations/20261228120000_cycle3_personal_management.sql` criando as 5 tabelas (`student_assessments`, `scheduled_sessions`, `student_plans`, `student_payments` com `valor_centavos INTEGER CHECK (valor_centavos >= 0)` e índice único parcial `ON (aluno_id, competencia) WHERE plan_id IS NOT NULL AND status <> 'cancelado'`, `student_share_links`), todas com `ON DELETE CASCADE` em `alunos(id)`, índices explícitos e RLS `TO authenticated` usando `(select auth.uid()) = user_id` + verificação de propriedade dos pais; bucket privado `assessment-photos` (`public = false` + policies `storage.objects` por `(storage.foldername(name))[1] = (select auth.uid())::text`); e RPC `public.get_public_student_portal(p_token TEXT)` `SECURITY DEFINER SET search_path = public, pg_temp` whitelisted (zero dados financeiros/contatos/fotos); aplicar no Supabase `FitTracker Pro`, validar advisors e atualizar `flexi-train-reports/src/integrations/supabase/types.ts`
- [X] T003 [P] Registrar rota pública `/portal/:token` **antes** do gatekeeper de autenticação (`if (!session)`) e rotas autenticadas `/schedule` e `/finance` em `flexi-train-reports/src/App.tsx`
- [X] T004 [P] Adicionar os 2 novos itens **Agenda** (`/schedule`) e **Financeiro** (`/finance`) em `flexi-train-reports/src/components/Sidebar.tsx`

**Checkpoint**: Banco, bucket privado, RPC segura, tipos, rotas e Sidebar prontos.

---

## Phase 3: User Story 1 - Avaliação Física, Medidas e Evolução Corporal (`F2`) (Priority: P1) 🎯 MVP

**Goal**: Registrar, editar e excluir avaliações físicas com IMC automático, gráfico temporal selecionável por métrica, comparativo lado a lado com diferenças com sinal e fotos privadas (frente/lado/costas).

**Independent Test**: Em `/students/:id`, cadastrar 2 avaliações (uma só com peso; outra com altura, medidas e fotos opcionais), confirmar IMC omitido quando sem altura, visualizar gráfico e comparativo antes/depois com diferenças com sinal e fotos via signed URL.

- [X] T005 [US1] Criar módulo puro `flexi-train-reports/src/lib/assessments.ts` (`ASSESSMENT_METRIC_OPTIONS`, `computeBmi` retornando `null` sem altura válida, `getBmiClassification`, `computeAssessmentDiff`, `buildAssessmentChartSeries`) e suíte de testes `flexi-train-reports/src/lib/__tests__/assessments.test.ts`
- [X] T006 [P] [US1] Criar serviço `flexi-train-reports/src/services/apiAssessments.ts` (`getAssessmentsByAluno`, `createAssessment`, `updateAssessment`, `deleteAssessment`, `uploadAssessmentPhoto` no bucket privado `assessment-photos` `{userId}/{alunoId}/{assessmentId}/{side}.{ext}`, `getSignedAssessmentPhotoUrl` `3600s`)
- [X] T007 [US1] Criar `flexi-train-reports/src/components/assessments/StudentAssessmentsTab.tsx` (CRUD com `peso_kg > 0..400`, `altura_cm 50..260` opcional, `percentual_gordura 1..70` opcional e circunferências opcionais, upload opcional não bloqueante de fotos frente/lado/costas, preview via signed URL, gráfico de evolução selecionável e comparativo lado a lado entre duas avaliações com diferenças e fotos)
- [X] T008 [US1] Integrar nova aba **Avaliação Física** em `flexi-train-reports/src/components/StudentDetails.tsx`

**Checkpoint**: User Story 1 (`F2`) concluída e testável de forma independente como MVP.

---

## Phase 4: User Story 2 - Agenda de Aulas e Controle de Presença/Faltas (`F3`) (Priority: P1)

**Goal**: Visão diária e semanal de aulas com aviso de conflito sem bloqueio, marcação rápida de presença/falta/remarcação, taxa de presença e bloco **Quem treina hoje** (Agenda e Dashboard) com 1-clique **Iniciar Sessão ao Vivo**.

**Independent Test**: Em `/schedule`, agendar aulas com sobreposição (confirmar aviso sem bloqueio), marcar **Presente** e **Falta** (conferir taxa %), remarcar aula e acionar **Iniciar Sessão ao Vivo** a partir de **Quem treina hoje** tanto na Agenda quanto no Dashboard.

- [X] T009 [US2] Criar módulo puro `flexi-train-reports/src/lib/scheduleHelpers.ts` (`SCHEDULE_STATUS_META`, `parseTimeToMinutes`, `detectScheduleConflicts`, `computeAttendanceStats`, `getTodaySessions`, `getWeekDates`) e suíte de testes `flexi-train-reports/src/lib/__tests__/scheduleHelpers.test.ts`
- [X] T010 [P] [US2] Criar serviço `flexi-train-reports/src/services/apiSchedule.ts` (`getScheduledSessions`, `getTodayScheduledSessions`, `createScheduledSession`, `updateScheduledSession`, `updateSessionStatus`, `deleteScheduledSession`)
- [X] T011 [US2] Criar `flexi-train-reports/src/components/SchedulePage.tsx` (visões diária e semanal, CRUD de aulas com `duracao_min 15..240`, alerta visual de conflito sem bloqueio, botões rápidos Presente/Falta/Remarcar, resumo de taxa de presença e card **Quem treina hoje**)
- [X] T012 [US2] Criar `flexi-train-reports/src/components/schedule/TodayScheduleCard.tsx` e montar no `flexi-train-reports/src/components/Dashboard.tsx` com atalho 1-clique **Iniciar Sessão ao Vivo** (`navigate("/session", { state: { preselectedAlunoId, prefillFocus } })`)
- [X] T013 [US2] Atualizar `flexi-train-reports/src/components/WorkoutSession.tsx` para preencher `tipoTreino` quando receber `prefillFocus` junto com `preselectedAlunoId` via `location.state`

**Checkpoint**: User Stories 1 e 2 (`F2` e `F3`) completas e testáveis independentemente.

---

## Phase 5: User Story 3 - Gestão Financeira: Planos, Mensalidades e Pagamentos (`F5`) (Priority: P2)

**Goal**: Plano comercial por aluno, geração em lote mensal anti-duplicidade ajustando dias `29–31`, status automático (`pago`, `pendente`, `vencendo <= 5d`, `atrasado`), KPIs em `R$`, baixa em 1 clique e **Lembrete WhatsApp**.

**Independent Test**: Configurar plano em `/students/:id` (testar dia `31` em fevereiro), abrir `/finance`, clicar em **Gerar cobranças do mês** 2× confirmando zero duplicidade, dar baixa em 1 clique e validar KPIs `R$` e mensagem de lembrete WhatsApp.

- [X] T014 [US3] Criar módulo puro `flexi-train-reports/src/lib/financeHelpers.ts` (`PERIODICIDADE_LABELS`, `FORMA_PAGAMENTO_LABELS`, `formatCurrencyBrl`, `parseBrlToCentavos`, `computeDueDateForMonth` ajustando dias `29–31`, `getPaymentDisplayStatus`, `computeMonthlyFinanceSummary`, `formatPaymentReminderText`) e suíte de testes `flexi-train-reports/src/lib/__tests__/financeHelpers.test.ts`
- [X] T015 [P] [US3] Criar serviço `flexi-train-reports/src/services/apiFinance.ts` (`getStudentPlan`, `upsertStudentPlan`, `getAllActivePlans`, `getPaymentsByMonth`, `createPayment`, `generateMonthlyCharges` idempotente, `markPaymentPaid`, `deletePayment`)
- [X] T016 [US3] Criar `flexi-train-reports/src/components/finance/StudentPlanCard.tsx` (nome do plano, periodicidade, valor `R$`, dia de vencimento `1..31`, status Ativo/Pausado/Cancelado) e integrar em `flexi-train-reports/src/components/StudentDetails.tsx`
- [X] T017 [US3] Criar `flexi-train-reports/src/components/FinancePage.tsx` (KPIs mensais `R$` Recebido / A Receber / Em Atraso + alunos em dia/atrasados, filtros mês/status/aluno, **Gerar cobranças do mês**, lançamento avulso, baixa 1-clique **Marcar como Pago** e **Lembrete WhatsApp** via `whatsappShare.ts`)

**Checkpoint**: User Story 3 (`F5`) completa com anti-duplicidade garantida no banco e na UI.

---

## Phase 6: User Story 4 - Link Público / Portal Somente-Leitura do Aluno (`F6`) (Priority: P2)

**Goal**: Gerar, copiar, enviar via WhatsApp, regenerar (revogando o link antigo) e desativar link exclusivo por aluno para acesso sem login ao **Portal Somente-Leitura**, com privacidade estrita.

**Independent Test**: Gerar link em `/students/:id`, abrir `/portal/<token>` sem login confirmando Ficha Ativa, últimos treinos, identidade do personal e respeito ao toggle de avaliação física (zero dados financeiros, contatos ou fotos); regenerar/desativar e validar tela de link indisponível.

- [X] T018 [US4] Criar módulo puro `flexi-train-reports/src/lib/studentPortal.ts` (`generatePortalToken` >= 32 chars via `crypto.getRandomValues`, `buildPortalShareUrl`, `formatPortalShareText`) e suíte de testes `flexi-train-reports/src/lib/__tests__/studentPortal.test.ts`
- [X] T019 [P] [US4] Criar serviço `flexi-train-reports/src/services/apiPortal.ts` (`getStudentShareLink`, `upsertStudentShareLink`, `regenerateStudentShareLink`, `fetchPublicStudentPortal` via `supabase.rpc("get_public_student_portal", { p_token })`)
- [X] T020 [US4] Criar `flexi-train-reports/src/components/portal/StudentPortalCard.tsx` (ativar/desativar, copiar link, enviar WhatsApp, toggle exibir última avaliação física, regenerar invalidando o anterior) e integrar em `flexi-train-reports/src/components/StudentDetails.tsx`
- [X] T021 [US4] Criar `flexi-train-reports/src/components/PublicStudentPortalPage.tsx` (mobile-first, sem login, sem Sidebar/Header, exibindo identidade do personal, nome/objetivo, Ficha Ativa, últimos treinos, frequência e resumo numérico da última avaliação quando autorizado, mais tela amigável para link inválido/desativado)

**Checkpoint**: Todas as 4 User Stories (`F2`, `F3`, `F5`, `F6`) concluídas e integradas.

---

## Phase 7: Polish & Verification

**Purpose**: Verificação completa dos portões de qualidade, segurança Supabase e deploy.

- [X] T022 Executar `npm --prefix flexi-train-reports test`, `npm --prefix flexi-train-reports run lint`, `npx --prefix flexi-train-reports tsc --noEmit -p flexi-train-reports/tsconfig.app.json` e `npm --prefix flexi-train-reports run build` corrigindo qualquer erro encontrado
- [X] T023 Conferir advisors de segurança no Supabase (zero erros nas 5 novas tabelas, bucket `assessment-photos` privado e `get_public_student_portal` seguro), validar `specs/014-cycle3-personal-management/quickstart.md` e marcar todas as tarefas `[X]` neste arquivo

---

## Dependencies & Execution Order

- **Phase 1 (`T001`)**: Sem dependências.
- **Phase 2 (`T002`–`T004`)**: Depende de `T001`; `T003` e `T004` rodam em paralelo com `T002`.
- **Phase 3–6 (`US1`–`US4`)**: Todas dependem da Phase 2 e podem ser executadas em sequência ou em paralelo por módulos independentes.
- **Phase 7 (`T022`–`T023`)**: Depende da conclusão de todas as fases anteriores.

## Parallel Opportunities

- **Foundational**: `T002`, `T003` e `T004` tocam arquivos distintos.
- **US1**: `T005` e `T006` em paralelo antes de `T007`–`T008`.
- **US2**: `T009` e `T010` em paralelo antes de `T011`–`T013`.
- **US3**: `T014` e `T015` em paralelo antes de `T016`–`T017`.
- **US4**: `T018` e `T019` em paralelo antes de `T020`–`T021`.

## Implementation Strategy

1. **MVP First (`US1` — `F2`)**: Phase 1 + Phase 2 + Phase 3 (`T001`–`T008`).
2. **Incremental Delivery**: `US2` (`F3` Agenda + Dashboard) → `US3` (`F5` Financeiro) → `US4` (`F6` Portal do Aluno) → Phase 7 (portões, commit e deploy).
