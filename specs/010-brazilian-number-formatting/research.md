# Research & Technical Decisions: Padronização Numérica Brasileira (`pt-BR`)

**Feature**: `010-brazilian-number-formatting`  
**Date**: 2026-12-21  
**Status**: Concluído

---

## 1. Fonte Única de Formatação Numérica (`N5`, `FR-001`, `FR-004`)

- **Decision**: Criar um módulo puro centralizado `flexi-train-reports/src/lib/numberFormat.ts` baseado em instâncias explícitas de `Intl.NumberFormat("pt-BR", ...)` (com cache de formatadores por número de casas decimais).
- **Rationale**:
  - Elimina dependência do locale padrão do navegador/SO (resolvendo `toLocaleString()` sem argumento em `StudentMonthlyReport.tsx` e `chart.tsx`).
  - Zero novas dependências npm e desempenho excelente com formatadores reutilizados.
  - Garante comportamento 100% determinístico e testável em Vitest.
- **Alternatives considered**:
  - *Substituir manualmente cada `.toFixed()` por `.toLocaleString("pt-BR")`*: rejeitado por espalhar lógica inconsistente (ex.: manter `,0` ou arredondar de forma diferente em cada tela).

## 2. Regra de Exibição para Volumes, Cargas e Inteiros (`N1`, `N2`, `FR-002`–`FR-003`)

- **Decision**:
  - `formatNumberPtBr(value, maxFractionDigits = 1)`: `minimumFractionDigits: 0`, `maximumFractionDigits`, ocultando `,0` quando inteiro (`8712` → `"8.712"`, `87120` → `"87.120"`, `8712.5` → `"8.712,5"`).
  - `formatKg(value, { maxFractionDigits = 1, suffix = true })`: aplica `formatNumberPtBr` e anexa `" kg"` por padrão (`8712` → `"8.712 kg"`, `8712.5` → `"8.712,5 kg"`).
  - `formatIntegerPtBr(value)`: `Math.round(value)` com `"pt-BR"` (`1250` → `"1.250"`).
- **Rationale**: Atende diretamente à solicitação do usuário (`8712.0 kg` → `8.712 kg`, `87120` → `87.120 kg`) mantendo precisão de meio quilo (`8.712,5 kg`) quando existir.

## 3. Decimais Técnicos, Percentuais e Eixos Compactos (`N4`, `FR-005`–`FR-006`)

- **Decision**:
  - `formatDecimalPtBr(value, decimals = 1)`: `minimumFractionDigits: decimals`, `maximumFractionDigits: decimals` (`formatDecimalPtBr(1.15, 2)` → `"1,15"`).
  - `formatPercentPtBr(value, { decimals = 1, signed = false })`: `formatPercentPtBr(12.4, { signed: true })` → `"+12,4%"`, `formatPercentPtBr(-5.2, { signed: true })` → `"-5,2%"`.
  - `formatCompactThousandsPtBr(value)`: valores absolutos `>= 1000` exibidos como `k` usando vírgula decimal sem `,0` desnecessário (`8700` → `"8,7k"`, `10000` → `"10k"`, `850` → `"850"`).

## 4. Exclusões Técnicas & Atualização de Testes Existentes

- **Coordenadas SVG**: chamadas `.toFixed(1)` usadas em `path d`, `transform="rotate(...)"` e `polyline points` (`HeartRateBluetoothCard.tsx:37`, `OverviewSection.tsx:143,150`) **não** são exibidas ao usuário e permanecem inalteradas para manter validade SVG.
- **Testes existentes impactados**:
  - `workoutParserModel.ts:202`: `summary` mudará de `${totalVolume.toFixed(1)} kg volume total` para `${formatKg(totalVolume)} volume total`, exigindo atualizar a asserção em `workoutParserModel.test.ts` (`"0 exercícios • 0 séries • 0 repetições • 0 kg volume total"`).
  - Eventuais asserções em `studentAnalytics.test.ts`, `studentPeriodExport.test.ts` ou `workoutCardTheme.test.ts` que verifiquem strings formatadas deverão ser alinhadas ao novo padrão `pt-BR`.
