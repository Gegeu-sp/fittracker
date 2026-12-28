---

description: "Lista de tarefas ordenada e acionável para a feature 015-student-login-checkin-and-floating-timer"
---

# Tasks: Acesso do Aluno com Check-in de Treino e Cronômetro Flutuante na Sessão ao Vivo

**Input**: Documentos de design em `/specs/015-student-login-checkin-and-floating-timer/`  
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/student-checkin-and-timer-contracts.md`, `quickstart.md`

**Tests**: Incluídos conforme Princípio V da Constituição FitTracker v1.0.0 (toda lógica pura em `src/lib/` acompanhada de testes Vitest).

**Organization**: Agrupadas por User Story (`US1`–`US4`) para entrega incremental e validação independente. **1 migração SQL idempotente**, **1 Edge Function (`manage-student-auth`, Opção A)**, **3 RPCs `SECURITY DEFINER` (`TO authenticated`)**, **zero alterações nas 12 tabelas existentes** e **zero novas dependências npm**.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode ser executada em paralelo (arquivos distintos, sem dependência pendente)
- **[Story]**: User Story correspondente (`[US1]`, `[US2]`, `[US3]`, `[US4]`)
- Todos os caminhos são relativos à raiz do repositório (`flexi-train-reports/...`)

---

## Phase 1: Setup

**Purpose**: Confirmar baseline de testes antes de iniciar a feature `015`.

- [X] T001 Confirmar baseline dos testes unitários existentes executando `npm --prefix flexi-train-reports test`

---

## Phase 2: Foundational (Migração SQL + Edge Function Opção A + RPCs + Domínio Puro)

**Purpose**: Infraestrutura de banco, autenticação administrativa server-side e domínio compartilhado obrigatórios antes das User Stories.

**⚠️ CRITICAL**: Nenhuma User Story de aluno deve iniciar antes da conclusão desta fase (`US3` de `/session` é independente e pode rodar em paralelo após `T001`).

- [X] T002 Criar migração SQL idempotente `flexi-train-reports/supabase/migrations/20261229120000_student_accounts_and_checkin.sql` criando a tabela `public.student_accounts` (`id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, `aluno_id UUID NOT NULL UNIQUE REFERENCES public.alunos(id) ON DELETE CASCADE`, `trainer_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`, `auth_user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE`, `email TEXT NOT NULL CHECK (char_length(trim(email)) > 3)`, `is_active BOOLEAN NOT NULL DEFAULT true`, `created_at`/`updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`), índice `idx_student_accounts_trainer_id` e RLS `TO authenticated` somente leitura (`trainer_user_id = (select auth.uid())` ou `auth_user_id = (select auth.uid())`, zero policies de escrita client-side); criar as 3 RPCs `SECURITY DEFINER SET search_path = public, pg_temp` (`REVOKE ALL FROM PUBLIC`, `GRANT EXECUTE TO authenticated`): `public.get_my_account_role()`, `public.get_student_today_workspace(p_today_date DATE DEFAULT CURRENT_DATE)` e `public.submit_student_workout_checkin(p_data_treino DATE, p_tipo_treino TEXT, p_observacoes TEXT, p_pse INTEGER, p_exercises JSONB)` (validando `series` inteiro `1..100`, `repeticoes ~ '^\d+(/\d+)?$'`, `peso` `0..2000`, `p_pse` `NULL` ou `1..10`, cálculo servidor de repetições unilaterais e volume, inserção atômica em `workouts`/`exercises`/`exercise_sets` com `user_id = trainer_user_id` e prefixo `[Check-in do Aluno]`); aplicar no Supabase `FitTracker Pro`, validar advisors e atualizar `flexi-train-reports/src/integrations/supabase/types.ts`
- [X] T003 [P] Criar Edge Function `flexi-train-reports/supabase/functions/manage-student-auth/index.ts` (CORS + `OPTIONS 204`, validação criptográfica Bearer JWT via `auth.getUser()`, bloqueio `403` se chamador for aluno ou não for dono de `aluno_id`, ações `create` com `email_confirm: true` + `app_metadata: { role: 'student', aluno_id, trainer_user_id }` + rollback `deleteUser` em caso de falha no insert, `reset_password` mín. 6 chars e `set_active` aplicando `ban_duration: "876000h"` ao desativar e `"none"` ao reativar) e publicar no Supabase `FitTracker Pro` com `verify_jwt: false`
- [X] T004 [P] Criar módulo puro `flexi-train-reports/src/lib/studentCheckin.ts` (`STUDENT_CHECKIN_TAG`, `isStudentCheckinWorkout`, `resolveSuggestedDivision`, `buildEditableWorkoutFromPlan` reutilizando `parseWorkoutTextModel` e `findLastExerciseExecutionMap`, `computeCheckinTotals` reutilizando `parseEffectiveReps`, `serializeCheckinForSubmit`, helpers de rascunho `localStorage` escopados por `authUserId` e `formatStudentCredentialsWhatsApp`) e suíte de testes Vitest `flexi-train-reports/src/lib/__tests__/studentCheckin.test.ts`
- [X] T005 Criar serviços `flexi-train-reports/src/services/apiStudentAccess.ts` (`getStudentAccount`, `createStudentAccount`, `resetStudentPassword`, `setStudentAccountActive`) e `flexi-train-reports/src/services/apiStudentPortalApp.ts` (`getMyAccountRole`, `getStudentTodayWorkspace`, `submitStudentWorkoutCheckin`)

