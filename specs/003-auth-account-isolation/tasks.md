---

description: "Lista de tarefas ordenada por dependências para Cadastro, Recuperação de Senha e Isolamento de Contas"
---

# Tasks: Cadastro, Recuperação de Senha e Isolamento de Contas

**Input**: Documentos de design em `specs/003-auth-account-isolation/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/auth-and-isolation-contracts.md`, `quickstart.md`

**Tests**: Testes unitários Vitest para lógica pura de autenticação, validação, tradução de erros e escopo de armazenamento (`T003`), além de verificação SQL de RLS cruzado (`T014`) e portões automatizados (`T020`).

**Organization**: Tarefas organizadas por fase e história de usuário (`US1`, `US2`, `US3`) para permitir entrega incremental e validação independente de cada incremento.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode executar em paralelo (arquivos distintos, sem dependência de tarefa incompleta)
- **[Story]**: História de usuário correspondente (`US1`, `US2`, `US3`) — aplicada apenas às fases de história
- Todo item inclui caminhos exatos dos arquivos alvo no repositório

## Path Conventions

- Aplicação frontend e migrações Supabase em `flexi-train-reports/`
- Scripts de verificação executados via `npm --prefix flexi-train-reports ...`

---

## Phase 1: Setup (Infraestrutura Compartilhada e Lógica Pura)

**Purpose**: Confirmar a linha de base de qualidade e implementar o núcleo puro e testável de validação, tradução e escopo de armazenamento.

- [X] T001 Verificar linha de base de testes, lint e build em `flexi-train-reports/package.json` executando `npm --prefix flexi-train-reports test`, `npm --prefix flexi-train-reports run lint` e `npm --prefix flexi-train-reports run build`
- [X] T002 Criar módulo puro de validação, normalização e isolamento local em `flexi-train-reports/src/lib/authValidation.ts` exportando `normalizeEmail` (`trim().toLowerCase()`), `loginSchema`, `signUpSchema` (`fullName` mínimo 2 caracteres após trim, e-mail válido, `password` mínimo 6 caracteres e `confirmPassword === password`), `forgotPasswordSchema`, `resetPasswordSchema` (`password` mínimo 6 caracteres e `confirmPassword === password`), `translateAuthError`, `getUserDisplayIdentity`, `parseAuthRedirectError`, `getScopedStorageKey` (`fittracker:${userId}:${key}`) e `clearTransientAuthStorage`
- [X] T003 Adicionar testes unitários Vitest em `flexi-train-reports/src/lib/__tests__/authValidation.test.ts` cobrindo normalização de e-mail, os 4 schemas Zod, tradução de erros para `pt-BR`, parsing de link de recuperação expirado/inválido (`parseAuthRedirectError`), fallback de `getUserDisplayIdentity` e limpeza de chaves em `clearTransientAuthStorage` (depende de T002)

---

## Phase 2: Foundational (Pré-Requisitos Bloqueantes)

**Purpose**: Isolamento real no banco de dados e Storage (Supabase) e camada central de autenticação e ciclo de sessão que desbloqueiam todas as histórias de usuário.

**⚠️ CRITICAL**: Nenhuma tarefa de história (`US1`, `US2`, `US3`) deve iniciar antes da conclusão desta fase.

