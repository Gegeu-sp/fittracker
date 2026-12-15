# Pesquisa Técnica e Decisões Arquiteturais: Cadastro, Recuperação de Senha e Isolamento de Contas

**Feature**: `003-auth-account-isolation` | **Data**: 2026-12-15 | **Spec**: [spec.md](./spec.md)

## D1 — Diagnóstico da Causa Raiz do Vazamento Entre Contas

**Decision**: Tratar o sintoma ("independente de qualquer login sempre cai na mesma conta") como uma falha combinada em três camadas: esquema/RLS no Supabase PostgreSQL, estado em cache no cliente e ausência de identificação do usuário logado.

**Rationale**:
A inspeção direta do projeto Supabase (`efjqymevcxgsyuewftsd`, PostgreSQL 17.6) e do código-fonte em `flexi-train-reports/src/` confirmou quatro problemas concretos:
1. Nenhuma tabela principal usada pelo aplicativo (`public.alunos`, `public.workouts`, `public.exercises`, `public.exercise_sets`, `public.app_settings`) possui coluna `user_id`.
2. O Row Level Security (`rowsecurity`) está **desabilitado (`false`)** em `alunos`, `workouts`, `exercises` e `exercise_sets`, e as políticas existentes nas 5 tabelas são todas permissivas (`USING (true)` / `WITH CHECK (true)` para `{public}`), expondo globalmente todos os registros (11 alunos, 22 treinos, 132 exercícios, 276 séries, 1 configuração) para qualquer usuário autenticado em `auth.users` (já existem 2 usuários: `3483931a-577f-4f6b-8a0f-7eb333c28c06` criado em 2026-01-21 e `b87f6a56-e2d1-479e-807d-23489964e833` criado em 2026-12-11).
3. No frontend, `queryClient` é uma instância singleton criada fora do ciclo da sessão em `src/App.tsx`, mantendo os dados em memória (`staleTime: 5 min`) quando há troca de conta ou sign-out sem `queryClient.clear()`.
4. `Settings.tsx`, `WorkoutParser.tsx` e `WorkoutParserModel.tsx` compartilham a chave global `whatsapp_instance_name` no `localStorage`, além de a UI autenticada não exibir qual conta está conectada (somada ao rótulo provisório `"Sair (Teste)"`).

**Alternatives considered**:
- *Filtrar por `user_id` apenas nas queries do frontend*: rejeitado, pois viola o Princípio II da Constituição e permite acesso direto via PostgREST/DevTools/URL direta (IDOR / BOLA).
- *Usar esquemas separados (multi-schema) por usuário*: rejeitado por complexidade operacional excessiva e incompatibilidade com `supabase-js` PostgREST tipado padrão.

---

## D2 — Estratégia de Isolamento no Banco de Dados (`user_id` + RLS Estrito)

**Decision**: Adicionar `user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE` em `alunos`, `workouts`, `exercises`, `exercise_sets` e `app_settings`; habilitar RLS nas cinco tabelas; remover todas as políticas legadas permissivas; criar políticas explícitas por comando (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) para a role `authenticated` usando `(select auth.uid()) = user_id`, com verificação de propriedade na tabela pai via `EXISTS` para tabelas filhas (`workouts`, `exercises`, `exercise_sets`).

