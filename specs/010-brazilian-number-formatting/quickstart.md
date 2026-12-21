# Quickstart & Guia de Validação: Padronização Numérica Brasileira (`pt-BR`)

**Feature**: `010-brazilian-number-formatting`  
**Date**: 2026-12-21

---

## 1. Portões Automatizados (CLI)

1. `npm --prefix flexi-train-reports test` — todos os testes aprovados (incluindo `numberFormat.test.ts` e asserções atualizadas de `workoutParserModel.test.ts`).
2. `npm --prefix flexi-train-reports run lint` — `0` erros.
3. `npx --prefix flexi-train-reports tsc --noEmit -p flexi-train-reports/tsconfig.app.json` — `0` erros em todo o projeto.
4. `npm --prefix flexi-train-reports run build` — build de produção limpo.

---

## 2. Varredura de Regressão e Conferência Visual

1. Executar varredura em `flexi-train-reports/src/` confirmando que **nenhum** `.toFixed(` ou `.toLocaleString()` sem `"pt-BR"` restou em valores exibidos ao usuário (apenas coordenadas geométricas SVG em `HeartRateBluetoothCard.tsx` e `OverviewSection.tsx`).
2. Validar visualmente nas telas principais:
   - **`/parser` e Cartão Exportável**: `8.712 kg`, `87.120 kg`, `8.712,5 kg` (sem `.0`).
   - **`/session`**: totais, exercícios, séries e resumo calculado em `pt-BR`.
   - **`/workouts`**: topo e linhas da tabela usando o mesmo padrão `pt-BR`.
   - **`/` (Dashboard) e `/reports`**: volumes, frequência semanal (`3,5x/sem`), ACWR (`1,15`).
   - **`/students/:id` e Relatório Mensal**: 1RM (`95,5 kg`), percentuais (`+12,4%`), insights e eixo compacto (`8,7k`).