- [X] T004 Criar migração SQL idempotente em `flexi-train-reports/supabase/migrations/20261215120000_auth_account_isolation_rls.sql` adicionando `user_id UUID DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE` em `public.alunos`, `public.workouts`, `public.exercises`, `public.exercise_sets` e `public.app_settings`, realizando backfill das linhas com `user_id IS NULL` para `(SELECT id FROM auth.users ORDER BY created_at ASC LIMIT 1)` com aplicação condicional de `SET NOT NULL`, substituindo `app_settings_key_key` (`UNIQUE (key)`) por `UNIQUE (user_id, key)`, criando índices B-tree (`idx_alunos_user_id`, `idx_workouts_user_id`, `idx_workouts_user_data`, `idx_exercises_user_id`, `idx_exercise_sets_user_id`, `idx_app_settings_user_id`), ativando RLS e removendo políticas legadas `USING (true)`/`WITH CHECK (true)`, criando políticas `TO authenticated` (`SELECT`, `INSERT`, `UPDATE` com `USING` e `WITH CHECK`, `DELETE`) usando `(select auth.uid()) = user_id` e checagem `EXISTS` na tabela pai para `workouts`, `exercises` e `exercise_sets`, e provisionando bucket privado `avatars` (`public = false`) com políticas `SELECT`, `INSERT`, `UPDATE` e `DELETE` em `storage.objects` exigindo `bucket_id = 'avatars' AND (storage.foldername(name))[1] = (select auth.uid())::text`
- [X] T005 Aplicar a migração `flexi-train-reports/supabase/migrations/20261215120000_auth_account_isolation_rls.sql` no projeto Supabase `efjqymevcxgsyuewftsd` e validar `rowsecurity = true`, políticas em `pg_policies`, bucket `avatars` (`public = false`) e ausência de alertas críticos em `get_advisors` (`security` e `performance`) (depende de T004)
- [X] T006 [P] Atualizar tipos gerados do Supabase em `flexi-train-reports/src/integrations/supabase/types.ts` adicionando a coluna `user_id` (`Row`, `Insert`, `Update`) em `alunos`, `workouts`, `exercises`, `exercise_sets` e definindo a tabela `app_settings` (`id`, `created_at`, `key`, `value`, `user_id`)
- [X] T007 [P] Implementar serviço de autenticação em `flexi-train-reports/src/services/apiAuth.ts` exportando `signInWithEmail`, `signUpWithEmail` (normalizando e-mail, enviando `options.data.full_name` apenas para UI e rejeitando resposta com `identities.length === 0` como e-mail já cadastrado sem vincular contas), `requestPasswordReset` (com `redirectTo` para `/reset-password`), `updateAccountPassword` e `signOutAccount` (depende de T002)
- [X] T008 Implementar contexto e hook de sessão em `flexi-train-reports/src/hooks/useAuth.tsx` (`AuthProvider` e `useAuth` expondo `session`, `user`, `identity`, `loading`, `isPasswordRecovery`, `clearPasswordRecovery`, `signOut`) monitorando `previousUserIdRef` para executar `queryClient.clear()` e `clearTransientAuthStorage()` em `SIGNED_OUT` ou mudança de `user.id` (depende de T002, T007)

**Checkpoint**: Banco isolado por `user_id` + RLS/Storage e ciclo de sessão limpo prontos para implementar as histórias.

---

## Phase 3: User Story 1 - Isolamento Exclusivo de Dados por Conta (Priority: P1) 🎯 MVP

**Goal**: Garantir que cada usuário conectado acesse apenas seus próprios alunos, treinos, métricas, relatórios e preferências locais, sem vazamento por cache nem acesso via URL direta, exibindo a conta conectada e removendo o rótulo provisório `"Sair (Teste)"`.

**Independent Test**: Entrar na Conta A e confirmar os dados migrados; fazer logout (`Sair`), entrar na Conta B e confirmar espaço 100% zerado (0 alunos, 0 treinos, métricas zeradas), bloqueio gracioso ao abrir `/students/:id` da Conta A e exibição correta da identidade ativa na barra lateral sem resquícios da Conta A.

### Implementation for User Story 1

- [X] T009 [P] [US1] Atualizar `getAlunoById` em `flexi-train-reports/src/services/apiAlunos.ts` substituindo `.single()` por `.maybeSingle()` para retornar `null` sem erro `PGRST116` quando o aluno pertencer a outra conta sob RLS
- [X] T010 [P] [US1] Escopar leitura e gravação de `whatsapp_instance_name` por `user.id` usando `useAuth` e `getScopedStorageKey` em `flexi-train-reports/src/components/Settings.tsx`
- [X] T011 [P] [US1] Atualizar leitura de `whatsapp_instance_name` para usar chave escopada via `useAuth` e `getScopedStorageKey` em `flexi-train-reports/src/components/WorkoutParser.tsx` e `flexi-train-reports/src/components/WorkoutParserModel.tsx`
- [X] T012 [P] [US1] Exibir identificação visível da conta ativa (`identity.displayName` e `identity.email`) na barra lateral expandida e tooltip no modo colapsado por ícone em `flexi-train-reports/src/components/Sidebar.tsx`
- [X] T013 [US1] Integrar `AuthProvider` dentro de `QueryClientProvider`, exibir identificação resumida da conta no cabeçalho mobile, substituir `"Sair (Teste)"` por `"Sair"` e acionar `useAuth().signOut` no logout em `flexi-train-reports/src/App.tsx` (depende de T008, T012)
- [X] T014 [US1] Executar validação SQL cruzada de isolamento RLS no projeto Supabase `efjqymevcxgsyuewftsd` simulando JWT de `3483931a-577f-4f6b-8a0f-7eb333c28c06` vs `b87f6a56-e2d1-479e-807d-23489964e833`, confirmando preservação dos registros legados apenas na conta original, `0` linhas visíveis na segunda conta e bloqueio de inserção cruzada conforme `specs/003-auth-account-isolation/quickstart.md` (depende de T005, T013)

