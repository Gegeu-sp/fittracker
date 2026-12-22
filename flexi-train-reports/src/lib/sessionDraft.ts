import { getScopedStorageKey } from "@/lib/authValidation";
import {
  INITIAL_HR_SUMMARY,
  MAX_RECENT_HR_SAMPLES,
  type HeartRateSessionSummary,
} from "@/lib/heartRateBluetooth";

export const SESSION_DRAFT_SCHEMA_VERSION = 1;
const SESSION_DRAFT_STORAGE_SUFFIX = "active_session_draft";

export type SessionDraftRestStatus = "idle" | "running" | "paused" | "finished";

export interface SessionDraft {
  schemaVersion: typeof SESSION_DRAFT_SCHEMA_VERSION;
  updatedAt: number;
  selectedAlunoId: string;
  dataTreino: string;
  tipoTreino: string;
  workoutText: string;
  manualNotes: string;
  includeAutoSummary: boolean;
  autoRestOnComplete: boolean;
  completedSetKeys: string[];
  sessionRpe?: number | null;
  sessionBaseMs: number;
  sessionStartedAtMs: number | null;
  configuredRestSeconds: number;
  restEndAtMs: number | null;
  restRemainingSeconds: number;
  restStatus: SessionDraftRestStatus;
  hrSummary: HeartRateSessionSummary;
}

function getDefaultStorage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isNullableFiniteNumber(value: unknown): value is number | null {
  return value === null || isFiniteNumber(value);
}

function sanitizeHrSummary(raw: unknown): HeartRateSessionSummary {
  if (!raw || typeof raw !== "object") {
    return { ...INITIAL_HR_SUMMARY, recentSamples: [] };
  }

  const candidate = raw as Record<string, unknown>;
  const recentRaw = Array.isArray(candidate.recentSamples)
    ? candidate.recentSamples.filter(isFiniteNumber).slice(-MAX_RECENT_HR_SAMPLES)
    : [];

  const sampleCount =
    isFiniteNumber(candidate.sampleCount) && candidate.sampleCount >= 0
      ? Math.floor(candidate.sampleCount)
      : 0;
  const sumBpm =
    isFiniteNumber(candidate.sumBpm) && candidate.sumBpm >= 0
      ? candidate.sumBpm
      : 0;

  return {
    currentBpm: isNullableFiniteNumber(candidate.currentBpm) ? candidate.currentBpm : null,
    avgBpm: isNullableFiniteNumber(candidate.avgBpm) ? candidate.avgBpm : null,
    maxBpm: isNullableFiniteNumber(candidate.maxBpm) ? candidate.maxBpm : null,
    minBpm: isNullableFiniteNumber(candidate.minBpm) ? candidate.minBpm : null,
    sampleCount,
    sumBpm,
    recentSamples: recentRaw,
  };
}

function isValidRestStatus(value: unknown): value is SessionDraftRestStatus {
  return (
    value === "idle" ||
    value === "running" ||
    value === "paused" ||
    value === "finished"
  );
}

function sanitizeSessionRpe(value: unknown): number | null {
  if (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 10
  ) {
    return value;
  }
  return null;
}

export function getSessionDraftKey(userId: string): string {
  return getScopedStorageKey(userId, SESSION_DRAFT_STORAGE_SUFFIX);
}

export function hasMeaningfulSessionDraft(
  draft: Partial<SessionDraft> | null | undefined,
): boolean {
  if (!draft) return false;

  const hasTimerActivity =
    (isFiniteNumber(draft.sessionBaseMs) && draft.sessionBaseMs > 0) ||
    draft.sessionStartedAtMs !== null && draft.sessionStartedAtMs !== undefined ||
    draft.restStatus === "running" ||
    draft.restStatus === "paused";

  const hasText =
    Boolean(draft.workoutText && draft.workoutText.trim().length > 0) ||
    Boolean(draft.manualNotes && draft.manualNotes.trim().length > 0) ||
    Boolean(draft.tipoTreino && draft.tipoTreino.trim().length > 0);

  const hasStudent = Boolean(draft.selectedAlunoId && draft.selectedAlunoId.trim().length > 0);
  const hasHr = Boolean(draft.hrSummary && draft.hrSummary.sampleCount > 0);
  const hasChecklist = Boolean(
    Array.isArray(draft.completedSetKeys) && draft.completedSetKeys.length > 0,
  );
  const hasRpe = sanitizeSessionRpe(draft.sessionRpe) !== null;

  return hasTimerActivity || hasText || hasStudent || hasHr || hasChecklist || hasRpe;
}

