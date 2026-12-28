# Research & Architectural Decisions: Acesso do Aluno com Check-in de Treino e Cronômetro Flutuante

**Feature**: `015-student-login-checkin-and-floating-timer`  
**Date**: 2026-12-28

---

## D1 — Criação e gestão de credenciais do aluno (Opção A) via Edge Function `manage-student-auth`

- **Decision**: Criar a tabela `public.student_accounts` e a Supabase Edge Function `manage-student-auth` para executar operações administrativas (`create`, `reset_password`, `set_active`) via Admin API do Supabase Auth (`SUPABASE_SERVICE_ROLE_KEY` lida exclusivamente no runtime server-side, nunca no bundle client-side).
  - Na criação (`create`): o personal autenticado informa `alunoId`, `email` (pré-preenchido com `alunos.email`) e `password` (mín. 6 caracteres). A Edge Function valida o Bearer JWT via `auth.getUser()`, confirma que o chamador **não** é um aluno (`student_accounts`) e é dono do `aluno_id` (`alunos.user_id = caller.id`), cria o usuário com `email_confirm: true` e `app_metadata: { role: 'student', aluno_id, trainer_user_id }`, e insere em `public.student_accounts` (executando rollback `admin.deleteUser(newUserId)` se o insert falhar).
  - Na redefinição (`reset_password`): valida propriedade do aluno e chama `admin.updateUserById(auth_user_id, { password })`.
  - Na ativação/desativação (`set_active`): atualiza `student_accounts.is_active` e aplica `ban_duration: "876000h"` ao desativar ou `"none"` ao reativar no Supabase Auth, bloqueando imediatamente novas emissões de sessão/refresh token.
  - Configuração de gateway: manter `verify_jwt: false` no gateway (seguindo o padrão das 5 Edge Functions já existentes no projeto `FitTracker Pro`: `google-calendar-auth`, `google-calendar-today`, `smart-workout-orchestrator`, `evolution-webhook`, `trainer-command-processor`), realizando validação criptográfica rigorosa do header `Authorization: Bearer <jwt>` via `supabaseUserClient.auth.getUser()` dentro da própria função.
- **Rationale**: O SDK client-side (`supabase.auth.signUp`) não permite criar ou trocar senha de terceiros sem encerrar a sessão atual do personal ou depender de confirmação por e-mail. A Opção A foi explicitamente aprovada pelo usuário.
- **Alternatives considered**:
  - *Invite link / Magic link*: rejeitado pelo usuário — ele escolheu Opção A (ativação imediata com senha definida pelo personal).
  - *Tabela própria de senhas no `public`*: rejeitado por risco crítico de segurança e quebra do modelo Supabase Auth.

---

## D2 — Autorização e isolamento estrito entre Personal e Aluno

- **Decision**: Usar `public.student_accounts` como fonte de verdade no banco (consultada pela RPC `public.get_my_account_role()`), espelhada em `app_metadata.role` (jamais `user_metadata`, que pode ser editado pelo usuário).
  - No front-end (`useAuth.tsx` e `App.tsx`): após obter a sessão autenticada, consultar `get_my_account_role()`. Se `role === 'student'`, renderizar exclusivamente o shell dedicado `StudentAppShell` (sem Sidebar profissional, sem acesso às rotas `/`, `/students`, `/session`, `/parser`, `/templates`, `/schedule`, `/finance`, `/workouts`, `/reports`, `/settings`). Se `role === 'student'` e `isActive === false`, exibir tela de acesso desativado com botão de sair e encerrar a sessão.
  - No banco: **zero** policies de `SELECT/INSERT/UPDATE/DELETE` concedidas para alunos nas tabelas privadas do personal (`alunos`, `student_plans`, `student_payments`, `student_assessments`, `scheduled_sessions`, `workout_templates`, `student_share_links`, `app_settings`). Todo acesso do aluno ocorre exclusivamente via RPCs `SECURITY DEFINER` whitelisted.
- **Rationale**: Defesa em profundidade em duas camadas (gatekeeper de UI + isolamento no PostgreSQL). Mesmo que um aluno manipule URLs ou chame a API REST diretamente com seu JWT, não consegue ler nem modificar dados de terceiros.
- **Alternatives considered**:
  - *Abrir policies RLS condicionais nas 7+ tabelas existentes*: rejeitado — aumentaria drasticamente a superfície de ataque e exigiria alterar todas as tabelas existentes.
  - *Confiar apenas em `user_metadata.role`*: rejeitado — vulnerabilidade conhecida do Supabase Auth pois o próprio usuário pode editar `user_metadata`.

