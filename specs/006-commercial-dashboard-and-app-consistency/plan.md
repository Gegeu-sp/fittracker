# Implementation Plan: Dashboard Operacional Comercial e Consistência Funcional do Aplicativo

**Branch**: `006-commercial-dashboard-and-app-consistency` | **Date**: 2026-12-16 | **Spec**: [spec.md](file:///c:/Users/MUSCULA%C3%87%C3%83O/Documents/Artigos/fittracker/specs/006-commercial-dashboard-and-app-consistency/spec.md)

**Input**: Feature specification from `/specs/006-commercial-dashboard-and-app-consistency/spec.md`

## Summary

Substituir o Dashboard de métricas agregadas sem significado fisiológico por um **Dashboard Operacional Comercial** útil para personal trainers (Carteira real `Ativos/Pausados/Inativos`, Aulas nos últimos 7 dias alinhadas ao gráfico diário de 14 dias, Adesão 7d, Radar de Atenção por inatividade/ACWR individual, Resumo Individual por Aluno e Últimas Sessões clicáveis), remover a métrica simulada `avgWorkoutDuration`, corrigir bugs funcionais e divergências de dados nas abas **Alunos** (edição em `StudentForm` + mobile), **Histórico** (KPIs filtrados + exercícios únicos reais), **Relatórios** (gráfico semanal real no lugar do placeholder + fuso local), **Sessão ao Vivo** (reset pós-salvamento + pré-seleção de aluno), **Parser** (preservação de observações + data local), **Cache compartilhado** (`invalidateTrainingQueries`), e fechar os achados críticos de produção (`import.meta.env.DEV` em `/dev/parser-tester` e remoção de URL/chave hardcoded em `apiWhatsapp.ts`).

## Technical Context

**Language/Version**: TypeScript 5.8 + React 18.3  
**Primary Dependencies**: Vite 5.4, Tailwind CSS 3.4, shadcn/ui, TanStack Query 5.83, React Hook Form + Zod, Recharts 2.15, Lucide React  
**Storage**: Mesmas tabelas existentes no Supabase (`alunos`, `workouts`, `exercises`, `exercise_sets`) — zero migrações SQL  
**Testing**: Vitest 2.1 (`dashboardMetrics.test.ts` + toda suíte existente) + ESLint + `tsc --noEmit` + `vite build`  
**Target Platform**: Web responsivo (360px mobile até 1440px+ desktop)  
**Project Type**: SPA frontend em `flexi-train-reports/`  
**Constraints**: Zero novas dependências npm; zero perda/alteração em treinos e alunos cadastrados; fuso horário local (`formatLocalIsoDate`) em todo cálculo de data

## Constitution Check

| Princípio / Restrição | Conformidade | Evidência / Decisão |
|---|---|---|
| **I. Integridade do Domínio** | PASS | Remove `avgWorkoutDuration = 65` simulado; cálculos puros em `src/lib/dashboardMetrics.ts` reaproveitando `studentAnalytics.ts` e `weeklyVolume.ts`. |
| **II. Segurança e Zero Segredos** | PASS | Remove segredo `treino_master_key_2025` e `localhost` de `apiWhatsapp.ts`; restringe `/dev/parser-tester` a `import.meta.env.DEV`. |
| **III. Arquitetura em Camadas** | PASS | Migra `StudentList`, `WorkoutHistory` e `WorkoutReports` para TanStack Query; centraliza invalidação em `queryInvalidation.ts`; zero `any`. |
| **IV. Confiabilidade e Modo Offline** | PASS | Corrige `ConnectionStatus.tsx` para não esconder listas carregadas em oscilações pontuais; WhatsApp degradado graciosamente quando não configurado. |
| **V. Qualidade Verificável** | PASS | Suíte `dashboardMetrics.test.ts` cobrindo todas as regras novas + `vitest`, `eslint`, `tsc` e `build`. |
| **VI. Foco no Escopo e UX** | PASS | Zero novas dependências; substitui placeholder de Relatórios por gráfico útil e remove métricas confusas do Dashboard. |

## Project Structure

```text
specs/006-commercial-dashboard-and-app-consistency/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── tasks.md
├── contracts/
│   └── dashboard-and-consistency-contracts.md
└── checklists/
    └── requirements.md

flexi-train-reports/src/
├── App.tsx
├── hooks/
│   └── useMetrics.ts
├── lib/
│   ├── dashboardMetrics.ts
│   ├── queryInvalidation.ts
│   └── __tests__/
│       └── dashboardMetrics.test.ts
├── services/
│   ├── apiWhatsapp.ts
│   └── apiWorkouts.ts
└── components/
    ├── ConnectionStatus.tsx
    ├── Dashboard.tsx
    ├── Settings.tsx
    ├── Sidebar.tsx
    ├── StudentDetails.tsx
    ├── StudentForm.tsx
    ├── StudentList.tsx
    ├── WorkoutHistory.tsx
    ├── WorkoutParser.tsx
    ├── WorkoutReports.tsx
    ├── WorkoutSession.tsx
    └── session/
        ├── HeartRateBluetoothCard.tsx
        ├── SessionParserSection.tsx
        └── SessionTimerCard.tsx
```

## Complexity Tracking

Nenhuma violação à Constituição — tabela não aplicável.
