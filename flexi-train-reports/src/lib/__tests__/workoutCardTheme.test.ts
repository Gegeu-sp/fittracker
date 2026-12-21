import { describe, expect, it } from "vitest";
import { computeSafeExportScale } from "@/lib/workoutCardExport";
import {
  DEFAULT_WORKOUT_CARD_PREFS,
  WORKOUT_CARD_THEME_LIST,
  WORKOUT_CARD_THEMES,
  formatWorkoutShareText,
  getWorkoutCardPrefsKey,
  getWorkoutCardTheme,
  loadWorkoutCardPreferences,
  saveWorkoutCardPreferences,
} from "@/lib/workoutCardTheme";
import { parseWorkoutTextModel } from "@/lib/workoutParserModel";

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
  };
}

describe("workoutCardTheme", () => {
  it("provides 4 modern themes with no hardcoded third-party handle in defaults", () => {
    expect(WORKOUT_CARD_THEME_LIST).toHaveLength(4);
    expect(Object.keys(WORKOUT_CARD_THEMES)).toEqual([
      "emerald-dark",
      "midnight-gold",
      "clean-light",
      "ocean-blue",
    ]);
    expect(DEFAULT_WORKOUT_CARD_PREFS.brandHandle).toBe("");
    expect(DEFAULT_WORKOUT_CARD_PREFS.brandHandle).not.toContain("argeu");
    expect(getWorkoutCardTheme("unknown-theme").id).toBe("emerald-dark");
    expect(getWorkoutCardTheme("clean-light").isLight).toBe(true);
  });

  it("isolates card preferences strictly by userId and handles corrupted JSON", () => {
    const storage = createMemoryStorage();

    saveWorkoutCardPreferences(
      "user-a",
      {
        ...DEFAULT_WORKOUT_CARD_PREFS,
        themeId: "midnight-gold",
        displayMode: "detailed",
        brandHandle: "@personala",
        motivationalQuote: "Disciplina diária",
      },
      storage,
    );

    expect(getWorkoutCardPrefsKey("user-a")).not.toBe(getWorkoutCardPrefsKey("user-b"));
    expect(loadWorkoutCardPreferences("user-a", storage)).toMatchObject({
      themeId: "midnight-gold",
      displayMode: "detailed",
      brandHandle: "@personala",
      motivationalQuote: "Disciplina diária",
    });
    expect(loadWorkoutCardPreferences("user-b", storage)).toEqual(
      DEFAULT_WORKOUT_CARD_PREFS,
    );

    storage.setItem(getWorkoutCardPrefsKey("user-bad"), "{invalid json");
    expect(loadWorkoutCardPreferences("user-bad", storage)).toEqual(
      DEFAULT_WORKOUT_CARD_PREFS,
    );
  });

  it("formats workout share text with exercises, sets, totals, and optional handle", () => {
    const parsedWorkout = parseWorkoutTextModel("Supino reto\n3x10x60kg");
    const text = formatWorkoutShareText({
      parsedWorkout,
      studentName: "Maria Silva",
      dateFormatted: "21/12/2026",
      workoutType: "Treino A - Superiores",
      brandHandle: "@teamfit",
    });

    expect(text).toContain("TREINO — Maria Silva");
    expect(text).toContain("Treino A - Superiores");
    expect(text).toContain("Data: 21/12/2026");
    expect(text).toContain("1. Supino reto (3s • 30r • 1.800 kg)");
    expect(text).toContain("3x10 × 60 kg");
    expect(text).toContain("@teamfit");
  });

  it("computes safe export scale for normal, tall, and extreme card dimensions", () => {
    expect(computeSafeExportScale(720, 1280)).toBe(2);
    expect(computeSafeExportScale(720, 5000)).toBe(1.5);
    expect(computeSafeExportScale(720, 10000)).toBe(1);
    expect(computeSafeExportScale(0, 1280)).toBe(1);
    expect(computeSafeExportScale(Number.NaN, 1280)).toBe(1);
  });
});