export function loadSessionDraft(
  userId: string | null | undefined,
  storage: Pick<Storage, "getItem"> | null = getDefaultStorage(),
): SessionDraft | null {
  if (!userId || !storage) return null;

  try {
    const raw = storage.getItem(getSessionDraftKey(userId));
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (
      !parsed ||
      typeof parsed !== "object" ||
      parsed.schemaVersion !== SESSION_DRAFT_SCHEMA_VERSION ||
      typeof parsed.selectedAlunoId !== "string" ||
      typeof parsed.dataTreino !== "string" ||
      typeof parsed.workoutText !== "string"
    ) {
      return null;
    }

    const draft: SessionDraft = {
      schemaVersion: SESSION_DRAFT_SCHEMA_VERSION,
      updatedAt: isFiniteNumber(parsed.updatedAt) ? parsed.updatedAt : Date.now(),
      selectedAlunoId: parsed.selectedAlunoId,
      dataTreino: parsed.dataTreino,
      tipoTreino: typeof parsed.tipoTreino === "string" ? parsed.tipoTreino : "",
      workoutText: parsed.workoutText,
      manualNotes: typeof parsed.manualNotes === "string" ? parsed.manualNotes : "",
      includeAutoSummary:
        typeof parsed.includeAutoSummary === "boolean"
          ? parsed.includeAutoSummary
          : true,
      autoRestOnComplete:
        typeof parsed.autoRestOnComplete === "boolean"
          ? parsed.autoRestOnComplete
          : false,
      completedSetKeys: Array.isArray(parsed.completedSetKeys)
        ? parsed.completedSetKeys.filter((item): item is string => typeof item === "string")
        : [],
      sessionRpe: sanitizeSessionRpe(parsed.sessionRpe),
      sessionBaseMs:
        isFiniteNumber(parsed.sessionBaseMs) && parsed.sessionBaseMs >= 0
          ? parsed.sessionBaseMs
          : 0,
      sessionStartedAtMs: isNullableFiniteNumber(parsed.sessionStartedAtMs)
        ? parsed.sessionStartedAtMs
        : null,
      configuredRestSeconds:
        isFiniteNumber(parsed.configuredRestSeconds) && parsed.configuredRestSeconds > 0
          ? parsed.configuredRestSeconds
          : 60,
      restEndAtMs: isNullableFiniteNumber(parsed.restEndAtMs)
        ? parsed.restEndAtMs
        : null,
      restRemainingSeconds:
        isFiniteNumber(parsed.restRemainingSeconds) && parsed.restRemainingSeconds >= 0
          ? parsed.restRemainingSeconds
          : 60,
      restStatus: isValidRestStatus(parsed.restStatus) ? parsed.restStatus : "idle",
      hrSummary: sanitizeHrSummary(parsed.hrSummary),
    };

    return hasMeaningfulSessionDraft(draft) ? draft : null;
  } catch {
    return null;
  }
}

export function saveSessionDraft(
  userId: string | null | undefined,
  draft: SessionDraft,
  storage: Pick<Storage, "setItem"> | null = getDefaultStorage(),
): void {
  if (!userId || !storage) return;

  try {
    storage.setItem(getSessionDraftKey(userId), JSON.stringify(draft));
  } catch {
    // Falha silenciosa se storage estiver cheio ou restrito
  }
}

export function clearSessionDraft(
  userId: string | null | undefined,
  storage: Pick<Storage, "removeItem"> | null = getDefaultStorage(),
): void {
  if (!userId || !storage) return;

  try {
    storage.removeItem(getSessionDraftKey(userId));
  } catch {
    // Ignora erro de acesso ao storage
  }
}
