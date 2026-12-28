# Implementation Plan: Acesso do Aluno com Check-in de Treino e Cronômetro Flutuante na Sessão ao Vivo

**Branch**: `015-student-login-checkin-and-floating-timer` | **Date**: 2026-12-28 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/015-student-login-checkin-and-floating-timer/spec.md`

## Summary

Implementar duas entregas de alto impacto em uma única feature enxuta e segura:
1. **Acesso do Aluno com Login & Senha (Opção A) + Treino do Dia editável + Check-in atômico**: tabela `public.student_accounts`, Edge Function `manage-student-auth` (criação com `email_confirm: true`, troca de senha e bloqueio/reativação via Admin API server-side), 3 RPCs `SECURITY DEFINER` whitelisted (`get_my_account_role`, `get_student_today_workspace`, `submit_student_workout_checkin`), isolamento estrito de rotas por papel (`StudentAppShell` vs painel do personal), cálculo 100% compartilhado com `workoutParserModel.ts`, rascunho local anti-perda e badge `Check-in do Aluno` no painel do personal — **sem alterar nenhuma das 12 tabelas existentes** e **sem contaminar modelos compartilhados**.
2. **Cronômetro e Descanso Flutuante em `/session` no celular**: extração de `SessionTimerProvider` com contextos separados (*State* vs *Actions* para zero re-renders no `Textarea` do Parser), `SessionFloatingTimerBar` acionada via `IntersectionObserver` com recolhimento em 1 toque e `pb-28` de segurança, botão rápido **Descanso** acoplado ao Parser/Checklist e compactação responsiva do `HeartRateBluetoothCard` desconectado no mobile.

## Technical Context

**Language/Version**: TypeScript 5.8, React 18, SQL (PostgreSQL 15+ no Supabase), Deno (Edge Function `manage-student-auth`)  
**Primary Dependencies**: Vite 5, Tailwind CSS 3.4, shadcn/ui + Radix UI, TanStack Query 5, Lucide Icons, Supabase JS v2 (**zero novas dependências npm**)  
**Storage**: Supabase PostgreSQL (`FitTracker Pro`, ref `efjqymevcxgsyuewftsd`) + `localStorage` escopado por `authUserId` para rascunho de check-in do aluno  
**Testing**: Vitest 2.1.9 (lógica pura em `src/lib/__tests__/`)  
**Target Platform**: Web responsiva (Desktop + Mobile Chrome/Safari, HTTPS)  
**Project Type**: Aplicação web SPA + Supabase Edge Function + migração SQL idempotente  
**Performance Goals**: Zero lag/re-render no `Textarea` do Parser durante o tick de `250ms` do cronômetro; recálculo instantâneo de volume no check-in do aluno  
**Constraints**: Zero alterações nas 12 tabelas existentes, zero segredos no bundle front-end, zero `SELECT/INSERT` direto de alunos em tabelas privadas do personal, compatibilidade total com `strictNullChecks: false` e ESLint zero erros  
**Scale/Scope**: 1 nova tabela, 3 RPCs `SECURITY DEFINER`, 1 Edge Function, 1 módulo puro + testes Vitest, 2 serviços, 5 componentes novos e ajustes pontuais em 7 arquivos existentes

## Constitution Check

*GATE: Checked pre-design and re-verified post-design against FitTracker Constitution v1.0.0.*

- **Princípio I (Integridade do Domínio)**: **PASS** — `studentCheckin.ts` reutiliza diretamente `parseWorkoutTextModel` e `parseEffectiveReps` (`0%` de divergência); `submit_student_workout_checkin` recalcula todos os totais no servidor e grava atomicamente em transação única sem alterar `workout_templates`.
- **Princípio II (Segurança, Autenticação e Zero Segredos)**: **PASS** — `SUPABASE_SERVICE_ROLE_KEY` fica apenas no runtime server-side da Edge Function; papéis validados via banco (`student_accounts`) e `app_metadata` (nunca `user_metadata`); zero policies permissivas para alunos em tabelas do personal.
- **Princípio III (Arquitetura em Camadas e Tipagem)**: **PASS** — lógica pura em `src/lib/studentCheckin.ts`, acesso remoto em `src/services/`, estado via TanStack Query, tipos atualizados em `src/integrations/supabase/types.ts`, zero `any` em código novo.
- **Princípio IV (Confiabilidade e Resiliência)**: **PASS** — rascunho local preserva ajustes em caso de queda de rede ou reload; WhatsApp permanece opcional; link público `/portal/:token` segue independente.
- **Princípio V (Qualidade Verificável e Testes)**: **PASS** — suíte Vitest dedicada em `src/lib/__tests__/studentCheckin.test.ts` + portões `test`, `lint`, `tsc` e `build`.
- **Princípio VI (Foco no Escopo e Simplicidade)**: **PASS** — zero novas dependências npm, foco estrito em treino de força e usabilidade mobile na academia.

## Project Structure

### Documentation (this feature)

```text
specs/015-student-login-checkin-and-floating-timer/
├── spec.md                                           # Especificação funcional (aprovada)
├── checklists/
│   └── requirements.md                               # Validação 16/16 PASS
├── plan.md                                           # Este plano técnico
├── research.md                                       # Decisões arquiteturais (D1–D7)
├── data-model.md                                     # Tabela student_accounts, RPCs e entidades
├── quickstart.md                                     # Guia de validação ponta a ponta
└── contracts/
    └── student-checkin-and-timer-contracts.md        # Contratos HTTP, RPC, libs e Context
