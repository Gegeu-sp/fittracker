# Research: Ciclo 3 — Gestão Completa do Personal

**Feature**: `014-cycle3-personal-management`  
**Date**: 2026-12-28

Todas as decisões abaixo respeitam a Constituição FitTracker v1.0.0, **zero novas dependências npm**, **zero alterações nas 7 tabelas existentes** e boas práticas Postgres/Supabase (`supabase-postgres-best-practices`).

## 1. Migração SQL Idempotente Única (5 Novas Tabelas)

- **Decision**: Criar uma única migração SQL idempotente (`flexi-train-reports/supabase/migrations/20261228120000_cycle3_personal_management.sql`) provisionando 5 tabelas dedicadas com `ON DELETE CASCADE` em `public.alunos(id)`:
  1. `public.student_assessments` (`F2` — avaliações físicas e medidas).
  2. `public.scheduled_sessions` (`F3` — agenda e controle de presença/faltas).
  3. `public.student_plans` (`F5` — plano comercial contratado pelo aluno).
  4. `public.student_payments` (`F5` — mensalidades e lançamentos financeiros).
  5. `public.student_share_links` (`F6` — token revogável do portal somente-leitura).
  Todas com índices explícitos em FKs e colunas de RLS (`user_id`, `aluno_id`, datas/competência/status) e políticas `TO authenticated` usando `(select auth.uid()) = user_id` + checagem de propriedade dos registros pais (`alunos` e `student_plans`).
- **Rationale**: Mantém 100% de integridade referencial nativa (excluir um aluno limpa automaticamente todos os seus registros de avaliação, agenda, financeiro e link público sem deixar órfãos), protege os dados dos Ciclos 1 e 2 e mantém performance previsível em RLS.
- **Alternatives considered**:
  - *Guardar avaliações, agenda ou financeiro em `app_settings`*: descartada — inviabiliza consultas filtradas, FKs com `ON DELETE CASCADE` e constraints anti-duplicidade.

## 2. Bucket Privado de Fotos de Avaliação (`F2`)

- **Decision**: Provisionar o bucket `assessment-photos` com `public = false` na mesma migração idempotente, replicando o padrão seguro já validado em `avatars`:
  - Caminhos isolados por `{user_id}/{aluno_id}/{assessment_id}/{lado}.jpg|png|webp`.
  - Políticas `storage.objects` (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) exclusivamente `TO authenticated` com `bucket_id = 'assessment-photos' AND (storage.foldername(name))[1] = (select auth.uid())::text`.
  - Exibição exclusiva ao professor autenticado via URL assinada temporária (`createSignedUrl(..., 3600)`).
  - **Nunca** incluído no portal público do aluno.
- **Rationale**: Garante privacidade estrita de imagens corporais sem depender de servidor intermediário e impede descoberta ou acesso não autorizado mesmo que alguém adivinhe um nome de arquivo.
- **Alternatives considered**:
  - *Bucket público com UUID aleatório*: descartada — exporia imagens sensíveis na internet para qualquer pessoa com a URL.

## 3. Valores Monetários em Centavos Inteiros e Anti-Duplicidade (`F5`)

- **Decision**: Armazenar valores financeiros como `valor_centavos INTEGER NOT NULL CHECK (valor_centavos >= 0)` (ex.: `R$ 250,00` → `25000`) e impor índice único parcial no Postgres:
  ```sql
  CREATE UNIQUE INDEX IF NOT EXISTS idx_student_payments_unique_plan_competencia
    ON public.student_payments (aluno_id, competencia)
    WHERE plan_id IS NOT NULL AND status <> 'cancelado';
  ```
  O helper `computeDueDateForMonth(yearMonth, dueDay)` ajusta automaticamente dias `29–31` ao último dia válido de meses curtos (ex.: fevereiro → `28` ou `29`).
