# Implementation Plan: Painel Avançado de Controle de Treino do Aluno e Extração/Parser por Período

**Branch**: `main` (Diretório da Feature: `004-student-training-analytics`) | **Date**: 2026-12-16 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from [spec.md](./spec.md)

## Summary

Expandir a página de detalhes do aluno ([StudentDetails.tsx](file:///c:/Users/MUSCULA%C3%87%C3%83O/Documents/Artigos/fittracker/flexi-train-reports/src/components/StudentDetails.tsx)) em um painel completo de controle de carga, tendência de força, Prilepin, telemetria real, auditoria em 3 caminhos e extração/geração de Parser por período — tudo calculado em tempo real sobre os treinos reais já persistidos do aluno, sem alterar o banco de dados e sem quebrar nenhuma funcionalidade existente. A arquitetura separa integralmente: (1) dois módulos puros e testáveis em `src/lib/` (`studentAnalytics.ts` e `studentPeriodExport.ts`) reutilizando `parseEffectiveReps` (`workoutParserModel.ts`) e `formatLocalIsoDate` (`weeklyVolume.ts`); (2) componentes focados em `src/components/student-analytics/` usando `Recharts` + `shadcn/ui` (`Tabs`, `Sheet`, `Slider`, `Switch`, `Select`, `Table`) + medidor SVG de ACWR; e (3) integração aditiva no `WorkoutParser.tsx` via `location.state.prefillParser` para abrir o Parser gerado do período pronto para nova prescrição sem sobrescrever treinos históricos.

## Technical Context

**Language/Version**: TypeScript 5.8.3, React 18.3.1  
**Primary Dependencies**: Vite 5.4.19, `recharts` 2.15.4, `shadcn/ui` + Radix UI (`Tabs`, `Sheet`, `Slider`, `Switch`, `Select`, `Dialog`, `Table`, `Tooltip`), `@tanstack/react-query` 5.83.0, `react-router-dom` 6.30.1, `lucide-react` 0.462.0, `sonner` / `use-toast` (nenhuma nova dependência necessária)  
**Storage**: Somente leitura sobre dados existentes no Supabase (`alunos`, `workouts`, `exercises`, `exercise_sets` via `getAlunoById` e `getWorkoutsByAluno`, já protegidos por RLS por `user_id`); zero alterações de schema ou migrações  
**Testing**: Vitest 2.1.8 (`npm --prefix flexi-train-reports test`) com suítes unitárias dedicadas (`studentAnalytics.test.ts` e `studentPeriodExport.test.ts`) + validação de build/lint/TypeScript  
**Target Platform**: Aplicação Web SPA responsiva (desktop e mobile) na Vercel (`https://fittracker-eta.vercel.app/students/:id`)  
**Project Type**: Aplicação Web frontend em `flexi-train-reports/`  
**Performance Goals**: Recálculo completo em memória (`useMemo`) < 50 ms (bem abaixo da meta de `< 1 s`) para históricos de até 200+ sessões ao alternar período, métrica ou janelas  
**Constraints**: Zero mutações ou migrações destrutivas no banco; preservar integralmente cabeçalho do aluno, `Relatório Mensal`, `Novo Treino` e `Repetir`; nunca inventar valores simulados de FC/duração/PSE; toda a interface e exportações em `pt-BR`  
**Scale/Scope**: Ficha do aluno com barra de controles ao vivo + 5 seções em abas (`Visão Geral & Carga`, `Força & Prilepin`, `Pulso & Auditoria`, `Parser & Extração`, `Histórico de Sessões`), painel lateral de detalhes (`Sheet`), 2 módulos puros + 2 arquivos de testes unitários, 8 novos componentes em `student-analytics/` e atualização de `StudentDetails.tsx` e `WorkoutParser.tsx`

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio Constitucional | Verificação Pré-Design | Verificação Pós-Design | Evidência / Justificativa |
|---|---|---|---|
| **I. Integridade do Domínio de Treinos e Dados** | PASS | PASS | Toda a matemática reside em `src/lib/studentAnalytics.ts` e `src/lib/studentPeriodExport.ts`, reutilizando `parseEffectiveReps` (`workoutParserModel.ts`), reconciliando em 3 caminhos (`< 0,01`) e exibindo apenas duração/FC reais extraídas de `observacoes` sem valores fictícios hardcoded. |
| **II. Segurança, Autenticação e Zero Segredos no Código** | PASS | PASS | Nenhuma credencial nova, nenhuma alteração em RLS (mantém isolamento estrito por `user_id` via `getAlunoById`/`getWorkoutsByAluno`) e zero exposição de dados fora do usuário autenticado. |
| **III. Arquitetura em Camadas e Tipagem Estrita Progressiva** | PASS | PASS | Separa lógica pura (`src/lib/`) da apresentação (`src/components/student-analytics/`), remove `useEffect -> setChartData` legado em `StudentDetails.tsx` substituindo por `useMemo`, evita `any` e mantém componentes enxutos e coesos. |
| **IV. Confiabilidade, Modo Offline Gracioso e Resiliência** | PASS | PASS | Trata históricos vazios, janelas menores que o período crônico (`null` / `—`), divisões por zero, intervalos inválidos e ausência de telemetria cardíaca com mensagens claras em `pt-BR`. |
| **V. Qualidade Verificável e Testes Automatizados** | PASS | PASS | Cobre integralmente `studentAnalytics.ts` e `studentPeriodExport.ts` com testes unitários Vitest versionados e portões `test`, `lint` e `build`. |
| **VI. Foco no Escopo, UX e Simplicidade** | PASS | PASS | Usa exclusivamente `recharts` + `shadcn/ui` já presentes no projeto (sem instalar `chart.js` nem CDN externo), exclui botões de demonstração/dados falsos do protótipo e mantém 100% da UX existente intacta. |

## Project Structure

### Documentation (this feature)

```text
specs/004-student-training-analytics/
├── plan.md                                     # Este documento (/speckit-plan)
├── research.md                                 # Decisões técnicas e adaptações do protótipo (Fase 0)
├── data-model.md                               # Tipos puros, regras de telemetria e invariantes (Fase 1)
├── quickstart.md                               # Guia de verificação automatizada e E2E (Fase 1)
├── contracts/
│   └── student-analytics-contracts.md          # Assinaturas puras, props e contrato prefillParser (Fase 1)
└── tasks.md                                    # Gerado na etapa /speckit-tasks
```

### Source Code (repository root)

```text
flexi-train-reports/
└── src/
    ├── lib/
    │   ├── studentAnalytics.ts                           # [NOVO] motor puro: séries contínuas, ACWR, 1RM, Pareto, Prilepin, pulso e auditoria 3x
    │   ├── studentPeriodExport.ts                        # [NOVO] gerador de Parser consolidado/cronológico, CSV do período e resumo analítico
    │   └── __tests__/
    │       ├── studentAnalytics.test.ts                  # [NOVO] suíte Vitest do motor analítico
    │       └── studentPeriodExport.test.ts               # [NOVO] suíte Vitest de geração de Parser (round-trip), CSV e resumo
    └── components/
        ├── student-analytics/
        │   ├── AnalyticsControlBar.tsx                   # [NOVO] filtro de período + métricas + janelas + fórmula 1RM
        │   ├── OverviewSection.tsx                       # [NOVO] medidor SVG ACWR, KPIs com Δ%, gráfico combo e leitura automática
        │   ├── LoadDistributionSection.tsx               # [NOVO] ACWR diário com zonas, grupamentos semanais vs MEV/MAV/MRV e acúmulo
        │   ├── StrengthAndPrilepinSection.tsx            # [NOVO] evolução 1RM, ranking + Pareto 80% e analisador Prilepin
        │   ├── PulseAndAuditSection.tsx                  # [NOVO] telemetria real (duração/FC) + reconciliação 3 caminhos + verificações
        │   ├── PeriodParserExportSection.tsx             # [NOVO] geração/cópia/envio do Parser do período + CSV + resumo
        │   ├── SessionHistorySection.tsx                 # [NOVO] tabela filtrável/buscável do período com ação Repetir preservada
        │   └── SessionDetailDrawer.tsx                   # [NOVO] Sheet lateral com séries, cargas, 1RM e observações da sessão
        ├── StudentDetails.tsx                            # [MODIFICADO] integra AnalyticsControlBar + Tabs mantendo cabeçalho e ações atuais
        └── WorkoutParser.tsx                             # [MODIFICADO] suporte aditivo a location.state.prefillParser sem afetar editWorkout
```

**Structure Decision**: Nenhuma mudança de infraestrutura ou banco de dados; todo o novo código segue exatamente a convenção já consolidada nas features `001`, `002` e `003` (`src/lib/` puro + testes Vitest, `src/components/<feature>/` modularizado e ponto de entrada fino em `StudentDetails.tsx`).

## Complexity Tracking

Nenhuma violação constitucional — tabela mantida vazia.
