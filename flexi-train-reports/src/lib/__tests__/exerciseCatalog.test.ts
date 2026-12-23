import { describe, expect, it } from "vitest";
import {
  DEFAULT_EXERCISE_CATALOG,
  EMPTY_EXERCISE_CATALOG_OVERRIDES,
  extractLineAtCursor,
  mergeExerciseCatalog,
  normalizeCatalogKey,
  parseExerciseCatalogOverrides,
  resolveExerciseCanonical,
  suggestExercisesForQuery,
  validateAliasAddition,
} from "@/lib/exerciseCatalog";

describe("exerciseCatalog", () => {
  it("ships with a comprehensive Portuguese catalog across muscle groups", () => {
    expect(DEFAULT_EXERCISE_CATALOG.length).toBeGreaterThanOrEqual(60);
    const merged = mergeExerciseCatalog();
    expect(merged.byNormalizedName.has(normalizeCatalogKey("Supino Reto."))).toBe(true);
  });

  it("merges custom exercises, group overrides and aliases cleanly", () => {
    const overrides = parseExerciseCatalogOverrides(
      JSON.stringify({
        schemaVersion: 1,
        customExercises: [
          {
            id: "custom-1",
            canonicalName: "Supino Reto Máquina Articulada",
            primaryGroup: "Peito",
            secondaryGroups: ["Ombros"],
          },
        ],
        groupOverrides: {
          "face pull": { primaryGroup: "Ombros", secondaryGroups: ["Costas"] },
        },
        aliases: {
          "supino reto barra": "Supino Reto",
          "supino reto.": "Supino Reto",
        },
      }),
    );

    const catalog = mergeExerciseCatalog(overrides);
    const resolvedAlias = resolveExerciseCanonical("SUPINO RETO BARRA", catalog);
    expect(resolvedAlias.canonicalName).toBe("Supino Reto");
    expect(resolvedAlias.primaryGroup).toBe("Peito");
    expect(resolvedAlias.matchedByCatalog).toBe(true);

    const resolvedOverride = resolveExerciseCanonical("Face Pull", catalog);
    expect(resolvedOverride.primaryGroup).toBe("Ombros");

    const unknown = resolveExerciseCanonical("Movimento Inédito", catalog, () => "Core");
    expect(unknown.matchedByCatalog).toBe(false);
    expect(unknown.primaryGroup).toBe("Core");
  });

  it("prevents empty, self-referencing, duplicate and circular aliases", () => {
    const overrides = {
      ...EMPTY_EXERCISE_CATALOG_OVERRIDES,
      aliases: { "supino barra": "Supino Reto" },
    };
    const catalog = mergeExerciseCatalog(overrides);

    expect(validateAliasAddition(catalog, "Supino Reto", "   ").valid).toBe(false);
    expect(validateAliasAddition(catalog, "Supino Reto", "supino reto.").valid).toBe(false);
    expect(validateAliasAddition(catalog, "Supino Inclinado", "Supino Barra").valid).toBe(false);
    expect(validateAliasAddition(catalog, "Supino Reto", "Supino Inclinado").valid).toBe(false);
    expect(validateAliasAddition(catalog, "Supino Reto", "Bench Press").valid).toBe(true);
  });

  it("suggests exercises by canonical name or alias and detects series lines", () => {
    const catalog = mergeExerciseCatalog({
      ...EMPTY_EXERCISE_CATALOG_OVERRIDES,
      aliases: { "bench press": "Supino Reto" },
    });

    expect(suggestExercisesForQuery("bench", catalog).map((e) => e.canonicalName)).toEqual([
      "Supino Reto",
    ]);
    expect(suggestExercisesForQuery("a", catalog)).toEqual([]);

    const text = "Supino reto\n3x10x60kg\nAgach";
    expect(extractLineAtCursor(text, 4).isSeriesLine).toBe(false);
    expect(extractLineAtCursor(text, 15).isSeriesLine).toBe(true);
    expect(extractLineAtCursor(text, text.length).lineText).toBe("Agach");
  });
});
