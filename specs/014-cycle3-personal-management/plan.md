# Implementation Plan: Ciclo 3 — Gestão Completa do Personal

**Branch**: `014-cycle3-personal-management` | **Date**: 2026-12-28 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/014-cycle3-personal-management/spec.md`

## Summary

Entregar o **Ciclo 3 (`F2` + `F3` + `F5` + `F6`)** com **1 migração SQL idempotente**, **bucket privado de fotos** e **RPC `SECURITY DEFINER` com projeção whitelisted** para o portal público (sem abrir RLS de nenhuma tabela para `anon` e **zero novas dependências npm**):
- **`F2` (Avaliação Física)**: tabela `student_assessments` + bucket privado `assessment-photos` (`signed URLs`), cálculo de IMC, gráfico temporal, comparativo antes/depois e fotos privadas.
- **`F3` (Agenda & Presença)**: tabela `scheduled_sessions`, rota `/schedule`, aviso de conflito sem bloqueio, taxa de presença e card **"Quem treina hoje"** no `Dashboard` e na `Agenda`.
- **`F5` (Financeiro)**: tabelas `student_plans` e `student_payments` (`valor_centavos INTEGER` + índice único parcial anti-duplicidade), rota `/finance`, geração mensal segura, status automático e lembrete WhatsApp.
- **`F6` (Portal Somente-Leitura do Aluno)**: tabela `student_share_links` + função `public.get_public_student_portal(p_token TEXT)` `SECURITY DEFINER SET search_path = public, pg_temp` + rota pública `/portal/:token` antes do gatekeeper em `App.tsx`.

## Technical Context

**Language/Version**: TypeScript 5.8 (React 18, Vite 5)  
**Primary Dependencies**: TanStack Query 5, React Hook Form + Zod, shadcn/ui + Radix UI, Tailwind CSS 3.4, Lucide Icons, Recharts, Supabase JS v2 (**zero novas dependências**)  
**Storage**: PostgreSQL/Supabase (`5` novas tabelas + `1` bucket privado `assessment-photos` + `1` RPC `SECURITY DEFINER`, **zero alterações nas 7 tabelas existentes**)  
**Testing**: Vitest (4 novas suítes em `flexi-train-reports/src/lib/__tests__/`)  
**Target Platform**: Web responsiva (Desktop e Mobile, incluindo portal público mobile-first)  
**Project Type**: Aplicação web SPA em `flexi-train-reports/`  
**Performance Goals**: Índices explícitos em todas as FKs/RLS; portal público em 1 única chamada RPC  
**Constraints**: Zero exposição de dados financeiros/contatos/fotos no portal público; zero políticas `SELECT TO anon` em tabelas privadas; `types.ts` atualizado  
**Scale/Scope**: 1 migração SQL idempotente, 4 novos módulos puros + 4 suítes Vitest, 4 novos serviços, 3 novas rotas (`/schedule`, `/finance`, `/portal/:token`) e integrações em `App.tsx`, `Sidebar.tsx`, `Dashboard.tsx`, `StudentDetails.tsx` e `WorkoutSession.tsx`

## Constitution Check

*GATE: Avaliado antes da Phase 0 e reavaliado pós-design.*

| Princípio | Status | Verificação |
|---|---|---|
| **I. Integridade do Domínio de Treinos e Dados** | **PASS** | `ON DELETE CASCADE` em `alunos(id)` limpa todos os novos vínculos; zero alteração em treinos históricos; valores monetários em centavos inteiros + índice único anti-duplicidade. |
| **II. Segurança, Autenticação e Zero Segredos** | **PASS** | RLS estrita `TO authenticated` em todas as 5 novas tabelas; bucket `assessment-photos` privado com `signed URLs`; portal público exclusivamente via RPC `SECURITY DEFINER SET search_path = public, pg_temp` whitelisted (zero policies `anon` em tabelas). |
| **III. Arquitetura em Camadas e Tipagem Estrita** | **PASS** | Regras puras em `src/lib/`, acesso Supabase em `src/services/`, estado remoto em TanStack Query, `types.ts` atualizado após migração. |
| **IV. Confiabilidade e Resiliência de Integrações** | **PASS** | Lembretes financeiros e convites de portal reutilizam `whatsappShare.ts` (`wa.me`) independente de servidor externo; falha no upload de foto opcional não impede salvar medidas. |
| **V. Qualidade Verificável e Testes Automatizados** | **PASS** | Suítes Vitest para `assessments`, `scheduleHelpers`, `financeHelpers` e `studentPortal`, além de `test`, `lint`, `tsc --noEmit` e `build`. |
| **VI. Foco no Escopo e Simplicidade** | **PASS** | Expansão de escopo explicitamente solicitada e aprovada pelo usuário para o Ciclo 3 (gestão completa comercial do personal); zero novas dependências npm. |

## Project Structure

```text
specs/014-cycle3-personal-management/
├── spec.md
├── checklists/requirements.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
└── contracts/cycle3-contracts.md

flexi-train-reports/
├── supabase/migrations/
│   └── 20261228120000_cycle3_personal_management.sql
└── src/
    ├── integrations/supabase/types.ts
    ├── App.tsx
    ├── lib/
    │   ├── assessments.ts
    │   ├── scheduleHelpers.ts
    │   ├── financeHelpers.ts
    │   ├── studentPortal.ts
    │   └── __tests__/
    │       ├── assessments.test.ts
    │       ├── scheduleHelpers.test.ts
    │       ├── financeHelpers.test.ts
    │       └── studentPortal.test.ts
    ├── services/
    │   ├── apiAssessments.ts
    │   ├── apiSchedule.ts
    │   ├── apiFinance.ts
    │   └── apiPortal.ts
    └── components/
        ├── Sidebar.tsx
        ├── Dashboard.tsx
        ├── StudentDetails.tsx
        ├── SchedulePage.tsx
        ├── FinancePage.tsx
        ├── PublicStudentPortalPage.tsx
        ├── assessments/StudentAssessmentsTab.tsx
        ├── finance/StudentPlanCard.tsx
        ├── portal/StudentPortalCard.tsx
        └── schedule/TodayScheduleCard.tsx
```

## Complexity Tracking

> Sem violações constitucionais — apenas expansão comercial explicitamente solicitada pelo usuário e isolada via RLS + RPC `SECURITY DEFINER`.
