# Contratos de Interface e Migração: Cadastro, Recuperação de Senha e Isolamento de Contas

**Feature**: `003-auth-account-isolation` | **Data**: 2026-12-15 | **Spec**: [spec.md](./spec.md)

## 1. Contrato de Lógica Pura (`flexi-train-reports/src/lib/authValidation.ts`)

Módulo puro, determinístico e testável via Vitest sem dependência de rede ou componentes React.

```ts
export type AuthViewMode = "login" | "signup" | "forgot";

export interface UserIdentity {
  id: string;
  email: string;
  displayName: string;
}

export interface RecoveryLinkError {
  hasError: boolean;
  code: string | null;
  message: string;
}
```

### Funções e Schemas Exportados

- `normalizeEmail(email: string): string`
  - Retorna `email.trim().toLowerCase()`.
- `loginSchema`, `signUpSchema`, `forgotPasswordSchema`, `resetPasswordSchema` (Zod):
  - Validação integral em Português (`pt-BR`): e-mail obrigatório/válido, nome >= 2 caracteres no cadastro, senha >= 6 caracteres no cadastro/redefinição, `confirmPassword === password`.
- `translateAuthError(error: { message?: string; code?: string; status?: number } | unknown, context?: AuthViewMode | "reset"): string`
  - Traduz mensagens conhecidas do provedor de autenticação para pt-BR claro:
    - Credenciais inválidas (`Invalid login credentials`) → `"E-mail ou senha incorretos."`
    - E-mail não confirmado (`Email not confirmed`) → `"Confirme seu e-mail antes de acessar o sistema."`
    - Usuário já registrado (`User already registered` / duplicado) → `"Este e-mail já está cadastrado. Faça login ou recupere sua senha."`
    - Limite de taxa (`rate limit` / status `429`) → `"Muitas tentativas seguidas. Aguarde alguns instantes e tente novamente."`
    - Senha fraca / curta → `"A senha deve ter pelo menos 6 caracteres."`
    - Nova senha igual à anterior (`same_password`) → `"A nova senha deve ser diferente da senha atual."`
    - Falha de rede (`Failed to fetch` / `NetworkError`) → `"Falha de conexão. Verifique sua internet e tente novamente."`
    - Fallback seguro em pt-BR sem expor detalhes técnicos sensíveis.
- `getUserDisplayIdentity(user: Pick<User, "id" | "email" | "user_metadata"> | null | undefined): UserIdentity | null`
  - Extrai `displayName` de `user.user_metadata?.full_name` (ou fallback para `email.split("@")[0]` / `"Personal"`), garantindo retorno determinístico para exibição em `Sidebar` e cabeçalho mobile.
- `parseAuthRedirectError(search: string, hash: string): RecoveryLinkError`
  - Lê query string e hash fragment (removendo `#` inicial) procurando `error` e `error_code`.
  - Para `otp_expired` ou `access_denied` (ou qualquer erro presente), retorna `{ hasError: true, code, message }` em pt-BR orientando solicitar novo link.
- `getScopedStorageKey(userId: string, key: string): string`
  - Retorna `fittracker:${userId}:${key}`.
- `clearTransientAuthStorage(storage?: Pick<Storage, "removeItem">): void`
  - Remove chaves legadas compartilhadas (`whatsapp_instance_name`, `supabase_offline`, `supabase_connection_status`) na saída ou troca de conta para evitar vazamento entre sessões no mesmo navegador.

---

## 2. Contrato de Serviço de Autenticação (`flexi-train-reports/src/services/apiAuth.ts`)

Todo acesso direto a `supabase.auth.*` nas telas passa por este módulo.

```ts
export interface SignUpInput {
  fullName: string;
  email: string;
  password: string;
}

export interface SignUpResult {
  user: User | null;
  session: Session | null;
  requiresEmailConfirmation: boolean;
}
```

### Operações

- `signInWithEmail(email: string, password: string): Promise<Session | null>`
  - Normaliza o e-mail com `normalizeEmail` e chama `supabase.auth.signInWithPassword`.
  - Em caso de erro, lança `Error(translateAuthError(error, "login"))`.
- `signUpWithEmail(input: SignUpInput): Promise<SignUpResult>`
  - Normaliza o e-mail com `normalizeEmail`.
  - Chama `supabase.auth.signUp({ email, password, options: { data: { full_name: input.fullName.trim() }, emailRedirectTo: `${window.location.origin}/` } })`.
  - **Detecção de e-mail duplicado**: se `!error` e `data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0`, lança erro explícito `"Este e-mail já está cadastrado. Faça login ou recupere sua senha."` (`FR-003`), sem vincular nem autenticar na conta existente.
  - Retorna `{ user: data.user, session: data.session, requiresEmailConfirmation: Boolean(data.user && !data.session) }`.
- `requestPasswordReset(email: string): Promise<void>`
  - Normaliza o e-mail e chama `supabase.auth.resetPasswordForEmail(normalizedEmail, { redirectTo: `${window.location.origin}/reset-password` })`.
  - Lança erro traduzido apenas para falhas reais de rede ou rate limit; mantém confirmação segura em Português.
- `updateAccountPassword(newPassword: string): Promise<void>`
  - Chama `supabase.auth.updateUser({ password: newPassword })`.
  - Em caso de erro, lança `Error(translateAuthError(error, "reset"))`.
- `signOutAccount(): Promise<void>`
  - Chama `supabase.auth.signOut()`, lançando erro traduzido se falhar.

---

## 3. Contrato do Hook de Sessão e Isolamento (`flexi-train-reports/src/hooks/useAuth.tsx`)