**Checkpoint**: Banco, Edge Function Opção A, RPCs atômicas, domínio puro testado e serviços prontos.

---

## Phase 3: User Story 1 - Cadastro e Gestão de Acesso do Aluno pelo Personal (Priority: P1) 🎯 MVP

**Goal**: Permitir que o personal crie, compartilhe via WhatsApp, redefina senha e desative/reative o acesso de cada aluno diretamente na ficha (Opção A), com isolamento estrito impedindo alunos de acessarem rotas do personal.

**Independent Test**: Em `/students/:id`, criar acesso com e-mail + senha inicial (ativação imediata sem confirmação de e-mail), entrar em janela anônima confirmando redirecionamento exclusivo ao espaço do aluno, testar bloqueio de rotas do personal, redefinir senha e desativar/reativar acesso.

- [X] T006 [US1] Atualizar `flexi-train-reports/src/hooks/useAuth.tsx` para consultar `getMyAccountRole()` ao carregar/trocar sessão e expor `accountRole` (`"trainer" | "student"`), `isAccountActive`, `studentAccountInfo` e `roleLoading`, limpando o estado de papel no logout e troca de usuário
- [X] T007 [US1] Atualizar `flexi-train-reports/src/App.tsx` (mantendo `/portal/:token` público antes do gatekeeper, aguardando `roleLoading`, redirecionando `accountRole === "student"` exclusivamente para `StudentAppShell` e exibindo tela amigável com logout quando `isAccountActive === false`) e ajustar o subtítulo de `flexi-train-reports/src/components/Login.tsx` para refletir acesso de personal trainer e aluno
- [X] T008 [P] [US1] Criar `flexi-train-reports/src/components/student-app/StudentAccessCard.tsx` (e-mail pré-preenchido, criação com senha inicial mín. 6 chars, cópia de credenciais, envio opcional via WhatsApp, redefinição de senha e ativar/desativar acesso) e integrar em `flexi-train-reports/src/components/StudentDetails.tsx`

**Checkpoint**: User Story 1 completa — gestão de acesso Opção A e isolamento estrito de papéis ativos.

---

## Phase 4: User Story 2 - Treino do Dia, Ajuste de Carga e Check-in pelo Aluno (Priority: P1)

**Goal**: Entregar o app mobile-first exclusivo do aluno com treino sugerido do dia (Agenda + rotação da Ficha Ativa), referência da última carga, controles táteis para ajustar carga/reps (incluindo unilaterais `10/10`)/séries, descanso opcional, totais em tempo real idênticos ao Parser, rascunho local e check-in atômico.

**Independent Test**: Logado como aluno, validar treino sugerido + troca de divisão, ajustar cargas/reps/unilaterais `10/10` e `0 kg`, confirmar cálculo ao vivo igual ao Parser, testar F5 com rascunho preservado, acionar descanso opcional, enviar check-in e validar aviso amigável em tentativa duplicada no mesmo dia.

