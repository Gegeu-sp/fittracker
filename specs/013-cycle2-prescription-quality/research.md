# Research: Ciclo 2 — Qualidade Técnica de Prescrição e Identidade Profissional

**Feature**: `013-cycle2-prescription-quality`  
**Date**: 2026-12-23

Todas as decisões abaixo respeitam a Constituição FitTracker v1.0.0, **zero novas dependências npm**, isolamento estrito por `user_id` e boas práticas Postgres/Supabase (`supabase-postgres-best-practices`).

## 1. Estratégia de Persistência: `app_settings` vs. Migração SQL Idempotente

- **Decision**: Adotar uma **arquitetura híbrida** equilibrando simplicidade, integridade referencial e escalabilidade para o Ciclo 3:
  1. **Reutilizar `public.app_settings` (sem migração)** — que já possui `user_id`, `UNIQUE (user_id, key)` e RLS estrita `TO authenticated` usando `(select auth.uid()) = user_id` desde `20261215120000_auth_account_isolation_rls.sql` — para duas chaves JSON pequenas e lidas/gravadas como unidade única:
     - `key = 'trainer_profile_v1'` (`M5` — Perfil Profissional e preferências: `< 1 KB` por professor).
     - `key = 'exercise_catalog_v1'` (`F4` — exercícios personalizados, overrides de grupo muscular e mapa de aliases: `< 20 KB` por professor, mesclado em memória com a base estática de ~70 exercícios em português para resolução síncrona `O(1)` nos gráficos e no autocompletar).
  2. **Criar 2 tabelas relacionais dedicadas em 1 migração SQL idempotente** (`flexi-train-reports/supabase/migrations/20261223120000_cycle2_templates_and_active_plans.sql`) para `F1`:
     - `public.workout_templates` (modelos reutilizáveis de treino por professor).
     - `public.student_active_plans` (sequência ordenada de divisões vinculadas a cada aluno com `FOREIGN KEY (aluno_id) REFERENCES public.alunos(id) ON DELETE CASCADE` e `FOREIGN KEY (template_id) REFERENCES public.workout_templates(id) ON DELETE CASCADE`).
- **Rationale**:
  - `student_active_plans` exige **integridade referencial nativa (`ON DELETE CASCADE`)**: ao excluir um aluno ou um modelo, seus vínculos somem automaticamente sem deixar registros órfãos nem exigir varredura manual em JSON, e **nenhum treino histórico em `workouts` é afetado**.
  - `workout_templates` cresce indefinidamente por professor e suporta CRUD individual por linha sem risco de sobrescrita concorrente (lost update) em um único JSON gigante.
  - Já `trainer_profile_v1` e `exercise_catalog_v1` são configurações por conta com baixa cardinalidade e leitura síncrona `O(1)`, exatamente o caso ideal para `app_settings`.
  - A migração segue todas as regras de `supabase-postgres-best-practices`: `IF NOT EXISTS`, índices explícitos em todas as FKs e colunas de RLS (`user_id`, `aluno_id`, `template_id`), políticas `TO authenticated` usando `(select auth.uid()) = user_id` e checagem de propriedade dos registros pais (`alunos` e `workout_templates`) no `INSERT`/`UPDATE`.
  - Além disso, deixa a base relacional limpa e pronta para o Ciclo 3 (`F6` — Portal do Aluno).
- **Alternatives considered**:
  - *Armazenar tudo (`F1`, `F4` e `M5`) em `app_settings`*: descartada — não garante integridade referencial para fichas ativas ligadas a `alunos`, exige limpeza manual ao excluir alunos/modelos e aumenta risco de conflito de escrita.
  - *Criar 4–5 tabelas dedicadas (incluindo `trainer_profiles`, `exercise_catalog`, `exercise_aliases`)*: descartada — excesso de complexidade (YAGNI) e joins desnecessários para configurações pequenas lidas em memória junto com o seed estático.

## 2. Rotação da Ficha Ativa (`F1`)

- **Decision**: Implementar função pura `suggestNextPlanDivision(activePlans, studentWorkouts)` em `src/lib/workoutTemplates.ts`:
  - Ordena `activePlans` por `ordem` ascendente e `studentWorkouts` por `data_treino` desc (`created_at` desc no desempate).
  - Normaliza (trim, lowercase, sem acentos) o `tipo_treino` do treino mais recente e compara contra `rotulo_divisao`, `template.categoria` e `template.nome` de cada item da ficha ativa.
  - Se encontrar correspondência no índice `i`, sugere `(i + 1) % activePlans.length`.
  - Se o aluno nunca treinou ou não houver correspondência, sugere o índice `0` (primeira divisão da sequência).
- **Rationale**: Funciona 100% sobre o campo existente `workouts.tipo_treino`, sem obrigar nenhuma alteração na tabela `workouts` nem no fluxo de salvamento.
- **Alternatives considered**:
  - *Adicionar coluna `template_id` em `workouts`*: descartada — alteraria tabela histórica existente sem ganho proporcional frente à correspondência por rótulo normalizado.

