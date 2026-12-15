# Guia de Validação Rápida: Cadastro, Recuperação de Senha e Isolamento de Contas

**Feature**: `003-auth-account-isolation` | **Data**: 2026-12-15 | **Plano**: [plan.md](./plan.md)

## Pré-requisitos

1. Dependências instaladas em `flexi-train-reports/` (`npm install`) e arquivo `.env` configurado com `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
2. Acesso ao projeto Supabase `FitTracker Pro` (`efjqymevcxgsyuewftsd`) para aplicar a migração descrita em [data-model.md](./data-model.md) e [contracts/auth-and-isolation-contracts.md](./contracts/auth-and-isolation-contracts.md).
3. Configuração de Redirect URLs no painel do Supabase Auth (*Authentication → URL Configuration*):
   - **Site URL**: `https://fittracker-eta.vercel.app`
   - **Redirect URLs**: incluir `https://fittracker-eta.vercel.app/reset-password`, `http://localhost:8080/reset-password` e `http://localhost:5173/reset-password`.

---

## 1. Portões Automatizados (Frontend e Testes Unitários)

Executar a partir da raiz do repositório:

```powershell
npm --prefix flexi-train-reports test
npm --prefix flexi-train-reports run lint
npm --prefix flexi-train-reports run build
```

**Resultados esperados**:
- `vitest run`: todos os testes anteriores somados aos novos testes unitários de `authValidation` (normalização de e-mail, schemas de login/cadastro/esqueci/redefinição, tradução de erros pt-BR, parser de erro em links expirados, identidade do usuário e escopo/limpeza de storage local) passando sem falhas.
- `eslint .`: 0 erros.
- `vite build`: bundle gerado sem erros.

---

## 2. Verificação de Banco de Dados, RLS e Storage (Supabase)

Após aplicar a migração SQL no projeto `efjqymevcxgsyuewftsd`, validar via SQL Editor ou ferramenta MCP `execute_sql`:

1. Confirmar `rowsecurity = true` em `alunos`, `workouts`, `exercises`, `exercise_sets` e `app_settings` (consultando `pg_tables`).
2. Confirmar que nenhuma política antiga `USING (true)` permanece em `pg_policies` para essas 5 tabelas e que todas exigem `TO authenticated`.
3. Confirmar que o bucket `avatars` existe com `public = false` e possui as 4 políticas (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) restritas por `(storage.foldername(name))[1] = (select auth.uid())::text`.
4. Executar `get_advisors` (`security` e `performance`) no projeto Supabase e confirmar ausência de alertas críticos nas tabelas isoladas.
5. **Teste cruzado de isolamento em transação SQL simulada**:
   - Simular JWT do usuário A (`argeurodrigues25@gmail.com`) via `SET LOCAL role = authenticated` + `SET LOCAL request.jwt.claim.sub` e confirmar visibilidade dos dados legados migrados.
   - Simular JWT do usuário B (ou segundo UUID existente) e confirmar `0` linhas visíveis em `alunos`, `workouts`, `exercises`, `exercise_sets` e `app_settings`, além de bloqueio ao tentar inserir um treino apontando para um `aluno_id` do usuário A.

---

## 3. Validação End-to-End na Interface (Checklist SC-001 a SC-006)

1. **Cadastro de Nova Conta (`User Story 2` / `SC-002`, `SC-003`)**:
   - Abrir a tela de login → clicar em **Criar conta**.
   - Testar validação local (e-mail inválido, senha com menos de 6 caracteres, confirmação divergente) e confirmar mensagens em Português.
   - Tentar cadastrar o e-mail de uma conta já existente (`argeurodrigues25@gmail.com`) e confirmar recusa clara sem vincular ou exibir dados dessa conta.
   - Criar uma conta nova válida e verificar que o primeiro acesso inicia com **0 alunos**, **0 treinos** e métricas zeradas (`Dashboard`, `Alunos`, `Histórico`, `Relatórios`, `Sessão de Treino`).
2. **Isolamento Cruzado & Acesso Direto (`User Story 1` / `SC-001`, `SC-005`)**:
   - Na Conta Nova, criar um aluno de teste e verificar que apenas ela o visualiza.
   - Fazer logout clicando em **Sair** (confirmar ausência do rótulo provisório `"Sair (Teste)"` — `SC-006`), entrar na Conta Original e verificar que os dados estão intactos e o aluno da Conta Nova **não** aparece.
   - Copiar a URL `/students/<id_do_aluno_da_outra_conta>` e acessá-la estando logado na outra conta: confirmar que a página exibe `"Aluno não encontrado"` sem expor dados ou erro bruto.
   - Confirmar que a barra lateral e o cabeçalho mobile exibem claramente nome/e-mail da conta atualmente conectada (`FR-012`) e que nenhuma lista ou preferência de WhatsApp da conta anterior persiste após a troca.
3. **Recuperação de Senha (`User Story 3` / `SC-004`)**:
   - Clicar em **Esqueci minha senha**, enviar e-mail válido e verificar feedback seguro de envio.
   - Abrir `/reset-password#error=access_denied&error_code=otp_expired` para simular link expirado: confirmar aviso amigável e botão funcional para solicitar novo link.
   - Abrir o link válido recebido no e-mail (`/reset-password`), definir nova senha + confirmação e confirmar login posterior mantendo os dados isolados da mesma conta.