- **Rationale**: Zero erros de arredondamento de ponto flutuante (`0.1 + 0.2`) e proteção real contra cobranças duplicadas mesmo com cliques rápidos ou duas abas abertas.
- **Alternatives considered**:
  - *`NUMERIC` ou `FLOAT` + validação apenas no cliente*: descartada — risco de race condition na geração em lote mensal.

## 4. Portal Público via RPC `SECURITY DEFINER` (Sem Abrir RLS para `anon`) (`F6`)

- **Decision**: Manter **100% das tabelas fechadas para `anon`** e criar a função:
  `public.get_public_student_portal(p_token TEXT) RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp`
  com `REVOKE ALL ON FUNCTION public.get_public_student_portal(TEXT) FROM PUBLIC;` e `GRANT EXECUTE ON FUNCTION public.get_public_student_portal(TEXT) TO anon, authenticated;`.
  - Valida `p_token` com `is_active = true` e tamanho mínimo; retorna `NULL` quando inválido, inexistente, desativado ou regenerado (revogação instantânea).
  - Retorna JSONB **estritamente whitelisted**:
    - `student`: `{ nome, objetivo }` (sem `email`, `telefone`, `whatsapp`, `foto_url`).
    - `trainer`: dados públicos de `app_settings` (`key = 'trainer_profile_v1'`): `{ displayName, cref, instagram, signatureQuote }`.
    - `activePlan`: divisões da Ficha Ativa (`rotuloDivisao`, `templateNome`, `workoutText`, `totalExercicios`, `totalSeries`, `volumeTotal`).
    - `recentWorkouts`: últimos 12 treinos (`id`, `dataTreino`, `tipoTreino`, `totalExercicios`, `totalSeries`, `totalRepeticoes`, `volumeTotal`, `exercises`) — **sem** `observacoes` internas sensíveis.
    - `stats`: `{ sessionsLast30d, totalSessions }`.
    - `latestAssessment`: **apenas** quando `show_assessment_summary = true` (`dataAvaliacao`, `pesoKg`, `alturaCm`, `imc`, `percentualGordura`, sem fotos e sem observações).
    - **Zero** dados de `student_plans` ou `student_payments`.
- **Rationale**: Superfície mínima de exposição (zero políticas `SELECT TO anon` em tabelas privadas), conformidade estrita com `supabase-postgres-best-practices` (`SET search_path = public, pg_temp` e projeção explícita).
- **Alternatives considered**:
  - *Criar políticas RLS `TO anon` nas tabelas*: descartada — amplia superfície de ataque e expõe schema/colunas sensíveis via PostgREST/GraphQL.

## 5. Rota Pública `/portal/:token` Antes do Gatekeeper

- **Decision**: Detectar `window.location.pathname.match(/^\/portal\/([^/]+)\/?$/)` em `App.tsx` **antes** do bloqueio `if (!session)` (mesmo padrão seguro já usado para `/reset-password`), renderizando `<PublicStudentPortalPage token={token} />` sem Sidebar/Header e sem exigir sessão autenticada.
- **Rationale**: Permite que qualquer aluno abra o link no celular ou navegador anônimo sem redirecionamento para login nem interferência no estado de autenticação do professor.
- **Alternatives considered**:
  - *Colocar `/portal/:token` dentro de `<Routes>` autenticado*: descartada — bloquearia alunos não logados na tela de login.

## 6. Navegação Enxuta

- **Decision**: Adicionar apenas **2 novos itens** na Sidebar:
  - **Agenda** (`/schedule`, ícone `CalendarDays`)
  - **Financeiro** (`/finance`, ícone `Wallet`)
  E integrar:
  - **Avaliação Física** como nova aba em `StudentDetails.tsx`
  - **Plano Comercial** e **Portal do Aluno** como cards compactos em `StudentDetails.tsx`
  - **"Quem treina hoje"** no `Dashboard.tsx` (com atalho 1-clique para `/session`) e em destaque na `Agenda`.
- **Rationale**: Mantém a barra lateral limpa e agrupa dados individuais do aluno em `/students/:id`.