- [X] T009 [P] [US2] Criar `flexi-train-reports/src/components/student-app/StudentCheckinExerciseCard.tsx` (referência da última execução, controles táteis `-` / `+` e edição direta para séries, repetições incluindo `10/10` e carga em kg aceitando `0 kg`, adicionar/remover série, checkbox de concluída e volume individual via `formatKg`)
- [X] T010 [US2] Criar `flexi-train-reports/src/components/student-app/StudentAppShell.tsx` (cabeçalho com identidade do personal + logout, estado amigável quando sem ficha ativa, seletor de divisão com sugestão automática do dia, lista de `StudentCheckinExerciseCard`, barra compacta de descanso opcional com alerta sonoro/vibratório, resumo ao vivo de exercícios/séries/repetições/tonelagem idêntico ao Parser, PSE 1–10 e observações opcionais, rascunho local anti-perda, confirmação anti-duplicidade para segundo check-in no mesmo dia e envio via `submitStudentWorkoutCheckin`)

**Checkpoint**: User Stories 1 e 2 completas — aluno já entra, ajusta cargas e realiza check-in completo sem alterar modelos compartilhados.

---

## Phase 5: User Story 3 - Cronômetro e Descanso Flutuante na Sessão ao Vivo no Celular (Priority: P1)

**Goal**: Fazer o cronômetro da sessão e o temporizador de descanso acompanharem a tela via barra flutuante compacta e recolhível em `/session` sem lag no Parser, com atalho rápido de descanso junto ao Parser/Checklist e monitor cardíaco compacto no mobile.

**Independent Test**: Abrir `/session` em viewport mobile (`375×812`), confirmar monitor cardíaco desconectado compacto, iniciar cronômetro, rolar até o Parser/Checklist verificando aparecimento da barra flutuante (`-15s`, Play/Pause, `+15s`, Reiniciar, Recolher), usar atalho rápido **Descanso** no Parser, digitar sem lag, confirmar acesso livre ao botão salvar e desaparecimento automático da barra ao voltar ao topo.

- [X] T011 [P] [US3] Criar `flexi-train-reports/src/components/session/SessionTimerContext.tsx` com split de contextos `SessionTimerStateContext` (atualização 250ms: `session`, `rest`, `getTimerSnapshot`) e `SessionTimerActionsContext` (callbacks estáveis via refs: `triggerAutoRest`, `resetAllTimers`) mantendo `useSessionTimers` isolado da digitação do Parser
- [X] T012 [P] [US3] Criar `flexi-train-reports/src/components/session/SessionFloatingTimerBar.tsx` (barra fixa inferior compacta `fixed bottom-3 inset-x-3 z-40 sm:left-auto sm:right-6 sm:w-[420px]`, tempo da sessão, contagem regressiva do descanso com barra de progresso, botões `-15s` / `+15s`, iniciar/pausar/retomar, reiniciar e modo recolhido em pílula mínima de 1 toque)
- [X] T013 [US3] Refatorar `flexi-train-reports/src/components/session/SessionTimerCard.tsx` para consumir `SessionTimerStateContext` e atualizar `flexi-train-reports/src/components/WorkoutSession.tsx` para envolver com `SessionTimerProvider`, observar o card principal com `IntersectionObserver` (`threshold: 0.1`), renderizar `SessionFloatingTimerBar` apenas quando o card principal sair da área visível e aplicar `pb-28` no container principal
- [X] T014 [P] [US3] Atualizar `flexi-train-reports/src/components/session/SessionParserSection.tsx` para acionar o descanso via `useSessionTimerActions()` (sem re-renderizar o `Textarea` a cada tick de `250ms`) e adicionar atalho rápido visível **Descanso** no cabeçalho do Parser e do bloco **Quantificação & Checklist**
- [X] T015 [P] [US3] Atualizar `flexi-train-reports/src/components/session/HeartRateBluetoothCard.tsx` para iniciar recolhido em faixa compacta de 1 linha em viewports mobile (`< lg`) quando desconectado ou indisponível, expandindo automaticamente ao conectar ou ao toque do usuário

**Checkpoint**: User Story 3 completa — UX mobile de `/session` fluida e sem rolagem excessiva até o cronômetro.

---

## Phase 6: User Story 4 - Histórico de Check-ins do Aluno e Visibilidade Imediata para o Personal (Priority: P2)

