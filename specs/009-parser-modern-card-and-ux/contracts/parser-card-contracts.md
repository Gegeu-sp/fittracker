# Contracts: Cartão Exportável Moderno e Contratos do Parser

**Feature**: `009-parser-modern-card-and-ux`  
**Date**: 2026-12-21

---

## 1. `src/lib/workoutCardTheme.ts`

```ts
export const WORKOUT_CARD_PREFS_SCHEMA_VERSION = 1;
export const DEFAULT_WORKOUT_CARD_PREFS: WorkoutCardPreferences;
export const WORKOUT_CARD_THEMES: Record<WorkoutCardThemeId, WorkoutCardThemePalette>;
export const WORKOUT_CARD_THEME_LIST: readonly WorkoutCardThemePalette[];

export function getWorkoutCardTheme(themeId: string | null | undefined): WorkoutCardThemePalette;

export function loadWorkoutCardPreferences(
  userId: string | null | undefined,
  storage?: Pick<Storage, "getItem"> | null,
): WorkoutCardPreferences;

export function saveWorkoutCardPreferences(
  userId: string | null | undefined,
  prefs: WorkoutCardPreferences,
  storage?: Pick<Storage, "setItem"> | null,
): void;

export function formatWorkoutShareText(params: {
  parsedWorkout: ParsedWorkout;
  studentName?: string;
  dateFormatted?: string;
  workoutType?: string;
  brandHandle?: string;
}): string;
```

## 2. `src/lib/workoutCardExport.ts` (extensão compatível)

```ts
export interface CapturePngOptions {
  minHeight?: number;
  backgroundColor?: string;
}

export function computeSafeExportScale(width: number, height: number): number;

export async function captureElementAsPngDataUrl(
  elementId: string,
  options?: number | CapturePngOptions,
): Promise<string | null>;
```

- Mantém retrocompatibilidade aceitando `minHeight` como `number` ou objeto `{ minHeight, backgroundColor }`.
- `computeSafeExportScale(720, 1280)` → `2`; escala reduz suavemente para `1.5` ou `1` quando a área excede os limites seguros de memória do canvas móvel.

## 3. `src/components/parser/WorkoutCardPreview.tsx`

```ts
interface WorkoutCardPreviewProps {
  id: string;
  parsedWorkout: ParsedWorkout | null;
  studentName: string;
  date: string;
  workoutType?: string;
  preferences?: WorkoutCardPreferences;
  previewMode?: "hidden" | "inline";
}
```

- `previewMode === "hidden"` (padrão): posicionamento offscreen (`left: -9999px`) para captura PNG fiel.
- `previewMode === "inline"`: renderização em fluxo normal dentro de `WorkoutCardPreviewModal` com escala responsiva.
