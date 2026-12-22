# Research & Technical Decisions: Clareza Visual de Evolução de Força (1RM) e Guia de Prilepin

**Feature**: `011-strength-prilepin-chart-clarity`  
**Date**: 2026-12-22  
**Status**: Concluído

---

## 1. Foco Inicial em 1 Exercício e Escala Compatível (`G1`, `G2`, `FR-001`–`FR-002`)

- **Decision**: Alterar a seleção padrão de `selectedKeys` em `StrengthAndPrilepinSection.tsx` de `4` exercícios para **`1` exercício principal** (`availableSummaries.slice(0, 1)`), permitindo comparar no máximo **`3`** exercícios (`[...prev.slice(-2), key]`). Renderizar o ponto colorido correspondente dentro de cada botão/chip selecionado e exibir `<Legend />` clara no `LineChart`.
- **Rationale**: Evita o achatamento causado por misturar escalas opostas (ex.: Leg Press `180 kg` vs. Rosca `15 kg`) na abertura inicial, mantendo comparação opcional rápida.

## 2. Datas Reais, Unidades em `kg` e Evolução Completa (`G3`, `G4`, `FR-003`–`FR-005`)

- **Decision**: Criar módulo puro `flexi-train-reports/src/lib/strengthChartFormatting.ts` reutilizando `formatKg`, `formatDecimalPtBr`, `formatIntegerPtBr`, `formatPercentPtBr` e `formatCompactThousandsPtBr` de `src/lib/numberFormat.ts`.
  - Eixo X mostra data real de início da semana (`dd/MM`) via `formatWeekShortLabel(week.startDate)`.
  - Eixo Y e tooltips exibem `kg` no padrão brasileiro.
  - Tabela **"Progressão no Período"** exibe `Início` e `Atual` em `kg`, coluna **`Evolução`** (`+4,5 kg (+6,2%)`) e permite clicar na linha para focar o exercício no gráfico.

## 3. Medidor Visual Rotulado e Diagnóstico Prático de Prilepin (`P1`–`P3`, `FR-006`–`FR-009`)

- **Decision**:
  - `formatExerciseExecutionSummary(exercise)`: resume séries, repetições e cargas reais (`3×10 com 60 kg · 1×8 com 70 kg`) logo abaixo dos seletores de sessão/exercício.
  - `computePrilepinGaugeSegments(recommendedRange, totalReps)`: calcula proporções percentuais das 3 zonas (`Abaixo`, `Zona Ideal`, `Excedente`) e posição clamped do marcador `"Feito: X reps"`.
  - `getPrilepinZoneVerdict(prilepin)`: traduz os 5 estados (`optimal`, `under`, `excess`, `below_55`, `no_ref`) para linguagem prática de treino e aponta `activeRowLabel` para destacar a faixa correspondente na tabela lateral de referência.

## 4. Tooltips com Unidade em Pareto e Ranking (`P4`, `FR-010`)

- **Decision**: Adicionar `valueFormatter` explícito em `ModernChartTooltip` nos gráficos **Pareto de Estímulo (80/20)** e **Ranking de Estímulo por Exercício** respeitando a métrica ativa (`tonnage` → `kg`, `sets` → `séries`, `reps` → `reps`, `cumulativePercent` → `%`), além de legenda curta explicando a curva acumulada 80/20.