**Rationale**:
- **`TO authenticated` + `(select auth.uid()) = user_id`**: segue as melhores práticas de segurança e performance do Supabase (evita `auth.role()`, impede que `anon` leia ou escreva, e o wrapper `(select auth.uid())` permite ao planejador Postgres avaliar via `InitPlan` em vez de reavaliar linha a linha).
- **Verificação de hierarquia via `EXISTS` em `INSERT`/`UPDATE`**: em `workouts`, garante que `aluno_id` pertence ao mesmo `(select auth.uid())`; em `exercises`, garante que `workout_id` pertence ao mesmo usuário; em `exercise_sets`, garante que `exercise_id` pertence ao mesmo usuário. Isso bloqueia vinculação cruzada de filhos a registros de outra conta mesmo se um atacante enviar um `aluno_id` ou `workout_id` válido de outro treinador.
- **`UPDATE` com `USING` e `WITH CHECK`**: impede que um usuário transfira uma linha alterando `user_id` para o UUID de outro usuário.
- **Unicidade de `app_settings`**: substituir `CONSTRAINT app_settings_key_key UNIQUE (key)` por `UNIQUE (user_id, key)` para que múltiplos treinadores possam armazenar configurações próprias (ex.: `whatsapp_instance_name`) sem colisão de chave única.
- **Índices**: criar índices B-tree `idx_<table>_user_id` nas 5 tabelas e índice composto `(user_id, data_treino DESC)` em `workouts` para manter latência baixa com RLS ativo.
- **Zero alterações obrigatórias em assinaturas de `apiAlunos.ts` e `apiWorkouts.ts`**: como `DEFAULT auth.uid()` preenche `user_id` no Postgres para sessões autenticadas, o contrato existente dos serviços continua compatível enquanto o banco garante o isolamento e a atualização de `types.ts` reflete a nova coluna.

**Alternatives considered**:
- *Colocar `user_id` apenas em `alunos` e derivar RLS nas filhas apenas por `JOIN`*: rejeitado em favor de `user_id` desnormalizado + `EXISTS` em escrita, garantindo planos `SELECT` diretos O(log n) com índice local em cada tabela sem `JOIN`s em cascata de 3 níveis em `exercise_sets`.

---

## D3 — Backfill Seguro e Idempotente de Dados Legados

**Decision**: Antes de aplicar `SET NOT NULL` em `user_id`, executar backfill idempotente atribuindo todas as linhas legadas (`WHERE user_id IS NULL`) à primeira conta cadastrada no projeto (`SELECT id FROM auth.users ORDER BY created_at ASC LIMIT 1` — no ambiente atual, `argeurodrigues25@gmail.com`, ID `3483931a-577f-4f6b-8a0f-7eb333c28c06`), aplicando `SET NOT NULL` condicionalmente apenas se não restarem valores nulos (compatível com bancos locais vazios sem usuários).

**Rationale**:
- Atende ao critério da especificação (*Assumptions* e *Edge Cases*): os dados históricos reais do treinador original (11 alunos, 22 treinos, 132 exercícios, 276 séries, 1 setting) permanecem preservados exclusivamente para a conta criadora (`argeurodrigues25@gmail.com`), enquanto a segunda conta existente (`argeu77@hotmail.com`) e todas as contas futuras passam a enxergar ambiente zerado (0 alunos, 0 treinos).
- Tornar a migração condicional (`IF EXISTS (SELECT 1 FROM auth.users)` + `DO $$` checando nulos) garante que a migração SQL seja 100% idempotente e executável também em bancos de teste/desenvolvimento limpos.

**Alternatives considered**:
- *Deixar `user_id` nullable ou atribuir a `auth.uid()` na primeira leitura*: rejeitado por abrir janela de exposição e dificultar o endurecimento de RLS.
- *Descartar os 11 alunos e 22 treinos legados*: rejeitado pois destruiria dados reais de produção da conta original.

---

## D4 — Isolamento do Storage de Avatares (`avatars`)

**Decision**: Provisionar o bucket `avatars` como **privado (`public = false`)**, remover qualquer política pública legada em `storage.objects` e aplicar políticas explícitas `SELECT`, `INSERT`, `UPDATE` e `DELETE` para `TO authenticated` exigindo `bucket_id = 'avatars' AND (storage.foldername(name))[1] = (select auth.uid())::text`.

