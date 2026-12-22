# Contracts: `src/lib/strengthChartFormatting.ts`

**Feature**: `011-strength-prilepin-chart-clarity`  
**Date**: 2026-12-22

---

```ts
export interface PrilepinZoneVerdict {
  badgeLabel: string;
  tone: "ok" | "info" | "warn" | "danger";
  headline: string;
  detail: string;
  activeRowLabel: string | null;
}

export interface PrilepinGaugeSegments {
  maxScale: number;
  underWidthPct: number;
  idealLeftPct: number;
  idealWidthPct: number;
  excessLeftPct: number;
  excessWidthPct: number;
  markerLeftPct: number;
}

export function formatWeekShortLabel(startDateIso: string | null | undefined): string;

export function formatExerciseExecutionSummary(
  exercise: Pick<NormalizedExercise, "sets"> | null | undefined,
): string;

export function computePrilepinGaugeSegments(
  recommendedRange: [number, number],
  totalReps: number,
): PrilepinGaugeSegments;

export function getPrilepinZoneVerdict(prilepin: PrilepinAnalysis): PrilepinZoneVerdict;
```