## 3. Catálogo de Exercícios, Validação Anti-Ciclo e Consolidação Retroativa (`F4`)

- **Decision**:
  - Criar seed estático `DEFAULT_EXERCISE_CATALOG` (~70 exercícios de musculação em português cobrindo `Peito`, `Costas`, `Quadríceps`, `Posterior`, `Ombros`, `Braços`, `Panturrilha`, `Core`) com `primaryGroup` e `secondaryGroups`.
  - Em `src/lib/exerciseCatalog.ts`, fornecer:
    - `mergeExerciseCatalog(overrides)`: une seed estático + exercícios customizados + overrides de grupo muscular + aliases em um `ResolvedExerciseCatalog` indexado por chave normalizada (sem acento/caixa/pontuação final).
    - `validateAliasAddition(catalog, targetCanonicalName, rawAlias)`: bloqueia alias vazio, autorreferência, duplicidade em outro exercício canônico e ciclos (A → B → A).
    - `resolveExerciseCanonical(rawName, catalog)`: retorna `{ canonicalName, normalizedKey, primaryGroup, secondaryGroups, matchedByCatalog }` com fallback seguro para `classifyMuscleGroup(rawName)` quando não está no catálogo.
  - Injetar `catalog?: ResolvedExerciseCatalog` como parâmetro **opcional e retrocompatível** em `computeStudentAnalytics`, `computeStudentMonthlyReport` e `findLastExerciseExecutionMap`.
  - Implementar componente reutilizável `ExerciseAutocompleteBar.tsx` posicionado sob o `<Textarea>` em `WorkoutInputPanel.tsx` e `SessionParserSection.tsx`: analisa a linha onde o cursor está; quando não vazia e não correspondente a uma linha de série (`\dx...`), mostra até 6 chips clicáveis (buscando nome canônico e aliases) que substituem apenas a linha atual mantendo o foco no texto.
- **Rationale**: Consolida retroativamente todas as análises (1RM, Pareto, PRs, última sessão e **Volume por Grupo Muscular**) apenas em tempo de leitura — **zero alteração ou risco sobre registros antigos em `exercises`**.
- **Alternatives considered**:
  - *Atualizar nomes antigos em massa via `UPDATE public.exercises`*: descartada — operação destrutiva/irreversível que viola a garantia de preservação dos treinos históricos.
  - *Popover flutuante complexo com posicionamento de caret no `<textarea>`*: descartada — frágil em mobile/touch e propenso a bugs de scroll; barra fixa de sugestões clicáveis logo abaixo do `<Textarea>` é rápida, acessível e 100% responsiva.

## 4. Navegação Unificada na Sidebar

- **Decision**: Adicionar **1 único novo item** na Sidebar (`Modelos & Catálogo` → `/templates`, ícone `BookOpen`), contendo 2 abas internas: **Modelos de Treino** e **Catálogo de Exercícios**.
- **Rationale**: Evita poluir o menu lateral (especialmente em mobile e no modo colapsado) e mantém gestão de prescrição reunida em um só lugar.
- **Alternatives considered**:
  - *Adicionar 2 itens separados (`/templates` e `/exercises`)*: descartada — infla a Sidebar desnecessariamente.

## 5. Perfil Profissional e Status Real da Evolution API (`M5`)

- **Decision**:
  - Formulário em `Settings.tsx` validado com **React Hook Form + Zod** (conforme Princípio III da Constituição), persistido em `public.app_settings` (`key = 'trainer_profile_v1'`) via `apiAppSettings.ts` e exposto pelo hook `useTrainerProfile` (`TanStack Query`, chave `["trainer-profile"]`, com cache local de fallback caso offline).
  - Aplicar automaticamente nome profissional, CREF, Instagram e frase/assinatura (omitindo qualquer campo vazio) em `WorkoutCardPreview.tsx`, `WorkoutParser.tsx` (texto compartilhável), `StudentMonthlyReport.tsx` (impressão/PDF e texto) e `WorkoutReports.tsx` (impressão/PDF).
  - Aplicar `defaultRestSeconds` (`5–3600`, padrão `60`) em `WorkoutSession.tsx` **somente** quando não existe rascunho ativo (`!loadSessionDraft(userId)`), preservando integralmente sessões em andamento.
  - Estender `src/services/apiWhatsapp.ts` com `getInstanceStatus(name)` (`GET /instance/connectionState/{name}` → mapeado para `"connected" | "connecting" | "disconnected" | "error"`) e `logoutInstance(name)` (`DELETE /instance/logout/{name}`), mantendo tratamento gracioso offline e total independência do compartilhamento rápido via `wa.me`.
- **Rationale**: Entrega identidade profissional completa para uso comercial, sem novas dependências e sem acoplar o núcleo da aplicação ao servidor externo opcional.
- **Alternatives considered**:
  - *Usar apenas `localStorage` para o perfil do professor*: descartada — perderia CREF/assinatura quando o professor acessa em outro dispositivo.
