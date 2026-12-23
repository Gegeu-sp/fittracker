# Implementation Plan: Ciclo 2 — Qualidade Técnica de Prescrição e Identidade Profissional

**Branch**: `013-cycle2-prescription-quality` | **Date**: 2026-12-23 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/013-cycle2-prescription-quality/spec.md`

## Summary

Entregar o **Ciclo 2 (`F1` + `F4` + `M5`)** com **estratégia híbrida de persistência** (sem alterar nenhuma das 5 tabelas históricas existentes e sem novas dependências npm):
- **`app_settings` existente** (já isolado por `(select auth.uid()) = user_id` e `UNIQUE (user_id, key)`) para:
  - `trainer_profile_v1` (`M5` — nome, CREF, Instagram, assinatura e descanso padrão `5–3600s`).
  - `exercise_catalog_v1` (`F4` — exercícios personalizados, overrides de grupo muscular e aliases anti-duplicidade/anti-ciclo mesclados com base estática de ~70 exercícios em português).
- **1 migração SQL idempotente** (`20261223120000_cycle2_templates_and_active_plans.sql`) criando `public.workout_templates` e `public.student_active_plans` (`F1` — integridade referencial nativa `ON DELETE CASCADE` para fichas ativas A/B/C com rotação sugerida e carregamento em 1 clique no Parser/Sessão).
- **Unificação retroativa apenas na leitura**: análises (1RM, Pareto, PRs, última sessão e **Volume por Grupo Muscular**) recebem o catálogo opcional sem alterar nenhum registro em `exercises`.

## Technical Context

**Language/Version**: TypeScript 5.8 (React 18, Vite 5)  
**Primary Dependencies**: TanStack Query 5, React Hook Form + Zod, shadcn/ui + Radix UI, Tailwind CSS 3.4, Lucide Icons, Recharts, Supabase JS v2 (**zero novas dependências**)  
**Storage**: PostgreSQL/Supabase (`public.app_settings` reutilizado + 2 novas tabelas `public.workout_templates` e `public.student_active_plans` com RLS estrita em migração idempotente)  
**Testing**: Vitest (suítes unitárias em `flexi-train-reports/src/lib/__tests__/`)  
**Target Platform**: Web responsiva (Desktop e Mobile)  
**Project Type**: Aplicação web SPA em `flexi-train-reports/`  
**Performance Goals**: Resolução de catálogo/aliases `O(1)` em memória; sugestões de autocompletar instantâneas ao digitar  
**Constraints**: Zero alteração nas 5 tabelas legadas, atualização obrigatória de `src/integrations/supabase/types.ts`, isolamento estrito por `user_id`, zero segredos no código  
**Scale/Scope**: 1 migração SQL idempotente, 3 novos módulos puros + 3 suítes Vitest, 2 novos serviços, 2 novos hooks, 1 nova rota `/templates`, integrações pontuais em `Sidebar`, `StudentDetails`, `LoadDistributionSection`, `WorkoutParser`, `WorkoutInputPanel`, `WorkoutCardPreview`, `WorkoutSession`, `SessionParserSection`, `StudentMonthlyReport`, `WorkoutReports` e `Settings`

## Constitution Check

*GATE: Avaliado antes da Phase 0 e reavaliado pós-design.*

| Princípio | Status | Verificação |
|---|---|---|
| **I. Integridade do Domínio de Treinos e Dados** | **PASS** | Totais de modelos reutilizam `parseWorkoutTextModel`; padronização por aliases consolida apenas na leitura sem modificar treinos históricos; `ON DELETE CASCADE` apenas nos vínculos de ficha ativa (zero registros órfãos). |
| **II. Segurança, Autenticação e Zero Segredos** | **PASS** | Novas tabelas usam RLS `TO authenticated` com `(select auth.uid()) = user_id` e verificação de propriedade dos pais (`alunos`/`workout_templates`); nenhum segredo adicionado. |
| **III. Arquitetura em Camadas e Tipagem Estrita** | **PASS** | Lógica pura em `src/lib/`, acesso Supabase/Evolution em `src/services/`, cache remoto em hooks `TanStack Query`, formulário de Perfil Profissional com **React Hook Form + Zod**, `types.ts` atualizado com as novas tabelas. |
| **IV. Confiabilidade e Resiliência de Integrações** | **PASS** | Status/logout da Evolution API permanecem opcionais e com fallback gracioso; perfil e catálogo funcionam mesmo offline com defaults seguros. |
| **V. Qualidade Verificável e Testes Automatizados** | **PASS** | Novas suítes Vitest para `exerciseCatalog`, `workoutTemplates` e `trainerProfile`, além dos portões `test`, `lint`, `tsc --noEmit` e `build`. |
| **VI. Foco no Escopo e Simplicidade (YAGNI)** | **PASS** | Decisão híbrida evita tabelas supérfluas para JSON pequeno, zero novas dependências npm, e 1 único novo item na Sidebar (`/templates` com 2 abas). |

*Re-check pós-design (Phase 1)*: **PASS** — migração idempotente e atualização de `types.ts` atendem integralmente à seção *Persistência e Migrações* da Constituição.

## Project Structure

### Documentation (this feature)

```text
specs/013-cycle2-prescription-quality/
├── spec.md
├── checklists/
│   └── requirements.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
└── contracts/
    └── cycle2-contracts.md
