import { describe, expect, it } from "vitest";
import {
  EMPTY_EXERCISE_CATALOG_OVERRIDES,
  mergeExerciseCatalog,
} from "../exerciseCatalog";
import {
  analyzePrilepinForExercise,
  classifyMuscleGroup,
  computeMovingAverage,
  computeStudentAnalytics,
  DEFAULT_ANALYTICS_CONFIG,
  estimate1Rm,
  getAcwrZoneStatus,
  parseSessionTelemetry,
  parseSingleSideReps,
} from "../studentAnalytics";
import type { WorkoutWithDetails } from "@/services/apiWorkouts";

function makeWorkout(
  id: string,
  date: string,
  exercises: {
    nome: string;
    sets: { series: number; repeticoes: string; peso: number }[];
  }[],
  options?: { tipo?: string | null; observacoes?: string | null },
): WorkoutWithDetails {
  const mappedExercises = exercises.map((ex, exIndex) => {
    const sets = ex.sets.map((s, sIndex) => {
      const repsNum = s.repeticoes.includes("/")
        ? s.repeticoes
            .split("/")
            .map((p) => Number.parseInt(p, 10))
            .reduce((a, b) => a + b, 0)
        : Number.parseInt(s.repeticoes, 10);
      return {
        id: `${id}-ex${exIndex}-s${sIndex}`,
        exercise_id: `${id}-ex${exIndex}`,
        series: s.series,
        repeticoes: s.repeticoes,
        peso: s.peso,
        volume: s.series * repsNum * s.peso,
        ordem: sIndex,
        user_id: "user-1",
        created_at: `${date}T10:00:00Z`,
      };
    });

    return {
      id: `${id}-ex${exIndex}`,
      workout_id: id,
      nome: ex.nome,
      ordem: exIndex,
      total_series: sets.reduce((sum, s) => sum + s.series, 0),
      user_id: "user-1",
      volume_total: sets.reduce((sum, s) => sum + s.volume, 0),
      created_at: `${date}T10:00:00Z`,
      exercise_sets: sets,
    };
  });

  return {
    id,
    aluno_id: "aluno-1",
    data_treino: date,
    tipo_treino: options?.tipo ?? "Força",
    observacoes: options?.observacoes ?? null,
    total_exercicios: mappedExercises.length,
    total_series: mappedExercises.reduce((sum, ex) => sum + ex.total_series, 0),
    total_repeticoes: 0,
    volume_total: mappedExercises.reduce((sum, ex) => sum + ex.volume_total, 0),
    created_at: `${date}T10:00:00Z`,
    updated_at: `${date}T10:00:00Z`,
    user_id: "user-1",
    exercises: mappedExercises,
  };
}

