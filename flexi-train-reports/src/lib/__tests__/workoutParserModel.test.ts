import { describe, expect, it } from "vitest";
import {
  findUnrecognizedWorkoutLines,
  getExerciseTotalReps,
  parseEffectiveReps,
  parseWorkoutTextModel,
  serializeWorkoutToText,
  type SerializableExercise,
} from "@/lib/workoutParserModel";

describe("parseEffectiveReps", () => {
  it("parses numeric and simple string reps", () => {
    expect(parseEffectiveReps(12)).toBe(12);
    expect(parseEffectiveReps("10")).toBe(10);
    expect(parseEffectiveReps(" 8 ")).toBe(8);
  });

  it("sums unilateral reps formatted with slash", () => {
    expect(parseEffectiveReps("10/10")).toBe(20);
    expect(parseEffectiveReps("8/8")).toBe(16);
  });

  it("returns 0 for empty or invalid values", () => {
    expect(parseEffectiveReps("")).toBe(0);
    expect(parseEffectiveReps("abc")).toBe(0);
    expect(parseEffectiveReps(0)).toBe(0);
    expect(parseEffectiveReps(-5)).toBe(0);
  });
});

describe("parseWorkoutTextModel", () => {
  it("parses multi-line exercises, unilateral sets, and comma decimals accurately", () => {
    const input = `Agachamento livre
1x12x40kg
1x10x50kg

Rosca direta unil.
2x10/10x8kg

Desenvolvimento
3x12x12,5kg`;

    const result = parseWorkoutTextModel(input);

    expect(result.exercises).toHaveLength(3);
    expect(result.exercises[0]).toMatchObject({
      name: "Agachamento livre",
      totalSets: 2,
      totalVolume: 12 * 40 + 10 * 50,
    });
    expect(getExerciseTotalReps(result.exercises[0])).toBe(22);

    expect(result.exercises[1]).toMatchObject({
      name: "Rosca direta unil.",
      totalSets: 2,
      totalVolume: 2 * 20 * 8,
    });
    expect(getExerciseTotalReps(result.exercises[1])).toBe(40);

    expect(result.exercises[2]).toMatchObject({
      name: "Desenvolvimento",
      totalSets: 3,
      totalVolume: 3 * 12 * 12.5,
    });

    expect(result.totalSets).toBe(7);
    expect(result.totalReps).toBe(22 + 40 + 36);
    expect(result.totalVolume).toBe(980 + 320 + 450);
  });

  it("supports inline single-line and traditional Portuguese formats", () => {
    const input = `Supino reto 3x12 com 80kg
Crucifixo: 3x10x18kg, 1x8x20kg
Remada baixa 4 séries de 10 com 55kg`;

    const result = parseWorkoutTextModel(input);

    expect(result.exercises).toHaveLength(3);
    expect(result.exercises[0].name).toBe("Supino reto");
    expect(result.exercises[0].totalVolume).toBe(2880);
    expect(result.exercises[1].name).toBe("Crucifixo");
    expect(result.exercises[1].totalSets).toBe(4);
    expect(result.exercises[1].totalVolume).toBe(3 * 10 * 18 + 1 * 8 * 20);
    expect(result.exercises[2].name).toBe("Remada baixa");
    expect(result.exercises[2].totalVolume).toBe(2200);
  });

  it("supports inline single set in colon/compact format", () => {
    const result = parseWorkoutTextModel("Supino 3x10x20kg");
    expect(result.exercises).toHaveLength(1);
    expect(result.exercises[0].totalSets).toBe(3);
    expect(result.exercises[0].totalVolume).toBe(600);
  });

  it("returns empty workout totals for empty or malformed text", () => {
    expect(parseWorkoutTextModel("")).toEqual({
      exercises: [],
      totalSets: 0,
      totalReps: 0,
      totalVolume: 0,
      summary: "0 exercícios • 0 séries • 0 repetições • 0.0 kg volume total",
    });

    const malformed = parseWorkoutTextModel("Apenas texto sem séries\nOutro nome");
    expect(malformed.exercises).toEqual([]);
    expect(malformed.totalSets).toBe(0);
    expect(malformed.totalReps).toBe(0);
    expect(malformed.totalVolume).toBe(0);
  });

  it("maintains exact total parity from 1 up to 25 exercises", () => {
    const lines = Array.from({ length: 25 }, (_, i) => `Exercício ${i + 1}\n3x10x${20 + i}kg`).join("\n\n");
    const result = parseWorkoutTextModel(lines);

    expect(result.exercises).toHaveLength(25);
    expect(result.totalSets).toBe(75);
    expect(result.totalReps).toBe(750);
    const expectedVolume = result.exercises.reduce((sum, ex) => sum + ex.totalVolume, 0);
    expect(result.totalVolume).toBe(expectedVolume);
  });
});

describe("serializeWorkoutToText", () => {
  it("serializes persisted exercises back to parseable text preserving totals", () => {
    const stored: SerializableExercise[] = [
      {
        nome: "Agachamento livre",
        exercise_sets: [
          { series: 2, repeticoes: "10", peso: 60 },
          { series: 1, repeticoes: "8", peso: 70 },
        ],
      },
      {
        nome: "Afundo unilateral",
        exercise_sets: [{ series: 3, repeticoes: "10/10", peso: 12 }],
      },
    ];

    const serialized = serializeWorkoutToText(stored);
    const reparsed = parseWorkoutTextModel(serialized);

    expect(reparsed.exercises).toHaveLength(2);
    expect(reparsed.totalSets).toBe(6);
    expect(reparsed.totalReps).toBe(2 * 10 + 8 + 3 * 20);
    expect(reparsed.totalVolume).toBe(2 * 10 * 60 + 8 * 70 + 3 * 20 * 12);
  });
});

describe("findUnrecognizedWorkoutLines", () => {
  it("reports missing_exercise, invalid_format, and missing_sets accurately", () => {
    const text = `3x10x40kg

Agachamento livre
3x10x60kg
linha @ invalida

Leg press 45`;

    expect(findUnrecognizedWorkoutLines(text)).toEqual([
      { lineNumber: 1, text: "3x10x40kg", reason: "missing_exercise" },
      { lineNumber: 5, text: "linha @ invalida", reason: "invalid_format" },
      { lineNumber: 7, text: "Leg press 45", reason: "missing_sets" },
    ]);
  });

  it("returns empty array for valid workouts and blank lines", () => {
    const text = `Supino reto
3x12x80kg

Rosca direta unil.
2x10/10x8kg`;
    expect(findUnrecognizedWorkoutLines(text)).toEqual([]);
  });
});
