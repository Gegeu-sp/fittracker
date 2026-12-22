# Data Model: Helpers de Formatação de Força e Prilepin

**Feature**: `011-strength-prilepin-chart-clarity`  
**Date**: 2026-12-22  
**Scope**: Estruturas puras de apresentação (zero migrações SQL ou alterações em dados salvos).

---

## 1. `PrilepinZoneVerdict`

| Campo | Tipo | Descrição |
|---|---|---|
| `badgeLabel` | `string` | Selo curto (ex.: `"Zona ideal"`, `"Abaixo da dose"`, `"Acima do teto"`, `"Treino metabólico"`, `"Sem referência"`) |
| `tone` | `"ok" \| "info" \| "warn" \| "danger"` | Cor semântica do cartão e selo |
| `headline` | `string` | Título direto em linguagem prática |
| `detail` | `string` | Orientação objetiva explicando o porquê |
| `activeRowLabel` | `string \| null` | Rótulo da linha correspondente em `PRILEPIN_TABLE` |

## 2. `PrilepinGaugeSegments`

| Campo | Tipo | Descrição |
|---|---|---|
| `maxScale` | `number` | Limite superior da barra em repetições |
| `underWidthPct` | `number` | Largura (%) da zona **Abaixo** |
| `idealLeftPct` | `number` | Início (%) da zona **Zona Ideal** |
| `idealWidthPct` | `number` | Largura (%) da zona **Zona Ideal** |
| `excessLeftPct` | `number` | Início (%) da zona **Excedente** |
| `excessWidthPct` | `number` | Largura (%) da zona **Excedente** |
| `markerLeftPct` | `number` | Posição segura (%) do marcador `"Feito: X reps"` (`[4, 96]`) |