**Checkpoint**: User Story 1 (MVP de isolamento completo entre contas) funcional e validada no banco e na UI.

---

## Phase 4: User Story 2 - Criação de Cadastro na Tela de Login (Priority: P2)

**Goal**: Permitir que novos usuários criem contas individuais exclusivas diretamente pela tela inicial de login ("Criar conta") com validação completa em Português e bloqueio de e-mails duplicados.

**Independent Test**: Alternar para `"Criar conta"` na tela inicial, validar mensagens em Português para e-mail inválido / senha < 6 caracteres / senhas divergentes, testar recusa para um e-mail já cadastrado sem vincular dados, e concluir um novo cadastro verificando acesso ao ambiente vazio (ou instruções claras de confirmação de e-mail).

### Implementation for User Story 2

- [X] T015 [US2] Expandir `Login` em `flexi-train-reports/src/components/Login.tsx` implementando navegação fluida entre os modos `login` ("Entrar") e `signup` ("Criar conta") com React Hook Form + Zod (`loginSchema`, `signUpSchema`), chamadas a `signInWithEmail` e `signUpWithEmail`, recusa de e-mail duplicado sem vincular contas e feedback pós-cadastro em `pt-BR` (entrada direta no ambiente vazio ou card informativo de confirmação de e-mail pendente) (depende de T002, T007)

**Checkpoint**: User Stories 1 e 2 funcionam de forma independente (usuário cria conta própria e inicia isolado).

---

## Phase 5: User Story 3 - Recuperação de Senha ("Esqueci a senha") (Priority: P3)

**Goal**: Permitir que usuários solicitem link de redefinição de senha na tela de login ("Esqueci minha senha") e definam nova senha em tela dedicada (`/reset-password`), com tratamento amigável para links expirados ou inválidos.

**Independent Test**: Solicitar recuperação em `"Esqueci minha senha"` verificando confirmação segura, simular `/reset-password#error=access_denied&error_code=otp_expired` para validar o estado de link expirado com atalho `"Solicitar novo link"`, e concluir troca de senha com sessão de recuperação válida mantendo os dados isolados intactos.

### Implementation for User Story 3

- [X] T016 [P] [US3] Criar componente dedicado de redefinição de senha em `flexi-train-reports/src/components/ResetPassword.tsx` utilizando React Hook Form + Zod (`resetPasswordSchema`: senha >= 6 caracteres e confirmação idêntica), tratamento de erros de link expirado/inválido via `parseAuthRedirectError` com ação direta `"Solicitar novo link"`, e submissão via `updateAccountPassword` (depende de T002, T007, T008)
- [X] T017 [US3] Adicionar modo `forgot` ("Esqueci minha senha") com `forgotPasswordSchema`, `requestPasswordReset`, confirmação segura em `pt-BR` e suporte a `initialMode` / `initialBannerError` para redirecionamento de link expirado em `flexi-train-reports/src/components/Login.tsx` (depende de T015)
- [X] T018 [US3] Integrar rota `/reset-password` e prioridade do gatekeeper para `isPasswordRecovery` ou `pathname === "/reset-password"` antes do bloqueio padrão de login em `flexi-train-reports/src/App.tsx`, permitindo transição de retorno para `Login` no modo `forgot` (depende de T013, T016, T017)

**Checkpoint**: Todas as três histórias de usuário (`US1`, `US2`, `US3`) estão completas e testáveis de forma independente.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Verificação transversal de tipagem, qualidade, testes automatizados e validação final alinhada ao guia rápido.

