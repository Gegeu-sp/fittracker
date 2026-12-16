import { describe, expect, it } from "vitest";
import {
  STUDENT_OBJECTIVE_OPTIONS,
  matchesObjectiveSearch,
  parseStudentObjectives,
  serializeStudentObjectives,
} from "../studentObjectives";

describe("studentObjectives", () => {
  it("exposes the 9 canonical student objective options", () => {
    expect(STUDENT_OBJECTIVE_OPTIONS).toHaveLength(9);
    expect(STUDENT_OBJECTIVE_OPTIONS).toEqual([
      "Hipertrofia",
      "Emagrecimento",
      "Força",
      "Condicionamento Físico",
      "Definição Muscular",
      "Saúde e Bem-Estar",
      "Reabilitação / Prevenção de Lesões",
      "Mobilidade e Flexibilidade",
      "Performance Esportiva",
    ]);
  });

  it("returns empty structures for null, undefined, or blank objectives", () => {
    expect(parseStudentObjectives(null)).toEqual({
      selected: [],
      customText: "",
      allItems: [],
    });
    expect(parseStudentObjectives(undefined)).toEqual({
      selected: [],
      customText: "",
      allItems: [],
    });
    expect(parseStudentObjectives("   \n  ")).toEqual({
      selected: [],
      customText: "",
      allItems: [],
    });
  });

  it("parses canonical bullet-separated strings preserving catalog order", () => {
    const parsed = parseStudentObjectives(
      "Força • Hipertrofia • Condicionamento Físico",
    );

    expect(parsed.selected).toEqual([
      "Hipertrofia",
      "Força",
      "Condicionamento Físico",
    ]);
    expect(parsed.customText).toBe("");
    expect(parsed.allItems).toEqual([
      "Hipertrofia",
      "Força",
      "Condicionamento Físico",
    ]);
  });

  it("parses legacy comma/semicolon strings, deduplicates, and preserves custom text", () => {
    const parsed = parseStudentObjectives(
      "hipertrofia, forca; Ganhar massa e melhorar postura, HIPERTROFIA\nPós-operatório joelho",
    );

    expect(parsed.selected).toEqual(["Hipertrofia", "Força"]);
    expect(parsed.customText).toBe(
      "Ganhar massa e melhorar postura, Pós-operatório joelho",
    );
    expect(parsed.allItems).toEqual([
      "Hipertrofia",
      "Força",
      "Ganhar massa e melhorar postura",
      "Pós-operatório joelho",
    ]);
  });

  it("preserves purely custom free-text legacy objectives intact", () => {
    const parsed = parseStudentObjectives("Ganhar massa e melhorar postura");
    expect(parsed).toEqual({
      selected: [],
      customText: "Ganhar massa e melhorar postura",
      allItems: ["Ganhar massa e melhorar postura"],
    });
  });

  it("serializes empty selection and custom text to null", () => {
    expect(serializeStudentObjectives([], "")).toBeNull();
    expect(serializeStudentObjectives([], "   ")).toBeNull();
  });

  it("round-trips catalog and custom objectives using bullet separator", () => {
    const serialized = serializeStudentObjectives(
      ["Força", "Hipertrofia"],
      "Pós-operatório joelho, forca",
    );

    expect(serialized).toBe("Hipertrofia • Força • Pós-operatório joelho");
    expect(parseStudentObjectives(serialized)).toEqual({
      selected: ["Hipertrofia", "Força"],
      customText: "Pós-operatório joelho",
      allItems: ["Hipertrofia", "Força", "Pós-operatório joelho"],
    });
  });

  it("matches objective searches ignoring accents and casing", () => {
    expect(matchesObjectiveSearch("Definição Muscular", "definicao")).toBe(true);
    expect(
      matchesObjectiveSearch("Hipertrofia • Preparação corrida 10km", "CORRIDA"),
    ).toBe(true);
    expect(matchesObjectiveSearch("Emagrecimento", "hipertrofia")).toBe(false);
    expect(matchesObjectiveSearch(null, "hipertrofia")).toBe(false);
    expect(matchesObjectiveSearch(null, "   ")).toBe(true);
  });
});