**Rationale**:
- A consulta ao banco remoto revelou que o bucket `avatars` e suas políticas ainda não foram criados na instância ativa, embora `flexi-train-reports/supabase/migrations/storage_policy.sql` exista no repositório com políticas `USING (true)` marcadas como temporárias.
- Exigir o primeiro segmento do caminho igual a `(select auth.uid())::text` (`{user_id}/{filename}`) garante que um treinador nunca leia, sobrescreva ou apague arquivos de alunos de outro treinador.
- Incluir explicitamente `INSERT`, `SELECT` e `UPDATE` atende ao requisito de `upsert` do Supabase Storage (sem `SELECT` e `UPDATE`, substituições falham silenciosamente).
- Caso o aplicativo passe a exibir avatares vindos do bucket privado no futuro, deverá usar Signed URLs de curta duração; URLs externas já cadastradas em `foto_url` permanecem isoladas por linha na tabela `alunos` via RLS e validadas por `safeAvatarSrc()`.

**Alternatives considered**:
- *Manter bucket `avatars` como `public = true`*: rejeitado porque URLs públicas previsíveis ou listagens no bucket exporiam fotos de alunos entre contas diferentes.

---

## D5 — Fluxos de Cadastro e Recuperação de Senha (Supabase Auth)

**Decision**: Encapsular todas as operações de autenticação em `src/services/apiAuth.ts` e toda validação pura/formatação em `src/lib/authValidation.ts`, utilizando React Hook Form + Zod nos componentes `Login.tsx` (3 modos: `login`, `signup`, `forgot`) e `ResetPassword.tsx` (rota `/reset-password` e evento `PASSWORD_RECOVERY`).

**Rationale**:
- **Cadastro único sem vínculo**: `signUpWithEmail` normaliza o e-mail (`trim().toLowerCase()`), envia `options.data.full_name` em `user_metadata` exclusivamente para exibição na interface (nunca para decisões de autorização, respeitando o checklist de segurança Supabase) e trata a resposta ofuscada do Supabase quando o e-mail já existe (`data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0`), retornando erro claro em Português `"Este e-mail já está cadastrado. Faça login ou recupere sua senha."` sem vincular nem expor a conta existente (`FR-003`).
- **Confirmação de e-mail flexível (`FR-004`)**: se `data.session` vier preenchida (confirmação automática desligada), o usuário entra imediatamente em seu painel vazio; se `data.session` for `null` (confirmação por e-mail ativa no Supabase), exibe instruções claras para confirmar a caixa de entrada antes de entrar.
- **Recuperação de senha (`FR-005`..`FR-007`)**: `requestPasswordReset` chama `supabase.auth.resetPasswordForEmail(normalizedEmail, { redirectTo: `${window.location.origin}/reset-password` })`, sempre retornando feedback seguro em Português sem revelar se o e-mail existe na base.
- **Tratamento de retorno e link expirado/inválido**: `parseAuthRedirectError` inspeciona `window.location.search` e `window.location.hash` procurando `error` / `error_code` (ex.: `otp_expired`, `access_denied`) quando o usuário acessa `/reset-password` ou `/`. Se houver erro no link ou ausência de sessão de recuperação em `/reset-password`, exibe mensagem clara em Português com botão direto para solicitar novo link de recuperação. Quando `PASSWORD_RECOVERY` está ativo (via `onAuthStateChange` ou sessão de recuperação na rota `/reset-password`), renderiza `ResetPassword.tsx` exigindo nova senha (>= 6 caracteres) + confirmação idêntica, chama `supabase.auth.updateUser({ password })` e limpa a URL / redireciona para o sistema autenticado mantendo os dados da conta intactos.
- **Configuração externa necessária**: documentar em `quickstart.md` a necessidade de manter `https://fittracker-eta.vercel.app/**` (incluindo `/reset-password`) e `http://localhost:*/**` configurados em *Authentication → URL Configuration → Redirect URLs* no painel Supabase para que os links enviados por e-mail funcionem em produção e desenvolvimento.

**Alternatives considered**:
- *Criar tabela `public.profiles` adicional*: rejeitado por YAGNI nesta entrega, já que o único atributo de perfil além de `email` e `id` é o nome de exibição (`full_name`) armazenado em `auth.users.raw_user_meta_data` e lido apenas para UI.
- *Usar OTP de 6 dígitos dentro do modal sem rota `/reset-password`*: rejeitado porque o fluxo padrão de e-mail do Supabase Auth utiliza link de redirecionamento (`redirectTo`), que precisa de suporte direto à rota `/reset-password` (já compatível com o rewrite SPA do `vercel.json`).

