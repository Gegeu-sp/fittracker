import type { HeartRateSessionSummary } from "@/lib/heartRateBluetooth";

export const REST_PRESETS_SECONDS = [30, 45, 60, 90, 120, 180] as const;
export const MIN_REST_SECONDS = 5;
export const MAX_REST_SECONDS = 3600;

export function formatSessionElapsed(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) {
    return "00:00:00";
  }

  const whole = Math.floor(totalSeconds);
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const seconds = whole % 60;

  return [hours, minutes, seconds].map((part) => String(part).padStart(2, "0")).join(":");
}

export function formatRestTime(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) {
    return "00:00";
  }

  const whole = Math.floor(totalSeconds);
  const minutes = Math.floor(whole / 60);
  const seconds = whole % 60;

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function parseRestDurationInput(raw: string, fallbackSeconds = 60): number {
  const trimmed = raw.trim();
  if (!trimmed) return fallbackSeconds;

  let parsedSeconds: number | null = null;

  if (/^\d+$/.test(trimmed)) {
    parsedSeconds = Number.parseInt(trimmed, 10);
  } else {
    const colonMatch = trimmed.match(/^(\d+):(\d{1,2})$/);
    if (colonMatch) {
      const minutes = Number.parseInt(colonMatch[1], 10);
      const seconds = Number.parseInt(colonMatch[2], 10);
      if (seconds >= 0 && seconds < 60) {
        parsedSeconds = minutes * 60 + seconds;
      }
    }
  }

  if (parsedSeconds === null || !Number.isFinite(parsedSeconds) || parsedSeconds <= 0) {
    return fallbackSeconds;
  }

  return Math.min(MAX_REST_SECONDS, Math.max(MIN_REST_SECONDS, parsedSeconds));
}

export function adjustRestDuration(
  currentRemainingSeconds: number,
  deltaSeconds: number,
  maxSeconds = MAX_REST_SECONDS,
): number {
  if (!Number.isFinite(currentRemainingSeconds) || !Number.isFinite(deltaSeconds)) {
    return 0;
  }

  return Math.min(maxSeconds, Math.max(0, Math.round(currentRemainingSeconds + deltaSeconds)));
}

export interface BuildSessionNotesParams {
  elapsedSeconds: number;
  hrSummary?: HeartRateSessionSummary | null;
  manualNotes?: string;
  includeAutoSummary?: boolean;
  sessionRpe?: number | null;
  sessionRpeLabel?: string | null;
}

export function buildSessionNotes({
  elapsedSeconds,
  hrSummary,
  manualNotes,
  includeAutoSummary = true,
  sessionRpe,
  sessionRpeLabel,
}: BuildSessionNotesParams): string | undefined {
  const parts: string[] = [];

  if (includeAutoSummary) {
    if (Number.isFinite(elapsedSeconds) && elapsedSeconds > 0) {
      parts.push(`Duração da sessão: ${formatSessionElapsed(elapsedSeconds)}`);
    }

    if (hrSummary && hrSummary.sampleCount > 0 && hrSummary.avgBpm !== null && hrSummary.maxBpm !== null) {
      const hrMetrics = [
        hrSummary.minBpm !== null ? `mín ${hrSummary.minBpm} bpm` : null,
        `média ${hrSummary.avgBpm} bpm`,
        `máx ${hrSummary.maxBpm} bpm`,
      ]
        .filter((item): item is string => Boolean(item))
        .join(" | ");
      parts.push(`FC Bluetooth: ${hrMetrics} (${hrSummary.sampleCount} leituras)`);
    }
  }

  if (
    typeof sessionRpe === "number" &&
    Number.isInteger(sessionRpe) &&
    sessionRpe >= 1 &&
    sessionRpe <= 10
  ) {
    const trimmedLabel = sessionRpeLabel?.trim();
    parts.push(trimmedLabel ? `PSE: ${sessionRpe}/10 (${trimmedLabel})` : `PSE: ${sessionRpe}/10`);
  }

  const trimmedManual = manualNotes?.trim();
  if (trimmedManual) {
    parts.push(trimmedManual);
  }

  return parts.length > 0 ? parts.join(" • ") : undefined;
}
