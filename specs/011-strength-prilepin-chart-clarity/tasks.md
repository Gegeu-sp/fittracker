---

description: "Lista de tarefas ordenada e acionável para a feature 011-strength-prilepin-chart-clarity"
---

# Tasks: Clareza Visual de Evolução de Força (1RM) e Guia de Prilepin

**Input**: Documentos de design em `/specs/011-strength-prilepin-chart-clarity/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/strength-chart-contracts.md`, `quickstart.md`

## Phase 1: Setup

- [X] T001 Confirmar baseline de testes unitários em `flexi-train-reports/package.json` executando `npm --prefix flexi-train-reports test`

## Phase 2: Foundational

- [X] T002 Criar módulo puro `flexi-train-reports/src/lib/strengthChartFormatting.ts` com `formatWeekShortLabel`, `formatExerciseExecutionSummary`, `computePrilepinGaugeSegments` e `getPrilepinZoneVerdict`
- [X] T003 [P] Criar suíte de testes unitários `flexi-train-reports/src/lib/__tests__/strengthChartFormatting.test.ts` cobrindo datas, resumo de execução, cálculo/clamp do medidor e todos os 5 vereditos de Prilepin

## Phase 3: User Story 1 - Evolução de Força (1RM) Clara (Priority: P1) 🎯 MVP

- [X] T004 [US1] Atualizar o gráfico **Evolução de Força (1RM Estimado)** e tabela **Progressão no Período** em `flexi-train-reports/src/components/student-analytics/StrengthAndPrilepinSection.tsx` (1 exercício padrão / máx. 3, bolinha de cor nos chips + legenda, datas `dd/MM` no eixo X, `kg` no eixo Y/tooltip/tabela, coluna `Evolução` com kg + `%` e clique na linha para focar)

## Phase 4: User Story 2 - Guia de Prilepin Autoexplicativo (Priority: P2)

- [X] T005 [US2] Atualizar o painel **Dose de Repetições por Intensidade (Guia de Prilepin)** e tabela lateral de referência em `flexi-train-reports/src/components/student-analytics/StrengthAndPrilepinSection.tsx` (resumo da execução real, barra rotulada com 3 zonas + balão `"Feito: X reps"`, linguagem prática, veredito colorido e destaque da faixa ativa na tabela)

## Phase 5: User Story 3 - Tooltips e Legendas em Pareto e Ranking (Priority: P3)

- [X] T006 [US3] Atualizar tooltips e legendas de **Pareto de Estímulo (80/20)** e **Ranking de Estímulo por Exercício** em `flexi-train-reports/src/components/student-analytics/StrengthAndPrilepinSection.tsx` usando `formatKg`, `formatIntegerPtBr`, `formatPercentPtBr` e `formatCompactThousandsPtBr`

## Phase 6: Polish & Verification

- [X] T007 [P] Executar `npm --prefix flexi-train-reports test`, `npm --prefix flexi-train-reports run lint`, `npx --prefix flexi-train-reports tsc --noEmit -p flexi-train-reports/tsconfig.app.json` e `npm --prefix flexi-train-reports run build` conforme `specs/011-strength-prilepin-chart-clarity/quickstart.md`
- [X] T008 Conferir todos os critérios de `specs/011-strength-prilepin-chart-clarity/quickstart.md` (`G1`–`G4`, `P1`–`P4`) e preparar deploy
