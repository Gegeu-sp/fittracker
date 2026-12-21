# Contracts: Módulo Central de Formatação Numérica (`src/lib/numberFormat.ts`)

**Feature**: `010-brazilian-number-formatting`  
**Date**: 2026-12-21

---

```ts
export interface FormatKgOptions {
  maxFractionDigits?: number;
  suffix?: boolean;
}

export interface FormatPercentOptions {
  decimals?: number;
  signed?: boolean;
}

export function formatNumberPtBr(
  value: number | null | undefined,
  maxFractionDigits?: number,
): string;

export function formatKg(
  value: number | null | undefined,
  options?: FormatKgOptions,
): string;

export function formatIntegerPtBr(
  value: number | null | undefined,
): string;

export function formatDecimalPtBr(
  value: number | null | undefined,
  decimals?: number,
): string;

export function formatPercentPtBr(
  value: number | null | undefined,
  options?: FormatPercentOptions,
): string;

export function formatCompactThousandsPtBr(
  value: number | null | undefined,
): string;
```

### Garantias de Contrato
- Nunca lança exceção para `null`, `undefined`, `NaN` ou `Infinity` (retorna `"0"` / `"0 kg"` / `"0,0%"` conforme a função).
- Normaliza `-0` para `0` (evita saída `"-0"` ou `"-0 kg"`).
- Fixa explicitamente o locale `"pt-BR"`, independente do idioma do dispositivo/SO.
