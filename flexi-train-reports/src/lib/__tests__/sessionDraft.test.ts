import { describe, expect, it } from "vitest";
import { INITIAL_HR_SUMMARY } from "@/lib/heartRateBluetooth";
import {
  SESSION_DRAFT_SCHEMA_VERSION,
  clearSessionDraft,
  getSessionDraftKey,
  hasMeaningfulSessionDraft,
  loadSessionDraft,
  saveSessionDraft,
  type SessionDraft,
} from "@/lib/sessionDraft";

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
    map,
  };
}

function makeDraft(overrides: Partial<SessionDraft> = {}): SessionDraft {
  return {
    schemaVersion: SESSION_DRAFT_SCHEMA_VERSION,
    updatedAt: 1700000000000,
    selectedAlunoId: "aluno-1",
    dataTreino: "2026-12-21",
    tipoTreino: "Treino A",
    workoutText: "Supino reto\n3x10x60kg",
    manualNotes: "Cadência controlada",
    includeAutoSummary: true,
    autoRestOnComplete: true,
    completedSetKeys: ["0:0:0"],
    sessionBaseMs: 120000,
    sessionStartedAtMs: null,
    configuredRestSeconds: 90,
    restEndAtMs: null,
    restRemainingSeconds: 90,
    restStatus: "idle",
    hrSummary: {
      ...INITIAL_HR_SUMMARY,
      currentBpm: 130,
      avgBpm: 125,
      minBpm: 110,
      maxBpm: 140,
      sampleCount: 3,
      sumBpm: 375,
      recentSamples: [110, 135, 130],
    },
    ...overrides,
  };
}

describe("sessionDraft", () => {
  it("isolates drafts strictly by userId", () => {
    const storage = createMemoryStorage();
    const draftA = makeDraft({ selectedAlunoId: "aluno-a", workoutText: "Agachamento\n3x8x80kg" });
    const draftB = makeDraft({ selectedAlunoId: "aluno-b", workoutText: "Remada\n4x10x50kg" });

    saveSessionDraft("user-a", draftA, storage);
    saveSessionDraft("user-b", draftB, storage);

    expect(getSessionDraftKey("user-a")).not.toBe(getSessionDraftKey("user-b"));
    expect(loadSessionDraft("user-a", storage)?.selectedAlunoId).toBe("aluno-a");
    expect(loadSessionDraft("user-b", storage)?.selectedAlunoId).toBe("aluno-b");
    expect(loadSessionDraft("user-c", storage)).toBeNull();
  });

  it("ignores corrupted JSON, wrong schema versions, and empty drafts", () => {
    const storage = createMemoryStorage();
    storage.setItem(getSessionDraftKey("user-1"), "{not valid json");
    expect(loadSessionDraft("user-1", storage)).toBeNull();

    storage.setItem(
      getSessionDraftKey("user-1"),
      JSON.stringify({ ...makeDraft(), schemaVersion: 99 }),
    );
    expect(loadSessionDraft("user-1", storage)).toBeNull();

    const emptyDraft = makeDraft({
      selectedAlunoId: "",
      tipoTreino: "",
      workoutText: "",
      manualNotes: "",
      completedSetKeys: [],
      sessionBaseMs: 0,
      sessionStartedAtMs: null,
      restStatus: "idle",
      hrSummary: { ...INITIAL_HR_SUMMARY, recentSamples: [] },
    });
    expect(hasMeaningfulSessionDraft(emptyDraft)).toBe(false);
    saveSessionDraft("user-1", emptyDraft, storage);
    expect(loadSessionDraft("user-1", storage)).toBeNull();
  });

  it("clears draft reliably for the given user only", () => {
    const storage = createMemoryStorage();
    saveSessionDraft("user-1", makeDraft(), storage);
    saveSessionDraft("user-2", makeDraft({ selectedAlunoId: "aluno-2" }), storage);

    clearSessionDraft("user-1", storage);

    expect(loadSessionDraft("user-1", storage)).toBeNull();
    expect(loadSessionDraft("user-2", storage)?.selectedAlunoId).toBe("aluno-2");
  });

  it("persists valid sessionRpe (1-10), sanitizes invalid values and stays backwards-compatible", () => {
    const storage = createMemoryStorage();
    const onlyRpeDraft = makeDraft({
      selectedAlunoId: "",
      tipoTreino: "",
      workoutText: "",
      manualNotes: "",
      completedSetKeys: [],
      sessionBaseMs: 0,
      sessionStartedAtMs: null,
      restStatus: "idle",
      hrSummary: { ...INITIAL_HR_SUMMARY, recentSamples: [] },
      sessionRpe: 9,
    });
    expect(hasMeaningfulSessionDraft(onlyRpeDraft)).toBe(true);
    saveSessionDraft("user-rpe", onlyRpeDraft, storage);
    expect(loadSessionDraft("user-rpe", storage)?.sessionRpe).toBe(9);

    const legacyPayload = makeDraft();
    delete legacyPayload.sessionRpe;
    saveSessionDraft("user-legacy", legacyPayload, storage);
    expect(loadSessionDraft("user-legacy", storage)?.sessionRpe).toBeNull();

    storage.setItem(
      getSessionDraftKey("user-bad-rpe"),
      JSON.stringify({ ...makeDraft(), sessionRpe: 15 }),
    );
    expect(loadSessionDraft("user-bad-rpe", storage)?.sessionRpe).toBeNull();
  });
});
