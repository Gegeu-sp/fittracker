# Contracts: Módulos Puros e Integrações de `/session`

**Feature**: `008-session-resilience-and-live-ux`  
**Date**: 2026-12-21

---

## 1. `src/lib/sessionDraft.ts`

```ts
export const SESSION_DRAFT_SCHEMA_VERSION = 1;

export interface SessionDraft { /* ver data-model.md */ }

export function loadSessionDraft(
  userId: string | null | undefined,
  storage?: Pick<Storage, "getItem"> | null,
): SessionDraft | null;

export function saveSessionDraft(
  userId: string | null | undefined,
  draft: SessionDraft,
  storage?: Pick<Storage, "setItem"> | null,
): void;

export function clearSessionDraft(
  userId: string | null | undefined,
  storage?: Pick<Storage, "removeItem"> | null,
): void;

export function hasMeaningfulSessionDraft(draft: Partial<SessionDraft> | null): boolean;
```

## 2. `src/lib/workoutParserModel.ts` (extensão compatível)

```ts
export interface UnrecognizedWorkoutLine {
  lineNumber: number;
  text: string;
  reason: "invalid_format" | "missing_exercise" | "missing_sets";
}

export function findUnrecognizedWorkoutLines(text: string): UnrecognizedWorkoutLine[];
```

## 3. `src/lib/sessionTimers.ts` (extensão compatível)

```ts
export function adjustRestDuration(
  currentRemainingSeconds: number,
  deltaSeconds: number,
  maxSeconds?: number,
): number;
```

- `buildSessionNotes(...)`: quando `hrSummary.sampleCount > 0`, inclui `mín ${hrSummary.minBpm} bpm` se `hrSummary.minBpm !== null` (ex.: `"FC Bluetooth: mín 88 bpm | média 132 bpm | máx 168 bpm (412 leituras)"`).

## 4. `src/lib/heartRateBluetooth.ts` (extensão compatível)

- `MAX_RECENT_HR_SAMPLES = 60`.
- `INITIAL_HR_SUMMARY.recentSamples = []`.
- `recordHeartRateSample` adiciona cada BPM válido em `recentSamples` mantendo no máximo as últimas `60` leituras.

## 5. `src/hooks/useScreenWakeLock.ts`

```ts
export function useScreenWakeLock(enabled: boolean): {
  isSupported: boolean;
  isActive: boolean;
};
```