**Goal**: Exibir histórico recente e consistência de 30 dias para o aluno e destacar imediatamente os treinos enviados por ele com selo visual **`Check-in do Aluno`** no painel do personal.

**Independent Test**: Após check-in em US2, conferir o registro na aba **Meu Histórico** do aluno e confirmar exibição imediata com selo **`Check-in do Aluno`** no Dashboard, Histórico (`/workouts`) e Ficha do Aluno (`/students/:id`) sem alterar `workout_templates`.

- [X] T016 [US4] Integrar aba **Meu Histórico** em `flexi-train-reports/src/components/student-app/StudentAppShell.tsx` exibindo estatísticas de sessões (últimos 30 dias e total) e últimos check-ins/treinos (data, foco, exercícios, séries, repetições e tonelagem em pt-BR, sem expor notas privadas nem financeiro)
- [X] T017 [P] [US4] Exibir badge **`Check-in do Aluno`** (via `isStudentCheckinWorkout`) em `flexi-train-reports/src/components/Dashboard.tsx`, `flexi-train-reports/src/components/WorkoutHistory.tsx` e `flexi-train-reports/src/components/student-analytics/SessionHistorySection.tsx`

**Checkpoint**: Todas as 4 User Stories concluídas e integradas ponta a ponta.

---

## Phase 7: Polish & Verification

**Purpose**: Verificação completa dos portões de qualidade, segurança Supabase e encerramento da feature.

- [X] T018 Executar `npm --prefix flexi-train-reports test`, `npm --prefix flexi-train-reports run lint`, `npx --prefix flexi-train-reports tsc --noEmit -p flexi-train-reports/tsconfig.app.json` e `npm --prefix flexi-train-reports run build`, corrigindo qualquer erro ou aviso novo encontrado
- [X] T019 Conferir advisors de segurança no Supabase (`student_accounts` com RLS ativo, zero policies de escrita client-side, 3 RPCs `SECURITY DEFINER` com `search_path = public, pg_temp` e sem grant para `anon`, Edge Function `manage-student-auth` ativa), validar os cenários de `specs/015-student-login-checkin-and-floating-timer/quickstart.md` e marcar todas as tarefas `[X]` neste arquivo

---

## Dependencies & Execution Order

- **Phase 1 (`T001`)**: Sem dependências.
- **Phase 2 (`T002`–`T005`)**: `T002`, `T003` e `T004` rodam em paralelo após `T001`; `T005` depende de `T002` e `T004`.
- **Phase 3 (`US1`: `T006`–`T008`)**: Depende de `T005` (`T008` pode rodar em paralelo com `T006`–`T007`).
- **Phase 4 (`US2`: `T009`–`T010`)**: Depende de `T004` e `T005`; `T009` precede `T010` (ou em paralelo se interfaces definidas antes).
- **Phase 5 (`US3`: `T011`–`T015`)**: **Independente** das fases do aluno (`Phase 2`–`4`); pode começar imediatamente após `T001`. `T011`, `T012` e `T015` rodam em paralelo antes de `T013`–`T014`.
- **Phase 6 (`US4`: `T016`–`T017`)**: `T016` depende de `T010`; `T017` depende apenas de `T004`.
- **Phase 7 (`T018`–`T019`)**: Depende de todas as fases anteriores.

## Parallel Opportunities

- **Foundational**: `T002` (SQL/types), `T003` (Edge Function) e `T004` (lib pura + testes Vitest) em paralelo.
- **US1 + US3**: `T011`–`T015` (cronômetro flutuante) tocam arquivos 100% distintos de `student-app/` e podem ser implementados em paralelo com `US1`–`US2`.
- **US4**: `T017` (badges no painel do personal) pode rodar em paralelo com `T016` (histórico do aluno).

## Implementation Strategy

1. **MVP Rápido**: `T001` + `Phase 5 (US3 — cronômetro flutuante em /session)` já resolve imediatamente a dor mobile da aula ao vivo.
2. **Acesso + Check-in do Aluno**: `Phase 2 (Foundational)` → `Phase 3 (US1)` → `Phase 4 (US2)` → `Phase 6 (US4)` → `Phase 7 (portões, commit e deploy na Vercel)`.
