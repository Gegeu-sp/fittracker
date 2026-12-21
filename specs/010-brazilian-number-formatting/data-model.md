# Data Model: Regras de Formatação Numérica Brasileira (`pt-BR`)

**Feature**: `010-brazilian-number-formatting`  
**Date**: 2026-12-21  
**Scope**: Regras puras de apresentação numérica (zero alterações de banco de dados ou precisão numérica armazenada).

---

## Tabela de Regras e Casos de Borda

| Função | Entrada Exemplo | Saída Esperada | Casos de Borda (`0`, `-0`, `NaN`, `null`, `>= 1M`) |
|---|---|---|---|
| `formatNumberPtBr(v, 1)` | `8712` / `87120` / `8712.5` | `"8.712"` / `"87.120"` / `"8.712,5"` | `0` → `"0"`, `-0` → `"0"`, `NaN`/`Infinity`/`null` → `"0"`, `1250000` → `"1.250.000"` |
| `formatKg(v)` | `8712` / `8712.5` | `"8.712 kg"` / `"8.712,5 kg"` | `suffix: false` → `"8.712"`, `0` → `"0 kg"` |
| `formatIntegerPtBr(v)` | `1250` / `1250.6` | `"1.250"` / `"1.251"` | `0` → `"0"`, `NaN` → `"0"` |
| `formatDecimalPtBr(v, 2)` | `1.15` / `1` | `"1,15"` / `"1,00"` | `0` → `"0,00"`, `NaN` → `"0,00"` |
| `formatPercentPtBr(v, { signed: true })` | `12.4` / `-5.2` / `0` | `"+12,4%"` / `"-5,2%"` / `"+0,0%"` | `signed: false` → `"12,4%"`, `NaN` → `"0,0%"` |
| `formatCompactThousandsPtBr(v)` | `8700` / `10000` / `850` | `"8,7k"` / `"10k"` / `"850"` | `0` → `"0"`, `-2500` → `"-2,5k"`, `NaN` → `"0"` |

### Preservação de Entrada
- `parseWorkoutTextModel` em `src/lib/workoutParserModel.ts` continua aceitando tanto vírgula (`57,5kg`) quanto ponto (`57.5kg`) na digitação de cargas.
- Nenhum valor persistido em `workouts`, `exercises` ou `exercise_sets` é modificado.
