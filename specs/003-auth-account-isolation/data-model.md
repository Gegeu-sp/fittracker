# Modelo de Dados e Isolamento: Cadastro, Recuperação de Senha e Isolamento de Contas

**Feature**: `003-auth-account-isolation` | **Data**: 2026-12-15 | **Spec**: [spec.md](./spec.md)

## 1. Alterações no Esquema PostgreSQL (`public`)

Todas as 5 tabelas utilizadas pelo aplicativo web (`alunos`, `workouts`, `exercises`, `exercise_sets`, `app_settings`) passam a possuir propriedade explícita vinculada a `auth.users(id)` com preenchimento automático via `DEFAULT auth.uid()` e exclusão em cascata.

| Tabela | Coluna Adicionada | Tipo / Restrições | Índice(s) Criado(s) | Mudança Adicional |
|---|---|---|---|---|
| `public.alunos` | `user_id` | `UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE` | `idx_alunos_user_id (user_id)` | RLS habilitado; políticas legadas removidas |
| `public.workouts` | `user_id` | `UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE` | `idx_workouts_user_id (user_id)`, `idx_workouts_user_data (user_id, data_treino DESC)` | RLS habilitado; políticas legadas removidas |
| `public.exercises` | `user_id` | `UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE` | `idx_exercises_user_id (user_id)` | RLS habilitado; políticas legadas removidas |
| `public.exercise_sets` | `user_id` | `UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE` | `idx_exercise_sets_user_id (user_id)` | RLS habilitado; políticas legadas removidas |
| `public.app_settings` | `user_id` | `UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE` | `idx_app_settings_user_id (user_id)` | Remover `UNIQUE (key)` (`app_settings_key_key`); adicionar `UNIQUE (user_id, key)` |

### Estratégia de Backfill dos Dados Legados

1. Adicionar `user_id` inicialmente permitindo `NULL` com `DEFAULT auth.uid()` e FK `ON DELETE CASCADE`.
2. Selecionar o usuário proprietário original (`SELECT id FROM auth.users ORDER BY created_at ASC LIMIT 1` — `3483931a-577f-4f6b-8a0f-7eb333c28c06` no ambiente remoto atual) e preencher todas as linhas com `user_id IS NULL`.
3. Se não houver nenhuma linha restante com `user_id IS NULL`, aplicar `ALTER TABLE ... ALTER COLUMN user_id SET NOT NULL` nas 5 tabelas (garantindo compatibilidade tanto no banco de produção quanto em bancos vazios).

---

## 2. Matriz Completa de Row Level Security (RLS)

Todas as políticas usam **`TO authenticated`** (nunca `{public}` e nunca `auth.role()`) e o padrão **`(select auth.uid()) = user_id`** para avaliação eficiente por `InitPlan`.

| Tabela | `SELECT` | `INSERT` (`WITH CHECK`) | `UPDATE` (`USING` / `WITH CHECK`) | `DELETE` (`USING`) |
|---|---|---|---|---|
| `public.alunos` | `(select auth.uid()) = user_id` | `(select auth.uid()) = user_id` | `USING ((select auth.uid()) = user_id)` / `WITH CHECK ((select auth.uid()) = user_id)` | `(select auth.uid()) = user_id` |
| `public.workouts` | `(select auth.uid()) = user_id` | `(select auth.uid()) = user_id AND EXISTS (SELECT 1 FROM public.alunos a WHERE a.id = aluno_id AND a.user_id = (select auth.uid()))` | `USING`: `(select auth.uid()) = user_id` / `WITH CHECK`: mesmo predicado do `INSERT` | `(select auth.uid()) = user_id` |
| `public.exercises` | `(select auth.uid()) = user_id` | `(select auth.uid()) = user_id AND EXISTS (SELECT 1 FROM public.workouts w WHERE w.id = workout_id AND w.user_id = (select auth.uid()))` | `USING`: `(select auth.uid()) = user_id` / `WITH CHECK`: mesmo predicado do `INSERT` | `(select auth.uid()) = user_id` |
| `public.exercise_sets` | `(select auth.uid()) = user_id` | `(select auth.uid()) = user_id AND EXISTS (SELECT 1 FROM public.exercises e WHERE e.id = exercise_id AND e.user_id = (select auth.uid()))` | `USING`: `(select auth.uid()) = user_id` / `WITH CHECK`: mesmo predicado do `INSERT` | `(select auth.uid()) = user_id` |
| `public.app_settings` | `(select auth.uid()) = user_id` | `(select auth.uid()) = user_id` | `USING ((select auth.uid()) = user_id)` / `WITH CHECK ((select auth.uid()) = user_id)` | `(select auth.uid()) = user_id` |