---

## D3 — Leitura do Treino do Dia e Check-in Atômico via RPCs `SECURITY DEFINER`

- **Decision**: Criar 3 RPCs `SECURITY DEFINER` com `SET search_path = public, pg_temp`, `REVOKE ALL FROM PUBLIC` e `GRANT EXECUTE TO authenticated`:
  1. `public.get_my_account_role()`: retorna papel do usuário autenticado (`trainer` ou `student`), `isActive`, `alunoId` e `trainerUserId`.
  2. `public.get_student_today_workspace(p_today_date DATE DEFAULT CURRENT_DATE)`: valida `student_accounts.auth_user_id = auth.uid() AND is_active = true` e retorna apenas campos whitelisted:
     - `student`: `nome`, `objetivo` (sem e-mail, telefone, WhatsApp, foto ou financeiro);
     - `trainer`: `displayName`, `cref`, `instagram`, `signatureQuote`, `defaultRestSeconds` (de `app_settings`, somente exibição e descanso padrão);
     - `todaySchedule`: aula agendada do dia (se existir em `scheduled_sessions` para `p_today_date`, trazendo `horaInicio`, `focoDivisao`, `status`);
     - `activePlan`: divisões ordenadas de `student_active_plans` + `workout_templates`;
     - `recentWorkouts`: últimos 20 treinos com exercícios e séries (sem `observacoes` internas privadas do personal);
     - `stats`: `totalSessions`, `sessionsLast30d`, `hasCheckinToday`.
     - Receber `p_today_date` do cliente evita erro de fuso horário UTC vs Brasília (`-03:00`).
  3. `public.submit_student_workout_checkin(p_data_treino DATE, p_tipo_treino TEXT, p_observacoes TEXT, p_pse INTEGER, p_exercises JSONB)`: valida aluno ativo, valida estrutura de exercícios e séries (`series > 0`, `peso >= 0`, `repeticoes` inteira ou unilateral `^\d+(/\d+)?$`), recalcula `total_exercicios`, `total_series`, `total_repeticoes` (somando lados em unilaterais como `10/10`) e `volume_total` no servidor, e insere **atomicamente** em `workouts`, `exercises` e `exercise_sets` usando `user_id = v_account.trainer_user_id` e `aluno_id = v_account.aluno_id`. Grava prefixo padronizado `[Check-in do Aluno]` em `observacoes` (e `PSE: X/10` se informado) para exibição automática de badge e compatibilidade com parsers de telemetria existentes.
- **Rationale**: Gravar com `user_id = trainer_user_id` faz o treino aparecer imediatamente em todas as consultas e análises do personal (Dashboard, Histórico, ACWR, 1RM/Prilepin, Relatório Mensal) sem nenhuma quebra ou alteração nas tabelas existentes. A transação atômica impede registros parciais.
- **Alternatives considered**:
  - *3 inserts sequenciais pelo front-end*: rejeitado — falharia no RLS do personal e poderia deixar treinos órfãos/parciais.
  - *Usar `CURRENT_DATE` puro no Postgres (UTC)*: rejeitado — após às 21h no Brasil, UTC já é o dia seguinte.

---

## D4 — Ajuste de carga individual sem alterar `workout_templates` compartilhados

- **Decision**: Implementar o módulo puro `src/lib/studentCheckin.ts` reutilizando `parseWorkoutTextModel`, `parseEffectiveReps` e `getExerciseTotalReps` de `src/lib/workoutParserModel.ts` (Princípio I da Constituição — fonte única de verdade) e `findLastExerciseExecutionMap` de `src/lib/sessionLiveHelpers.ts`.
  - Ao carregar uma divisão da Ficha Ativa (`workout_text`), cada exercício é convertido em blocos editáveis (`EditableCheckinExercise` / `EditableCheckinSet`) exibindo a referência da última execução daquele aluno (`lastReference`) e pré-preenchendo a carga sugerida (última carga executada quando disponível, senão a carga do modelo).
  - Ao salvar o check-in, `workouts` passa a conter a carga real feita pelo aluno, que automaticamente vira a referência da próxima sessão. `workout_templates` permanece 100% intocado.
