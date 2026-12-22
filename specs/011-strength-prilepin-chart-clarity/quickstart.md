# Quickstart & Guia de Validação: Clareza de Força (1RM) e Prilepin

**Feature**: `011-strength-prilepin-chart-clarity`  
**Date**: 2026-12-22

---

## 1. Portões Automatizados (CLI)

1. `npm --prefix flexi-train-reports test` — todos os testes aprovados (incluindo `strengthChartFormatting.test.ts`).
2. `npm --prefix flexi-train-reports run lint` — `0` erros.
3. `npx --prefix flexi-train-reports tsc --noEmit -p flexi-train-reports/tsconfig.app.json` — `0` erros em todo o projeto.
4. `npm --prefix flexi-train-reports run build` — build de produção concluído.

## 2. Roteiro Visual (`/students/:id` → aba Força & Prilepin)

- **1RM (`G1`–`G4`)**: confirmar abertura com 1 exercício, até 3 comparáveis, bolinha de cor nos chips + legenda, datas `dd/MM` no eixo X, `kg` no eixo Y/tooltip/tabela, coluna `Evolução` com kg + `%` e clique na linha focando o exercício.
- **Prilepin (`P1`–`P3`)**: confirmar barra com 3 zonas rotuladas (**Abaixo**, **Zona Ideal**, **Excedente**), balão `"Feito: X reps"`, resumo da execução real (`séries×reps com carga`), diagnóstico em linguagem clara (inclusive `<55%`) e linha destacada na tabela lateral.
- **Pareto & Ranking (`P4`)**: confirmar tooltip com unidade ativa (`kg`/`séries`/`reps`/`%`) e legenda curta da curva 80/20.