- `<AuthProvider>` envolve a aplicação dentro de `<QueryClientProvider>`.
- Assina `supabase.auth.getSession()` e `supabase.auth.onAuthStateChange((event, nextSession) => ...)`.
- Mantém `previousUserIdRef`:
  - Sempre que `event === "SIGNED_OUT"` ou `previousUserId && nextUserId !== previousUserId` ou `!nextUserId && previousUserId`, executa `queryClient.clear()` e `clearTransientAuthStorage()`.
- Atualiza `isPasswordRecovery`:
  - `true` quando `event === "PASSWORD_RECOVERY"`.
  - Resetado via `clearPasswordRecovery()` após conclusão da redefinição ou retorno ao login.
- Expõe via `useAuth()`:
  - `{ session, user, identity, loading, isPasswordRecovery, clearPasswordRecovery, signOut }`.

---

## 4. Ajustes em Serviços e Armazenamento Local Existentes

- `flexi-train-reports/src/services/apiAlunos.ts`:
  - `getAlunoById(id)`: substituir `.single()` por `.maybeSingle()`, retornando `null` quando não existir registro visível sob o RLS do usuário atual (em vez de lançar erro `PGRST116`).
- Escopo por usuário no `localStorage`:
  - `Settings.tsx`, `WorkoutParser.tsx` e `WorkoutParserModel.tsx` leem/gravam `whatsapp_instance_name` via `getScopedStorageKey(user.id, "whatsapp_instance_name")` em vez da chave global `"whatsapp_instance_name"`.

---

## 5. Contratos de Interface (UI)

### `Login.tsx` (`flexi-train-reports/src/components/Login.tsx`)

- Aceita opcionalmente `initialMode?: AuthViewMode` e `initialBannerError?: string | null` (útil quando o usuário retorna de link inválido para `/`).
- Modos navegáveis sem recarregar a página:
  1. **`login` ("Entrar")**: campos `E-mail` e `Senha`, link `"Esqueci minha senha"` e alternância `"Criar conta"`.
  2. **`signup` ("Criar conta")**: campos `Nome completo`, `E-mail`, `Senha` e `Confirmar senha`, validação React Hook Form + Zod, estado pós-cadastro com feedback claro (entrada imediata na conta vazia ou painel de confirmação pendente de e-mail com botão `"Voltar para o login"`).
  3. **`forgot` ("Esqueci minha senha")**: campo `E-mail`, envio de recuperação, mensagem segura de verificação da caixa de entrada e botão `"Voltar para o login"`.

### `ResetPassword.tsx` (`flexi-train-reports/src/components/ResetPassword.tsx`)

- Renderizada pelo gatekeeper em `App.tsx` sempre que `isPasswordRecovery === true` OU o pathname atual for `/reset-password`.
- Estados:
  1. **Carregando**: enquanto `useAuth().loading` ainda valida a sessão do link.
  2. **Link inválido ou expirado**: se `parseAuthRedirectError(search, hash).hasError` ou `!session`, exibe aviso amigável em Português + botão `"Solicitar novo link"` (direciona para o modo `forgot` no login e limpa a URL).
  3. **Formulário de nova senha**: campos `Nova senha` (>= 6 caracteres) e `Confirmar nova senha`; ao salvar com sucesso via `updateAccountPassword`, limpa o modo de recuperação, navega para `/` e exibe toast de sucesso em Português.

### `Sidebar.tsx` & `App.tsx`

- **`Sidebar.tsx`**:
  - Exibe bloco compacto de conta conectada (`identity.displayName` + `identity.email`) acima/no rodapé da barra lateral no modo expandido e com `tooltip` informativo no modo colapsado por ícone (`group-data-[collapsible=icon]`).
- **`App.tsx`**:
  - Envolve com `<AuthProvider>` dentro de `<QueryClientProvider>`.
  - Prioriza rota/estado de recuperação (`ResetPassword`) antes da trava padrão de login quando `pathname === "/reset-password"` ou `isPasswordRecovery`.
  - No cabeçalho mobile, inclui identificação resumida ou título sem overflow.
  - Substitui `"Sair (Teste)"` por **`"Sair"`**, executando `await signOut()` (com `queryClient.clear()` e limpeza de storage transiente) antes de retornar à tela de login.

---

## 6. Contrato da Migração SQL (`flexi-train-reports/supabase/migrations/20261215120000_auth_account_isolation_rls.sql`)

- Idempotente (`ADD COLUMN IF NOT EXISTS`, `DROP POLICY IF EXISTS`, criação de índices `IF NOT EXISTS`).
- Backfill seguro atribuindo linhas legadas (`WHERE user_id IS NULL`) ao primeiro usuário em `auth.users` (`ORDER BY created_at ASC LIMIT 1`).
- Ativa RLS em `alunos`, `workouts`, `exercises`, `exercise_sets` e `app_settings`.
- Cria políticas `SELECT`/`INSERT`/`UPDATE`/`DELETE` para `TO authenticated` usando `(select auth.uid()) = user_id` e checagem `EXISTS` em cascata para tabelas filhas.
- Atualiza `app_settings` de `UNIQUE (key)` para `UNIQUE (user_id, key)`.
- Provisiona bucket privado `avatars` (`public = false`) e suas 4 políticas (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) em `storage.objects` restritas a `(storage.foldername(name))[1] = (select auth.uid())::text`.
- Acompanhada pela atualização de `flexi-train-reports/src/integrations/supabase/types.ts` (adicionando `user_id` em `Row`, `Insert`, `Update` das tabelas `alunos`, `workouts`, `exercises`, `exercise_sets`, além da tabela `app_settings`).
