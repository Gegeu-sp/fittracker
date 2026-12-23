import { describe, expect, it } from "vitest";
import {
  EMPTY_EXERCISE_CATALOG_OVERRIDES,
  mergeExerciseCatalog,
} from "@/lib/exerciseCatalog";
import {
  PSE_SCALE,
  adjustWorkoutSetInText,
  findLastExerciseExecutionMap,
  formatPseSummary,
  getPseEntry,
  normalizeExerciseKey,
} from "@/lib/sessionLiveHelpers";
import { parseWorkoutTextModel } from "@/lib/workoutParserModel";
import type { WorkoutWithDetails } from "@/services/apiWorkouts";

function makeHistoryWorkout(
  id: string,
  date: string,
  createdAt: string,
  exercises: { nome: string; series: number; reps: string; peso: number }[],
): WorkoutWithDetails {
  return {
    id,
    aluno_id: "a1",
    data_treino: date,
    tipo_treino: "Treino A",
    observacoes: null,
    total_exercicios: exercises.length,
    total_series: exercises.reduce((s, e) => s + e.series, 0),
    total_repeticoes: 0,
    volume_total: 0,
    created_at: createdAt,
    updated_at: createdAt,
    user_id: "u1",
    exercises: exercises.map((ex, idx) => ({
      id: `${id}-ex-${idx}`,
      workout_id: id,
      nome: ex.nome,
      ordem: idx + 1,
      total_series: ex.series,
      user_id: "u1",
      volume_total: 0,
      created_at: createdAt,
      exercise_sets: [
        {
          id: `${id}-s-${idx}`,
          exercise_id: `${id}-ex-${idx}`,
          series: ex.series,
          repeticoes: ex.reps,
          peso: ex.peso,
          volume: 0,
          ordem: 1,
          user_id: "u1",
          created_at: createdAt,
        },
      ],
    })),
  };
}

describe("sessionLiveHelpers", () => {
  it("exposes valid CR-10 PSE scale and formats summary cleanly", () => {
    expect(PSE_SCALE).toHaveLength(10);
    expect(getPseEntry(8)?.label).toBe("Muito difícil");
    expect(getPseEntry(0)).toBeNull();
    expect(getPseEntry(11)).toBeNull();
    expect(formatPseSummary(7)).toBe("PSE: 7/10 (Difícil)");
    expect(formatPseSummary(null)).toBeNull();
  });

  it("finds the most recent execution per exercise ignoring case and accents", () => {
    const history = [
      makeHistoryWorkout("old", "2026-12-01", "2026-12-01T10:00:00Z", [
        { nome: "Supino Reto", series: 3, reps: "10", peso: 50 },
        { nome: "Rosca Búlgara", series: 3, reps: "12", peso: 10 },
      ]),
      makeHistoryWorkout("new", "2026-12-15", "2026-12-15T10:00:00Z", [
        { nome: "supino reto", series: 4, reps: "8", peso: 60 },
      ]),
    ];

    const map = findLastExerciseExecutionMap(history);
    const supino = map.get(normalizeExerciseKey("SUPINO RETO"));
    expect(supino?.date).toBe("2026-12-15");
    expect(supino?.bestWeightKg).toBe(60);
    expect(supino?.setsSummary).toBe("4×8×60 kg");

    const rosca = map.get(normalizeExerciseKey("rosca bulgara"));
    expect(rosca?.date).toBe("2026-12-01");
    expect(rosca?.bestWeightKg).toBe(10);
  });

  it("adjusts weight and reps quickly with clamping and unilateral preservation", () => {
    const text = "Supino reto\n3x10x60kg\n\nRosca unil.\n2x10/10x8kg";

    const heavier = adjustWorkoutSetInText(text, {
      exerciseIndex: 0,
      setIndex: 0,
      field: "weight",
      delta: 2,
    });
    expect(parseWorkoutTextModel(heavier).exercises[0].details[0].weight).toBe(62);

    const clampedWeight = adjustWorkoutSetInText(text, {
      exerciseIndex: 1,
      setIndex: 0,
      field: "weight",
      delta: -20,
    });
    expect(parseWorkoutTextModel(clampedWeight).exercises[1].details[0].weight).toBe(0);

    const moreRepsUnilateral = adjustWorkoutSetInText(text, {
      exerciseIndex: 1,
      setIndex: 0,
      field: "reps",
      delta: 2,
    });
    expect(parseWorkoutTextModel(moreRepsUnilateral).exercises[1].details[0].reps).toBe("12/12");

    const clampedReps = adjustWorkoutSetInText(text, {
      exerciseIndex: 1,
      setIndex: 0,
      field: "reps",
      delta: -50,
    });
    expect(parseWorkoutTextModel(clampedReps).exercises[1].details[0].reps).toBe("1/1");

    // Out of bounds leaves text unchanged
    expect(
      adjustWorkoutSetInText(text, {
        exerciseIndex: 9,
        setIndex: 0,
        field: "weight",
        delta: 2,
      }),
    ).toBe(text);
  });

  it("resolves aliases via catalog when finding the last exercise execution", () => {
    const catalog = mergeExerciseCatalog({
      ...EMPTY_EXERCISE_CATALOG_OVERRIDES,
      aliases: { "bench press": "Supino Reto" },
    });
    const history = [
      makeHistoryWorkout("w1", "2026-12-12", "2026-12-12T10:00:00Z", [
        { nome: "Bench Press", series: 3, reps: "8", peso: 80 },
      ]),
    ];
    const map = findLastExerciseExecutionMap(history, undefined, catalog);
    const ref = map.get("supino reto");
    expect(ref?.exerciseName).toBe("Supino Reto");
    expect(ref?.bestWeightKg).toBe(80);
  });
});
