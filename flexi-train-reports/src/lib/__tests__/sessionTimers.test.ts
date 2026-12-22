import { describe, expect, it } from "vitest";
import {
  adjustRestDuration,
  buildSessionNotes,
  formatRestTime,
  formatSessionElapsed,
  parseRestDurationInput,
} from "@/lib/sessionTimers";
import type { HeartRateSessionSummary } from "@/lib/heartRateBluetooth";

describe("formatSessionElapsed", () => {
  it("formats elapsed seconds as HH:MM:SS and clamps invalid values", () => {
    expect(formatSessionElapsed(0)).toBe("00:00:00");
    expect(formatSessionElapsed(59)).toBe("00:00:59");
    expect(formatSessionElapsed(3661)).toBe("01:01:01");
    expect(formatSessionElapsed(-10)).toBe("00:00:00");
    expect(formatSessionElapsed(Number.NaN)).toBe("00:00:00");
  });
});

describe("formatRestTime", () => {
  it("formats countdown seconds as MM:SS and clamps invalid values", () => {
    expect(formatRestTime(0)).toBe("00:00");
    expect(formatRestTime(45)).toBe("00:45");
    expect(formatRestTime(90)).toBe("01:30");
    expect(formatRestTime(3600)).toBe("60:00");
    expect(formatRestTime(-5)).toBe("00:00");
    expect(formatRestTime(Number.POSITIVE_INFINITY)).toBe("00:00");
  });
});

describe("parseRestDurationInput", () => {
  it("parses valid seconds and MM:SS formats", () => {
    expect(parseRestDurationInput("90")).toBe(90);
    expect(parseRestDurationInput(" 45 ")).toBe(45);
    expect(parseRestDurationInput("1:30")).toBe(90);
    expect(parseRestDurationInput("02:05")).toBe(125);
  });

  it("clamps valid positive inputs between 5 and 3600 seconds", () => {
    expect(parseRestDurationInput("2")).toBe(5);
    expect(parseRestDurationInput("5000")).toBe(3600);
  });

  it("returns fallbackSeconds for empty, zero, negative, or invalid inputs", () => {
    expect(parseRestDurationInput("", 60)).toBe(60);
    expect(parseRestDurationInput("0", 60)).toBe(60);
    expect(parseRestDurationInput("-10", 60)).toBe(60);
    expect(parseRestDurationInput("abc", 75)).toBe(75);
    expect(parseRestDurationInput("1:75", 60)).toBe(60);
  });
});

describe("buildSessionNotes", () => {
  const hrSummary: HeartRateSessionSummary = {
    currentBpm: 142,
    avgBpm: 136,
    maxBpm: 164,
    minBpm: 98,
    sampleCount: 12,
    sumBpm: 1632,
  };

  it("combines elapsed duration, Bluetooth HR summary, and manual notes", () => {
    const notes = buildSessionNotes({
      elapsedSeconds: 2715,
      hrSummary,
      manualNotes: "Foco em cadência controlada",
      includeAutoSummary: true,
    });

    expect(notes).toBe(
      "Duração da sessão: 00:45:15 • FC Bluetooth: mín 98 bpm | média 136 bpm | máx 164 bpm (12 leituras) • Foco em cadência controlada"
    );
  });

  it("adjusts rest duration safely within bounds", () => {
    expect(adjustRestDuration(60, 15)).toBe(75);
    expect(adjustRestDuration(10, -15)).toBe(0);
    expect(adjustRestDuration(3595, 15)).toBe(3600);
    expect(adjustRestDuration(Number.NaN, 15)).toBe(0);
  });

  it("omits auto summary when disabled and returns undefined when empty", () => {
    expect(
      buildSessionNotes({
        elapsedSeconds: 1800,
        hrSummary,
        manualNotes: "  Observação manual  ",
        includeAutoSummary: false,
      })
    ).toBe("Observação manual");

    expect(
      buildSessionNotes({
        elapsedSeconds: 0,
        hrSummary: null,
        manualNotes: "   ",
        includeAutoSummary: true,
      })
    ).toBeUndefined();
  });

  it("always appends valid PSE (1-10) even when includeAutoSummary is false", () => {
    expect(
      buildSessionNotes({
        elapsedSeconds: 1800,
        hrSummary,
        manualNotes: "Boa execução",
        includeAutoSummary: false,
        sessionRpe: 8,
        sessionRpeLabel: "Muito difícil",
      })
    ).toBe("PSE: 8/10 (Muito difícil) • Boa execução");

    expect(
      buildSessionNotes({
        elapsedSeconds: 0,
        hrSummary: null,
        includeAutoSummary: true,
        sessionRpe: 7,
      })
    ).toBe("PSE: 7/10");

    expect(
      buildSessionNotes({
        elapsedSeconds: 0,
        hrSummary: null,
        includeAutoSummary: true,
        sessionRpe: 12,
      })
    ).toBeUndefined();
  });
});