describe("studentAnalytics", () => {
  it("fills rest days with zero and returns null while moving average window is incomplete", () => {
    const sma = computeMovingAverage([100, 0, 200, 0, 100], 3, "sma");
    expect(sma).toEqual([null, null, 100, 200 / 3, 100]);

    const ewma = computeMovingAverage([100, 0, 200], 2, "ewma");
    expect(ewma[0]).toBeNull();
    expect(ewma[1]).not.toBeNull();
    expect(ewma[2]).not.toBeNull();
  });

  it("handles incomplete chronic window and chronic-zero without Infinity or NaN", () => {
    const shortHistory = [
      makeWorkout("w1", "2026-12-10", [
        { nome: "Supino Reto", sets: [{ series: 3, repeticoes: "10", peso: 80 }] },
      ]),
    ];

    const result = computeStudentAnalytics(shortHistory, {
      ...DEFAULT_ANALYTICS_CONFIG,
      periodPreset: "28d",
      chronicWindowDays: 28,
      referenceDate: new Date(2026, 11, 16),
    });

    expect(result.dailySeries.length).toBe(28);
    expect(result.dailySeries.filter((d) => !d.trained).length).toBe(27);
    expect(result.acwrStatus.key).toBe("none");
    expect(result.acwrStatus.value).toBeNull();
    expect(Number.isNaN(result.periodTotals.tonnageKg)).toBe(false);

    // Zero load workout should not divide by zero when chronic window warms up
    const zeroLoadHistory = [
      makeWorkout("w0", "2026-11-10", [
        { nome: "Prancha", sets: [{ series: 3, repeticoes: "30", peso: 0 }] },
      ]),
    ];
    const zeroResult = computeStudentAnalytics(zeroLoadHistory, {
      ...DEFAULT_ANALYTICS_CONFIG,
      periodPreset: "all",
      metric: "tonnage",
      chronicWindowDays: 28,
      referenceDate: new Date(2026, 11, 16),
    });
    expect(zeroResult.acwrStatus.value).toBeNull();
    expect(getAcwrZoneStatus(null).label).toBe("Sem base");
  });

  it("computes coupled vs uncoupled ACWR and classifies zones accurately", () => {
    const workouts: WorkoutWithDetails[] = [];
    // 28 days of regular workouts up to 2026-12-09 (each 1000 kg), then 7 heavy days up to 2026-12-16 (each 2000 kg)
    for (let i = 0; i < 35; i++) {
      const date = new Date(2026, 10, 12 + i);
      const iso = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
      const weight = i >= 28 ? 200 : 100;
      workouts.push(
        makeWorkout(`w-${i}`, iso, [
          { nome: "Agachamento Livre", sets: [{ series: 1, repeticoes: "10", peso: weight }] },
        ]),
      );
    }

    const coupled = computeStudentAnalytics(workouts, {
      ...DEFAULT_ANALYTICS_CONFIG,
      periodPreset: "28d",
      acuteWindowDays: 7,
      chronicWindowDays: 28,
      uncoupledChronic: false,
      referenceDate: new Date(2026, 11, 16),
    });

    const uncoupled = computeStudentAnalytics(workouts, {
      ...DEFAULT_ANALYTICS_CONFIG,
      periodPreset: "28d",
      acuteWindowDays: 7,
      chronicWindowDays: 28,
      uncoupledChronic: true,
      referenceDate: new Date(2026, 11, 16),
    });

    // Coupled chronic avg includes the heavy week (21*1000 + 7*2000)/28 = 1250 => 2000/1250 = 1.6
    expect(coupled.acwrStatus.value).toBeCloseTo(1.6, 2);
    expect(coupled.acwrStatus.key).toBe("risk");
    // Uncoupled chronic avg excludes the acute 7 days => 1000 => 2000/1000 = 2.0
    expect(uncoupled.acwrStatus.value).toBeCloseTo(2.0, 2);
  });

  it("estimates 1RM properly for normal and unilateral (10/10) sets and flags >12 reps", () => {
    expect(parseSingleSideReps("10/10")).toBe(10);
    expect(parseSingleSideReps("15")).toBe(15);

    expect(estimate1Rm(100, 1, "epley")).toBe(100);
    expect(estimate1Rm(100, 10, "epley")).toBeCloseTo(133.333, 2);
    expect(estimate1Rm(100, 10, "brzycki")).toBeCloseTo(133.333, 2);
    expect(estimate1Rm(100, 10, "lombardi")).toBeCloseTo(125.89, 2);

    const highRep = computeStudentAnalytics(
      [
        makeWorkout("wh", "2026-12-15", [
          {
            nome: "Rosca direta unilateral",
            sets: [{ series: 2, repeticoes: "15/15", peso: 10 }],
          },
        ]),
      ],
      {
        ...DEFAULT_ANALYTICS_CONFIG,
        periodPreset: "28d",
        referenceDate: new Date(2026, 11, 16),
      },
    );

    expect(highRep.strengthSummaries[0].hasHighRepWarning).toBe(true);
    // 10 * (1 + 15/30) = 15 kg (not inflated by 30 reps)
    expect(highRep.strengthSummaries[0].current1Rm).toBeCloseTo(15, 2);
    expect(highRep.periodTotals.repsCount).toBe(60); // 2 * (15+15)
  });

  it("classifies known exercises and maps unrecognized names to Outros / Geral", () => {
    expect(classifyMuscleGroup("Agachamento livre")).toBe("Quadríceps");
    expect(classifyMuscleGroup("Supino inclinado halteres")).toBe("Peito");
    expect(classifyMuscleGroup("Puxada frontal neutra")).toBe("Costas");
    expect(classifyMuscleGroup("Movimento especial X9")).toBe("Outros / Geral");
  });

  it("evaluates Prilepin zones for classic, hypertrophy x2, and <55% intensities", () => {
    const workout = makeWorkout("wp", "2026-12-15", [
      {
        nome: "Agachamento livre",
        sets: [{ series: 4, repeticoes: "6", peso: 75 }], // 75% of 100kg, 24 total reps
      },
      {
        nome: "Leg press",
        sets: [{ series: 3, repeticoes: "12", peso: 40 }], // 40% of 100kg (<55%)
      },
    ]);

    const analytics = computeStudentAnalytics([workout], {
      ...DEFAULT_ANALYTICS_CONFIG,
      periodPreset: "28d",
      referenceDate: new Date(2026, 11, 16),
    });

    const session = analytics.sessions[0];
    const squatClassic = analyzePrilepinForExercise(
      session,
      session.exercises[0],
      100,
      false,
    );
    expect(squatClassic.zoneLabel).toBe("70–80%");
    expect(squatClassic.recommendedRange).toEqual([12, 24]);
    expect(squatClassic.status).toBe("optimal");

    // 32 reps would exceed classic 24, but fit inside hypertrophy x2 (24-48)
    const highVolSession = {
      ...session,
      exercises: [
        {
          ...session.exercises[0],
          totalReps: 32,
        },
      ],
    };
    expect(
      analyzePrilepinForExercise(highVolSession, highVolSession.exercises[0], 100, false)
        .status,
    ).toBe("excess");
    expect(
      analyzePrilepinForExercise(highVolSession, highVolSession.exercises[0], 100, true)
        .status,
    ).toBe("optimal");

    const lightAnalysis = analyzePrilepinForExercise(
      session,
      session.exercises[1],
      100,
      false,
    );
    expect(lightAnalysis.status).toBe("below_55");
  });

  it("extracts real telemetry from observacoes without inventing values when absent", () => {
    const empty = parseSessionTelemetry("Treino sem sensores");
    expect(empty.hasDuration).toBe(false);
    expect(empty.hasHeartRate).toBe(false);
    expect(empty.avgHrBpm).toBeNull();
    expect(empty.durationMinutes).toBeNull();

    const real = parseSessionTelemetry(
      "Duração da sessão: 00:52:30 • FC Bluetooth: média 134 bpm | máx 168 bpm (210 leituras) • Foco força",
    );
    expect(real.hasDuration).toBe(true);
    expect(real.durationSeconds).toBe(3150);
    expect(real.durationMinutes).toBe(52.5);
    expect(real.hasHeartRate).toBe(true);
    expect(real.avgHrBpm).toBe(134);
    expect(real.maxHrBpm).toBe(168);
    expect(real.hrSampleCount).toBe(210);
  });

  it("reconciles set-by-set, daily, and weekly totals within 0.01 and guards invalid custom date ranges", () => {
    const workouts = [
      makeWorkout("w1", "2026-12-01", [
        { nome: "Agachamento livre", sets: [{ series: 3, repeticoes: "10", peso: 80 }] },
        { nome: "Rosca unilateral", sets: [{ series: 2, repeticoes: "10/10", peso: 12.5 }] },
      ]),
      makeWorkout("w2", "2026-12-10", [
        { nome: "Supino reto", sets: [{ series: 4, repeticoes: "8", peso: 70 }] },
      ]),
    ];

    const valid = computeStudentAnalytics(workouts, {
      ...DEFAULT_ANALYTICS_CONFIG,
      periodPreset: "custom",
      customStartDate: "2026-12-01",
      customEndDate: "2026-12-16",
      referenceDate: new Date(2026, 11, 16),
    });

    expect(valid.dateRangeError).toBeNull();
    expect(valid.reconciliation.every((row) => row.matches)).toBe(true);
    expect(valid.pareto80Count).toBeGreaterThanOrEqual(1);

    const invalidRange = computeStudentAnalytics(workouts, {
      ...DEFAULT_ANALYTICS_CONFIG,
      periodPreset: "custom",
      customStartDate: "2026-12-20",
      customEndDate: "2026-12-10",
      referenceDate: new Date(2026, 11, 16),
    });
    expect(invalidRange.dateRangeError).toBeTruthy();
    expect(invalidRange.sessions.length).toBe(0);
  });

  it("extracts valid PSE (1-10) with or without label and ignores out-of-range values", () => {
    const withLabel = parseSessionTelemetry(
      "Duração da sessão: 00:45:00 • PSE: 8/10 (Muito difícil) • Boa técnica",
    );
    expect(withLabel.hasRpe).toBe(true);
    expect(withLabel.rpe).toBe(8);
    expect(withLabel.rpeLabel).toBe("Muito difícil");

    const withoutLabel = parseSessionTelemetry("pse: 6/10");
    expect(withoutLabel.hasRpe).toBe(true);
    expect(withoutLabel.rpe).toBe(6);
    expect(withoutLabel.rpeLabel).toBeNull();

    const invalidZero = parseSessionTelemetry("PSE: 0/10 (Inválido)");
    expect(invalidZero.hasRpe).toBe(false);
    expect(invalidZero.rpe).toBeNull();

    const invalidHigh = parseSessionTelemetry("PSE: 11/10 (Inválido)");
    expect(invalidHigh.hasRpe).toBe(false);
    expect(invalidHigh.rpe).toBeNull();
  });

  it("consolidates exercise aliases and group overrides retroactively when catalog is supplied", () => {
    const catalog = mergeExerciseCatalog({
      ...EMPTY_EXERCISE_CATALOG_OVERRIDES,
      aliases: { "supino reto barra": "Supino Reto" },
      groupOverrides: { "supino reto": { primaryGroup: "Peito", secondaryGroups: ["Braços"] } },
    });

    const workouts = [
      makeWorkout("w1", "2026-12-01", [
        { nome: "Supino Reto Barra", sets: [{ series: 3, repeticoes: "10", peso: 60 }] },
      ]),
      makeWorkout("w2", "2026-12-10", [
        { nome: "Supino Reto", sets: [{ series: 3, repeticoes: "10", peso: 70 }] },
      ]),
    ];

    const result = computeStudentAnalytics(
      workouts,
      {
        ...DEFAULT_ANALYTICS_CONFIG,
        periodPreset: "all",
        referenceDate: new Date(2026, 11, 22),
      },
      catalog,
    );

    expect(result.exerciseRanking).toHaveLength(1);
    expect(result.exerciseRanking[0].exerciseName).toBe("Supino Reto");
    expect(result.muscleWeeklyTotals.Peito).toBeGreaterThan(0);
  });
});