```

### Source Code (`flexi-train-reports/`)

```text
flexi-train-reports/
├── supabase/migrations/
│   └── 20261223120000_cycle2_templates_and_active_plans.sql   # NOVO (F1)
└── src/
    ├── integrations/supabase/types.ts                         # EXT (novas tabelas)
    ├── App.tsx                                                # EXT (rota /templates)
    ├── lib/
    │   ├── exerciseCatalog.ts                                 # NOVO (F4)
    │   ├── workoutTemplates.ts                                # NOVO (F1)
    │   ├── trainerProfile.ts                                  # NOVO (M5)
    │   ├── studentAnalytics.ts                                # EXT (catalog? opcional)
    │   ├── monthlyReportExport.ts                             # EXT (catalog? opcional)
    │   ├── sessionLiveHelpers.ts                              # EXT (catalog? opcional)
    │   ├── workoutCardTheme.ts                                # EXT (trainerName?/trainerCref?)
    │   └── __tests__/
    │       ├── exerciseCatalog.test.ts                        # NOVO
    │       ├── workoutTemplates.test.ts                       # NOVO
    │       └── trainerProfile.test.ts                         # NOVO
    ├── services/
    │   ├── apiAppSettings.ts                                  # NOVO (M5/F4)
    │   ├── apiTemplates.ts                                    # NOVO (F1)
    │   └── apiWhatsapp.ts                                     # EXT (status/logout)
    ├── hooks/
    │   ├── useTrainerProfile.ts                               # NOVO (M5)
    │   └── useExerciseCatalog.ts                              # NOVO (F4)
    └── components/
        ├── Sidebar.tsx                                        # EXT (1 item: Modelos & Catálogo)
        ├── TemplatesAndCatalogPage.tsx                        # NOVO (/templates: abas Modelos & Catálogo)
        ├── templates/
        │   ├── WorkoutTemplatesTab.tsx                        # NOVO (CRUD + ações Parser/Sessão)
        │   ├── ExerciseCatalogTab.tsx                         # NOVO (base, custom, aliases, filtro)
        │   └── StudentActivePlanCard.tsx                      # NOVO (Ficha Ativa A/B/C no aluno)
        ├── parser/
        │   ├── ExerciseAutocompleteBar.tsx                    # NOVO (F4 — sugestões clicáveis)
        │   ├── WorkoutInputPanel.tsx                          # EXT (autocompletar)
        │   └── WorkoutCardPreview.tsx                         # EXT (nome/CREF/assinatura)
        ├── session/
        │   └── SessionParserSection.tsx                       # EXT (autocompletar + catálogo)
        ├── student-analytics/
        │   └── LoadDistributionSection.tsx                    # EXT (Volume por Grupo Muscular)
        ├── StudentDetails.tsx                                 # EXT (StudentActivePlanCard + catalog)
        ├── StudentMonthlyReport.tsx                           # EXT (catalog + perfil no PDF/texto)
        ├── WorkoutReports.tsx                                 # EXT (perfil no PDF)
        ├── WorkoutParser.tsx                                  # EXT (prefillTemplate + perfil)
        ├── WorkoutSession.tsx                                 # EXT (prefillTemplate + defaultRestSeconds)
        └── Settings.tsx                                       # EXT (Perfil Profissional + status WhatsApp)
```

**Structure Decision**: Mantida a arquitetura em camadas (`lib/`, `services/`, `hooks/`, `components/`) com 1 migração SQL idempotente apenas onde integridade referencial relacional agrega valor real (`workout_templates` + `student_active_plans`).

## Complexity Tracking

> Sem violações constitucionais — nenhuma justificativa adicional necessária.