```

### Source Code (repository root)

```text
flexi-train-reports/
├── supabase/
│   ├── migrations/
│   │   └── 20261229120000_student_accounts_and_checkin.sql   # [NEW] student_accounts + 3 RPCs SECURITY DEFINER
│   └── functions/
│       └── manage-student-auth/
│           └── index.ts                                      # [NEW] Edge Function Opção A (create/reset_password/set_active)
└── src/
    ├── integrations/supabase/
    │   └── types.ts                                          # [MOD] student_accounts + 3 RPCs
    ├── lib/
    │   ├── studentCheckin.ts                                 # [NEW] helpers puros (cálculo, sugestão, rascunho, WhatsApp, badge)
    │   └── __tests__/
    │       └── studentCheckin.test.ts                        # [NEW] testes Vitest
    ├── services/
    │   ├── apiStudentAccess.ts                               # [NEW] chamadas do personal à Edge Function + getStudentAccount
    │   └── apiStudentPortalApp.ts                            # [NEW] chamadas do aluno às RPCs (role/workspace/checkin)
    ├── hooks/
    │   └── useAuth.tsx                                       # [MOD] expor accountRole (trainer | student) e isAccountActive
    ├── components/
    │   ├── App.tsx                                           # [MOD] roteamento por papel (StudentAppShell vs painel personal)
    │   ├── StudentDetails.tsx                                # [MOD] montar StudentAccessCard
    │   ├── WorkoutHistory.tsx                                # [MOD] badge "Check-in do Aluno" quando aplicável
    │   ├── Dashboard.tsx                                     # [MOD] badge "Check-in do Aluno" nas últimas sessões
    │   ├── student-analytics/
    │   │   └── SessionHistorySection.tsx                     # [MOD] badge "Check-in do Aluno" na ficha do aluno
    │   ├── student-app/
    │   │   ├── StudentAccessCard.tsx                         # [NEW] card de gestão de login/senha (Opção A) na ficha do aluno
    │   │   ├── StudentAppShell.tsx                           # [NEW] app exclusivo mobile-first do aluno (Hoje + Histórico + Sair)
    │   │   └── StudentCheckinExerciseCard.tsx                # [NEW] controles táteis (-/+ carga, reps, séries, checkbox)
    │   ├── WorkoutSession.tsx                                # [MOD] SessionTimerProvider + IntersectionObserver + pb-28
    │   └── session/
    │       ├── SessionTimerContext.tsx                       # [NEW] contextos separados State vs Actions
    │       ├── SessionTimerCard.tsx                          # [MOD] consumir SessionTimerStateContext
    │       ├── SessionFloatingTimerBar.tsx                   # [NEW] barra flutuante compacta recolhível
    │       ├── SessionParserSection.tsx                      # [MOD] botão rápido Descanso via SessionTimerActionsContext
    │       └── HeartRateBluetoothCard.tsx                    # [MOD] modo compacto recolhível no mobile quando desconectado
```

**Structure Decision**: Mantém a arquitetura em camadas já adotada no FitTracker (`supabase/migrations` + `supabase/functions` + `src/lib` + `src/services` + `src/hooks` + `src/components`).

## Complexity Tracking

> Nenhuma violação à Constituição v1.0.0. Registro informativo das únicas 2 adições de infraestrutura:

| Componente | Por que é necessário | Alternativa mais simples rejeitada porque |
|---|---|---|
| 1 Edge Function (`manage-student-auth`) | Única forma segura de criar/redefinir senha de alunos (Opção A) sem expor `service_role` e sem derrubar a sessão do personal | `signUp` client-side encerraria a sessão do personal e exigiria confirmação por e-mail |
| 3 RPCs `SECURITY DEFINER` | Permite leitura mínima e check-in atômico vinculado ao `trainer_user_id` sem abrir policies RLS das tabelas privadas para alunos | Policies diretas exporiam dados internos/financeiros e não fariam transação atômica multi-tabela |