---

## D6 — Isolamento de Sessão, Cache TanStack Query, `localStorage` e UX de Conta Ativa

**Decision**: Criar `src/hooks/useAuth.tsx` (`AuthProvider` + `useAuth`) envolvendo a árvore autenticada em `App.tsx`, monitorando `previousUserId` em `onAuthStateChange`, limpando `queryClient.clear()` e chaves transientes do `localStorage` a cada troca de usuário ou `SIGNED_OUT`, escopando chaves persistentes do `localStorage` por `user.id` e exibindo a conta ativa na `Sidebar.tsx` (e cabeçalho mobile) com botão de logout `"Sair"`.

**Rationale**:
- **Zero vazamento em memória (`FR-011`)**: limpar `queryClient.clear()` assim que `user?.id` muda ou se torna `null` impede que dados em cache de React Query (`['students']`, `['workouts']`, `['student', id]`, `['student-workouts', id]`) da Conta A apareçam brevemente ou persistam para a Conta B.
- **Isolamento de preferências locais**: substituir `"whatsapp_instance_name"` por `getScopedStorageKey(user.id, "whatsapp_instance_name")` (`fittracker:<user_id>:whatsapp_instance_name`) em `Settings.tsx`, `WorkoutParser.tsx` e `WorkoutParserModel.tsx`, além de remover a chave legada não escopada ao deslogar.
- **Bloqueio limpo de URL direta (`FR-009` / User Story 1)**: alterar `getAlunoById` em `src/services/apiAlunos.ts` de `.single()` para `.maybeSingle()`, de modo que acessar `/students/:id` de outra conta retorne `null` graciosamente (exibindo `"Aluno não encontrado"` em `StudentDetails.tsx`) sem disparar erro `PGRST116` no console ou na tela.
- **Visibilidade da conta conectada & Princípio VI (`FR-012`, `FR-013`)**: exibir nome e e-mail do profissional logado no cabeçalho/rodapé da `Sidebar.tsx` (com comportamento responsivo no modo colapsado por ícone e no cabeçalho mobile) e remover o rótulo provisório `"Sair (Teste)"` em `App.tsx`, substituindo por `"Sair"` acionando `signOut()` do `useAuth`.

**Alternatives considered**:
- *Forçar `window.location.reload()` em toda troca de auth*: rejeitado porque interrompe toasts/feedback de confirmação e não limpa por si só chaves compartilhadas no `localStorage`.

---

## D7 — Tabelas Auxiliares Fora do Escopo Imediato

**Decision**: Documentar que as tabelas auxiliares presentes no banco remoto (`calendar_tokens`, `received_messages`, `whatsapp_outbox`, `workout_approval_actions`, `workout_generation_requests`, `workout_generation_versions`), que não são referenciadas pelo código de `flexi-train-reports/src/`, permanecem inalteradas nesta entrega para não quebrar integrações externas/n8n/webhooks possivelmente ativas, registrando recomendação de endurecimento dedicado em especificação futura.

**Rationale**:
O inventário do banco remoto identificou essas 6 tabelas sem referências no frontend atual (`flexi-train-reports/src/`). Alterar políticas RLS dessas tabelas sem conhecer os consumidores externos (webhooks/Edge Functions) poderia causar regressões fora do escopo do aplicativo web. Isolar integralmente as 5 tabelas utilizadas pelo FitTracker (`alunos`, `workouts`, `exercises`, `exercise_sets`, `app_settings`) e o bucket `avatars` resolve 100% do problema no aplicativo mantendo segurança operacional.

**Alternatives considered**:
- *Bloquear imediatamente todas as 6 tabelas auxiliares sem mapear seus consumidores*: rejeitado por risco de interromper fluxos externos não cobertos por esta spec.