- [X] T019 [P] Auditar arquivos criados e modificados em `flexi-train-reports/src/` confirmando ausência do texto `"Sair (Teste)"`, ausência de `any` explícito e verificação limpa com `npx --prefix flexi-train-reports tsc --noEmit -p flexi-train-reports/tsconfig.app.json`
- [X] T020 Executar portões completos de qualidade (`npm --prefix flexi-train-reports test`, `npm --prefix flexi-train-reports run lint` e `npm --prefix flexi-train-reports run build`) garantindo zero erros ou regressões
- [X] T021 Validar cenários ponta a ponta de `specs/003-auth-account-isolation/quickstart.md` (incluindo verificação de configuração de Redirect URL `/reset-password` no Supabase Auth e status da aplicação) e atualizar checkboxes concluídos em `specs/003-auth-account-isolation/tasks.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: Sem dependências — inicia em `T001`, seguida por `T002` e `T003`.
- **Phase 2 (Foundational)**: `T004` -> `T005` (migração e verificação RLS); `T006 [P]` independente; `T007 [P]` depende de `T002`; `T008` depende de `T002` e `T007`. **BLOQUEIA** `US1`, `US2` e `US3`.
- **Phase 3 (`US1` - P1)**: `T009`, `T010`, `T011`, `T012` podem rodar em paralelo após `Phase 2`; `T013` consolida em `App.tsx`; `T014` valida RLS cruzado no banco ao vivo.
- **Phase 4 (`US2` - P2)**: `T015` depende de `T002` e `T007` (pode ser implementada em paralelo às tarefas finais de `US1` se não tocar nos mesmos arquivos).
- **Phase 5 (`US3` - P3)**: `T016` depende de `T002`, `T007`, `T008`; `T017` estende `Login.tsx` após `T015`; `T018` integra em `App.tsx` após `T013`, `T016`, `T017`.
- **Phase 6 (Polish)**: `T019`–`T021` após todas as histórias desejadas.

### User Story Dependencies

- **User Story 1 (P1)**: Depende apenas da conclusão da **Phase 2**.
- **User Story 2 (P2)**: Depende da **Phase 2** (compartilha apenas a conclusão de `T002`/`T007`).
- **User Story 3 (P3)**: Depende da **Phase 2**, estende `Login.tsx` (`T015`) e integra em `App.tsx` (`T013`).

### Parallel Opportunities

- Na **Phase 2**: `T004` (SQL), `T006` (`types.ts`) e `T007` (`apiAuth.ts` após `T002`) atuam em arquivos distintos e podem ocorrer em paralelo.
- Na **Phase 3 (`US1`)**: `T009` (`apiAlunos.ts`), `T010` (`Settings.tsx`), `T011` (`WorkoutParser.tsx` / `WorkoutParserModel.tsx`) e `T012` (`Sidebar.tsx`) são 100% paralelizáveis por tocarem arquivos diferentes.
- Entre **US1 e US3**: `T016` (`ResetPassword.tsx` novo) pode ser criado em paralelo às tarefas de `US1` após a **Phase 2**.

---

## Parallel Example: User Story 1 (`US1`)

```powershell
# Executar em paralelo após concluir Phase 2 (T004–T008):
# - T009: flexi-train-reports/src/services/apiAlunos.ts
# - T010: flexi-train-reports/src/components/Settings.tsx
# - T011: flexi-train-reports/src/components/WorkoutParser.tsx & WorkoutParserModel.tsx
# - T012: flexi-train-reports/src/components/Sidebar.tsx
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Concluir **Phase 1** (`T001`–`T003`) e **Phase 2** (`T004`–`T008`).
2. Concluir **Phase 3 (`US1`: `T009`–`T014`)**.
3. **STOP & VALIDATE**: Confirmar que contas distintas já não compartilham dados no banco nem no cache do navegador antes mesmo dos novos fluxos da tela de login.

### Incremental Delivery

1. **Setup + Foundational** → Isolamento estrutural pronto.
2. **US1 (P1)** → Correção imediata do vazamento entre contas, escopo de cache/storage e visibilidade da conta ativa.
3. **US2 (P2)** → Tela de login ganha fluxo completo de **"Criar conta"** único por e-mail.
4. **US3 (P3)** → Fluxos **"Esqueci minha senha"** e **`/reset-password`** operacionais com tratamento de link expirado.
5. **Polish (`T019`–`T021`)** → Auditoria de tipos, testes, lint, build e validação ponta a ponta.

---

## Notes

- Tarefas `[P]` atuam em arquivos separados sem dependência de edição simultânea.
- Nunca utilizar `auth.role()` ou `user_metadata` em políticas RLS do banco (apenas `(select auth.uid())` + `TO authenticated`).
- `T015` (`US2`) e `T017` (`US3`) alteram `Login.tsx` sequencialmente para evitar conflito no mesmo arquivo.
- `T013` (`US1`) e `T018` (`US3`) alteram `App.tsx` sequencialmente para evitar conflito no mesmo arquivo.
