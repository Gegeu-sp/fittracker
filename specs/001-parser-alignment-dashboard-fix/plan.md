# Implementation Plan: Alinhamento Universal do Parser de Treinos e Estabilidade do Painel Principal

**Branch**: `001-parser-alignment-dashboard-fix` | **Date**: 2026-12-11 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-parser-alignment-dashboard-fix/spec.md`

## Summary

Refatorar o Parser de Treinos (`WorkoutParser.tsx`, atualmente monolítico com 1.779 linhas) em módulos coesos (lógica pura de domínio/layout em `src/lib/` + subcomponentes em `src/components/parser/`) para garantir alinhamento visual consistente na tela e no cartão exportado (Story IG / WhatsApp) para qualquer quantidade de exercícios (1 a 25+), utilizando CSS Grid com trilhas fixas para métricas, ícones SVG inline e altura mínima 9:16 com expansão vertical adaptativa medida dinamicamente no `html2canvas`. Em paralelo, eliminar a atualização de estado durante o render em `Dashboard.tsx` substituindo-a por derivação pura com `useMemo` (`buildWeeklyVolumeSeries`), sincronizar o cache do TanStack Query (`['workouts']`) nas mutações de criação, edição e exclusão, e introduzir testes unitários com Vitest para a lógica crítica.

## Technical Context

**Language/Version**: TypeScript 5.8 (`flexi-train-reports`), React 18.3, Vite 5.4, Node.js 24 LTS (mínimo >= 18)

**Primary Dependencies**: Tailwind CSS 3.4, shadcn/ui + Radix UI, TanStack Query 5.83, Recharts 2.15, `lucide-react`, `html2canvas` 1.4, `@supabase/supabase-js` 2.57

**Storage**: Supabase PostgreSQL existente (`alunos`, `workouts`, `exercises`, `exercise_sets`) — nenhuma alteração de esquema ou migração SQL necessária

**Testing**: Vitest (`vitest ^2.1.8`, `npm test` via `vitest run`) para testes unitários de lógica pura (`workoutParserModel`, `workoutCardLayout`, `weeklyVolume`), somado a `npm run lint` e `npm run build`

**Target Platform**: Navegadores modernos (desktop e mobile responsivo) + exportação PNG (`720px` de largura em escala `2x`) para Instagram Stories e WhatsApp

**Project Type**: Aplicação web SPA (`flexi-train-reports/`) dentro do repositório FitTracker

**Performance Goals**: Parsing síncrono instantâneo (< 50 ms para 25 exercícios, removendo atraso artificial de 1.500 ms); fluxo completo de revisão + geração/download do cartão PNG em < 15 s; 0 re-renders instáveis no Painel Principal

**Constraints**: Preservar paridade total dos cálculos de séries/repetições/volume (incluindo unilaterais `10/10` e decimais com vírgula); manter operação 100% funcional mesmo sem serviço Evolution API/WhatsApp ativo ou sem ícones externos; manter interface em Português (pt-BR) e datas locais sem deslocamento de fuso horário

**Scale/Scope**: Treinos de 1 a 25+ exercícios por sessão; refatoração restrita ao módulo de Parser de Treinos, Painel Principal (Dashboard), invalidação de cache no Histórico de Treinos e configuração da suíte unitária Vitest

## Constitution Check

*GATE: Evaluated before Phase 0 research and re-checked after Phase 1 design.*

| Princípio Constitucional | Status Pré-Pesquisa | Status Pós-Design | Evidência de Conformidade |
|--------------------------|---------------------|-------------------|---------------------------|
| **I. Integridade do Domínio de Treinos e Dados** | PASS | PASS | Funções puras determinísticas em `src/lib/` (`workoutParserModel.ts`, `workoutCardLayout.ts`, `weeklyVolume.ts`) como fonte única de verdade; cálculo de repetições unificado via `getExerciseTotalReps`; nenhuma métrica simulada adicionada. |
| **II. Segurança, Autenticação e Zero Segredos** | PASS | PASS | Nenhum segredo hardcoded adicionado; gatekeeper Supabase Auth, políticas RLS e rotas protegidas preservados sem regressões; remoção de URL remota externa (`chatglm.cn`) do cartão visual. |
| **III. Arquitetura em Camadas e Tipagem Estrita Progressiva** | PASS | PASS | Decomposição de `WorkoutParser.tsx` (1.779 linhas) em subcomponentes coesos + helpers puros; remoção de `any` e código morto (`createWorkoutCanvas`); uso de `useQuery` + `invalidateQueries(['workouts'])`; eliminação do `setState` em render no `Dashboard.tsx`. |
| **IV. Confiabilidade, Modo Offline e Resiliência** | PASS | PASS | WhatsApp permanece opcional e desacoplado; prioridade `whatsapp > telefone` mantida; substituição de Material Icons externos por SVG inline garante exportação do cartão mesmo offline. |
| **V. Qualidade Verificável e Testes Automatizados** | PASS | PASS | Configuração do Vitest com testes unitários automatizados para parser, cálculo de layout do cartão (1..25 exercícios) e série semanal local; validação obrigatória com `npm test`, `npm run lint` e `npm run build`. |
| **VI. Foco no Escopo, UX e Simplicidade** | PASS | PASS | Escopo estritamente alinhado à spec (Parser + Dashboard); remoção de código morto; única nova dependência (`vitest` em `devDependencies`) exigida pelo Princípio V. |

**Gate Decision**: **APPROVED** — nenhuma violação constitucional identificada antes ou depois da Fase 1.

## Project Structure

### Documentation (this feature)

```text
specs/001-parser-alignment-dashboard-fix/
├── plan.md                                  # Este arquivo (/speckit-plan)
├── research.md                              # Decisões técnicas da Fase 0
├── data-model.md                            # Entidades, regras de validação e transições
├── quickstart.md                            # Guia executável de validação ponta a ponta
├── contracts/
│   └── parser-and-card-contracts.md         # Contratos de módulos puros, componentes e cache
├── checklists/
│   └── requirements.md                      # Checklist de qualidade da especificação
└── tasks.md                                 # Gerado na Fase 2 pelo comando /speckit-tasks
```

### Source Code (repository root)

```text
flexi-train-reports/
├── package.json                             # Adicionar devDependency vitest e scripts test / test:watch
├── vite.config.ts                           # Compatível com Vitest (alias @ -> ./src)
└── src/
    ├── lib/
    │   ├── workoutParserModel.ts            # Estender com parseEffectiveReps, getExerciseTotalReps, serializeWorkoutToText
    │   ├── workoutCardLayout.ts             # [NEW] Cálculo puro de densidade, colunas fixas e tipografia do cartão
    │   ├── workoutCardExport.ts             # [NEW] Captura html2canvas com altura dinâmica real, download PNG e base64
    │   ├── weeklyVolume.ts                  # [NEW] Agregação pura dos últimos 7 dias locais para o Dashboard
    │   └── __tests__/
    │       ├── workoutParserModel.test.ts   # [NEW] Testes unitários do parser e serialização
    │       ├── workoutCardLayout.test.ts    # [NEW] Testes unitários de layout para 1..25 exercícios
    │       └── weeklyVolume.test.ts         # [NEW] Testes unitários da série semanal local
    └── components/
        ├── Dashboard.tsx                    # Remover setState em render; usar useMemo + buildWeeklyVolumeSeries
        ├── WorkoutHistory.tsx               # Invalidar query ['workouts'] após exclusão
        ├── WorkoutParser.tsx                # Orquestrador modular com TanStack Query + invalidação de cache
        └── parser/
            ├── WorkoutCardPreview.tsx       # [NEW] Cartão visual alinhado (CSS Grid, SVG inline, altura >= 1280px)
            ├── WorkoutInputPanel.tsx        # [NEW] Painel de entrada do treino e ações de processamento/salvamento
            └── WorkoutResultPanel.tsx       # [NEW] Painel de resultado alinhado e barra de ações responsiva
```

**Structure Decision**: Manter a estrutura existente de SPA única em `flexi-train-reports/src/`, agrupando os novos subcomponentes exclusivos do Parser em `src/components/parser/` e concentrando toda lógica pura e testável em `src/lib/` com testes colocados em `src/lib/__tests__/`, preservando compatibilidade total com os aliases `@/` e o roteamento existente em `src/App.tsx`.

## Complexity Tracking

Nenhuma violação constitucional ou complexidade adicional que exija justificativa.