- **Rationale**: Garante `0%` de divergência matemática com o Parser oficial (SC-003) e impede que um aluno altere a carga prescrita para outros alunos.
- **Alternatives considered**:
  - *Duplicar lógica de cálculo de volume no componente*: rejeitado — viola Princípio I.
  - *Atualizar `workout_templates.workout_text` ao salvar*: rejeitado — contaminaria prescrições compartilhadas.

---

## D5 — Rascunho local do aluno e resiliência offline

- **Decision**: Salvar rascunho de check-in em `localStorage` escopado por `authUserId` (`fittracker_student_checkin_draft_v1:<authUserId>`) usando helpers puros em `src/lib/studentCheckin.ts`. Preservar divisão selecionada, exercícios/séries editados, séries marcadas como concluídas, PSE e observações ao recarregar a página ou se a rede falhar durante o envio. Limpar o rascunho apenas após confirmação de sucesso no servidor ou descarte explícito pelo aluno.
- **Rationale**: Em academias a conexão 4G/Wi-Fi é instável; perder cargas ajustadas durante um treino de 60 minutos destruiria a experiência mobile.
- **Alternatives considered**:
  - *Sincronização parcial no banco a cada clique*: rejeitado por complexidade desnecessária e custo de rede em conexão instável.

---

## D6 — `SessionTimerProvider` com Split de Contextos (State vs Actions) + `SessionFloatingTimerBar`

- **Decision**: Extrair o gerenciamento de tempo (`useSessionTimers`) para `src/components/session/SessionTimerContext.tsx` dividido em **dois contextos separados**:
  - `SessionTimerStateContext`: estado vivo atualizado a cada `250ms` (`session`, `rest`, `snapshot`). Consumido **exclusivamente** por `SessionTimerCard` e `SessionFloatingTimerBar`.
  - `SessionTimerActionsContext`: ações com referências estáveis (`startRestNow`, `toggleSession`, `resetRest`, etc., usando refs internas para nunca mudar identidade). Consumido pelo botão rápido **Descanso** em `SessionParserSection` e no Checklist — **zero re-renders** no `Textarea` do Parser durante o tick de `250ms`.
  - Na `WorkoutSession.tsx`, observar o wrapper de `SessionTimerCard` com `IntersectionObserver` (`threshold: 0.1`): quando o cartão principal sair da área visível (`!isMainTimerVisible`), exibir `SessionFloatingTimerBar` (`fixed bottom-3 inset-x-3 z-40 sm:left-auto sm:right-6 sm:w-[420px]`), com modo expandido compacto (`sessão`, `descanso`, barra de progresso, `-15s`, `Iniciar/Pausar/Retomar`, `+15s`, `Reiniciar`, `Recolher`) e modo recolhido em pílula mínima (`descanso/sessão` + expandir em 1 toque). Adicionar `pb-28` no container principal de `/session` para que o último campo e o botão **Salvar Treino da Sessão** nunca fiquem encobertos.
- **Rationale**: Preserva a performance de digitação no Parser (SC-007) enquanto mantém o cronômetro e o descanso sempre acessíveis em 1 toque no celular (SC-006).
- **Alternatives considered**:
  - *Colocar `useSessionTimers` direto em `WorkoutSession.tsx`*: rejeitado — forçaria re-render de toda a árvore do Parser a cada 250ms, degradando digitação no mobile.
  - *Usar `position: sticky` no card inteiro (~420px)*: rejeitado — ocuparia mais de 50% da altura da tela de um celular, inviabilizando o uso do Parser.

---

## D7 — Compactação de `HeartRateBluetoothCard` no mobile

- **Decision**: Adicionar estado controlado de expansão responsiva em `HeartRateBluetoothCard.tsx`: em telas `< lg` (mobile), quando `status === 'disconnected'` ou `'unsupported'`, renderizar uma faixa compacta de 1 linha (`~52px`) com ícone, status e botão **Conectar BPM / Detalhes**. Expandir automaticamente ao conectar ou ao toque do usuário. Em desktop (`>= lg`), manter exatamente o layout atual lado a lado com o cronômetro.
- **Rationale**: Remove ~200px de rolagem vertical morta entre o cronômetro e o Parser quando nenhuma cinta cardíaca está em uso no celular.
- **Alternatives considered**:
  - *Ocultar monitor cardíaco no mobile*: rejeitado — professores podem parear cintas BLE via Chrome no Android.
