const formatterCache = new Map<string, Intl.NumberFormat>();

function getFormatter(minFractionDigits: number, maxFractionDigits: number): Intl.NumberFormat {
  const key = `${minFractionDigits}:${maxFractionDigits}`;
  let formatter = formatterCache.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat("pt-BR", {
      minimumFractionDigits: minFractionDigits,
      maximumFractionDigits: maxFractionDigits,
    });
    formatterCache.set(key, formatter);
  }
  return formatter;
}

function sanitizeFinite(value: number | null | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return 0;
  }
  return Object.is(value, -0) ? 0 : value;
}

export interface FormatKgOptions {
  maxFractionDigits?: number;
  suffix?: boolean;
}

export interface FormatPercentOptions {
  decimals?: number;
  signed?: boolean;
}

/**
 * Formats numbers using Brazilian locale (dot thousands, comma decimals),
 * hiding trailing fractional zeros (e.g. 8712 -> "8.712", 8712.5 -> "8.712,5").
 */
export function formatNumberPtBr(
  value: number | null | undefined,
  maxFractionDigits = 1,
): string {
  const safeMax = Math.max(0, Math.floor(maxFractionDigits));
  return getFormatter(0, safeMax).format(sanitizeFinite(value));
}

/**
 * Formats weight/volume values in kilograms in pt-BR (e.g. "8.712 kg", "8.712,5 kg").
 */
export function formatKg(
  value: number | null | undefined,
  options?: FormatKgOptions,
): string {
  const maxFractionDigits = options?.maxFractionDigits ?? 1;
  const suffix = options?.suffix ?? true;
  const formatted = formatNumberPtBr(value, maxFractionDigits);
  return suffix ? `${formatted} kg` : formatted;
}

/**
 * Formats whole numbers (sets, reps, counts) with dot thousands in pt-BR (e.g. "1.250").
 */
export function formatIntegerPtBr(value: number | null | undefined): string {
  const rounded = Math.round(sanitizeFinite(value));
  return getFormatter(0, 0).format(Object.is(rounded, -0) ? 0 : rounded);
}

/**
 * Formats fixed-precision technical decimals in pt-BR (e.g. ACWR "1,15", frequency "3,5").
 */
export function formatDecimalPtBr(
  value: number | null | undefined,
  decimals = 1,
): string {
  const safeDecimals = Math.max(0, Math.floor(decimals));
  return getFormatter(safeDecimals, safeDecimals).format(sanitizeFinite(value));
}

/**
 * Formats percentages in pt-BR with optional leading "+" sign for non-negative values.
 */
export function formatPercentPtBr(
  value: number | null | undefined,
  options?: FormatPercentOptions,
): string {
  const decimals = options?.decimals ?? 1;
  const signed = options?.signed ?? false;
  const safe = sanitizeFinite(value);
  const formatted = formatDecimalPtBr(safe, decimals);
  const prefix = signed && safe >= 0 ? "+" : "";
  return `${prefix}${formatted}%`;
}

/**
 * Formats compact chart axis values >= 1.000 using comma decimal (e.g. "8,7k", "10k").
 */
export function formatCompactThousandsPtBr(value: number | null | undefined): string {
  const safe = sanitizeFinite(value);
  if (Math.abs(safe) >= 1000) {
    return `${formatNumberPtBr(safe / 1000, 1)}k`;
  }
  return formatIntegerPtBr(safe);
}