### Garantias de Segurança Aplicadas

- **Sem uso de `user_metadata` para autorização**: apenas o identificador imutável `auth.uid()` na coluna `user_id` define propriedade.
- **Integridade hierárquica na origem**: mesmo se um usuário autenticado forjar um `aluno_id`, `workout_id` ou `exercise_id` pertencente a outro profissional, a checagem `EXISTS` no `WITH CHECK` rejeita `INSERT` e `UPDATE` no Postgres.
- **`UPDATE` com `USING` + `WITH CHECK`**: impede reatribuição de `user_id` para outra conta.

---

## 3. Configuração do Storage (`avatars`)

Provisionamento do bucket `avatars` como privado e políticas restritas por prefixo de pasta `{user_id}/...` em `storage.objects`:

| Configuração / Política | Regra |
|---|---|
| Bucket `avatars` | `id = 'avatars'`, `name = 'avatars'`, `public = false` |
| `SELECT` (`TO authenticated`) | `bucket_id = 'avatars' AND (storage.foldername(name))[1] = (select auth.uid())::text` |
| `INSERT` (`TO authenticated`) | `WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = (select auth.uid())::text)` |
| `UPDATE` (`TO authenticated`) | `USING` e `WITH CHECK` com `bucket_id = 'avatars' AND (storage.foldername(name))[1] = (select auth.uid())::text` (obrigatório para suporte a `upsert`) |
| `DELETE` (`TO authenticated`) | `USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = (select auth.uid())::text)` |

---

## 4. Modelo de Estado de Autenticação, Sessão e Validação (Frontend)

### Tipos de Domínio (`src/lib/authValidation.ts`)

- **`AuthViewMode`**: `'login' | 'signup' | 'forgot'`
- **`UserIdentity`**:
  - `id: string` (`user.id`)
  - `email: string` (e-mail autenticado)
  - `displayName: string` (`user.user_metadata?.full_name` normalizado com fallback para a parte local do e-mail ou `"Personal"`)
- **`RecoveryLinkError`**:
  - `hasError: boolean`
  - `code: string | null` (ex.: `'otp_expired'`, `'access_denied'`)
  - `message: string` (mensagem amigável em pt-BR)
- **`AuthState`** (exposto por `useAuth`):
  - `session: Session | null`
  - `user: User | null`
  - `identity: UserIdentity | null`
  - `loading: boolean`
  - `isPasswordRecovery: boolean`

### Regras de Validação (`FR-002`, `FR-005`, `FR-006`, `FR-014`)

- **E-mail**: sempre normalizado com `normalizeEmail(email)` (`trim().toLowerCase()`) e validado como e-mail válido antes do envio.
- **Nome completo (Cadastro)**: obrigatório, mínimo de 2 caracteres após `trim()`.
- **Senha (Cadastro e Redefinição)**: mínimo de 6 caracteres.
- **Confirmação de senha**: deve coincidir exatamente com `password` (`"As senhas não coincidem"`).

### Diagrama de Transições de Sessão e Isolamento de Cache

```text
[Inicialização (loading=true)]
   |
   +--> getSession() sem sessão (e sem rota /reset-password)
   |       --> [Tela Login: login | signup | forgot]
   |             |-- login sucesso ------------------> [App Autenticado (User X)]
   |             |-- signup (sem confirmação prévia)-> [App Autenticado (User Novo, 0 dados)]
   |             |-- signup (confirmação pendente) --> [Banner: Confirme seu e-mail]
   |             '-- forgot -------------------------> [Confirmação segura de envio]
   |
   +--> Rota /reset-password OU evento PASSWORD_RECOVERY
   |       |-- Link com erro/expirado ou sem sessão -> [ResetPassword: Estado Link Inválido + atalho "Solicitar novo link"]
   |       '-- Sessão de recuperação válida ---------> [ResetPassword: Formulário Nova Senha -> updateUser -> App Autenticado]
   |
   '--> [App Autenticado (User A)]
           |-- signOut() ou mudança user.id (A -> B) ou SIGNED_OUT
           '--> queryClient.clear() + clearUserScopedClientState() --> [Login ou App Autenticado (User B)]
```
