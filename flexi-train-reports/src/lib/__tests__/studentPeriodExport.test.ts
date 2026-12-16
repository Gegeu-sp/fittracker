import { describe, expect, it } from "vitest";
import { computeStudentAnalytics, DEFAULT_ANALYTICS_CONFIG } from "../studentAnalytics";
import {
  buildPeriodAnalyticalSummary,
  buildPeriodCsv,
  buildPeriodParserText,
  buildPrefillParserState,
} from "../studentPeriodExport";
import { parseWorkoutTextModel } from "../workoutParserModel";
import type { WorkoutWithDetails } from "@/services/apiWorkouts";

function makeSampleWorkout(
  id: string,
  date: string,
  tipo: string,
  exercises: {
    nome: string;
    sets: { series: number; repeticoes: string; peso: number }[];
  }[],
  observacoes: string | null = null,
): WorkoutWithDetails {
  const mappedExercises = exercises.map((ex, idx) => {
    const sets = ex.sets.map((s, sIdx) => {
      const repsVal = s.repeticoes.includes("/")
        ? s.repeticoes
            .split("/")
            .map((p) => Number.parseInt(p, 10))
            .reduce((a, b) => a + b, 0)
        : Number.parseInt(s.repeticoes, 10);
      return {
        id: `${id}-e${idx}-s${sIdx}`,
        exercise_id: `${id}-e${idx}`,
        series: s.series,
        repeticoes: s.repeticoes,
        peso: s.peso,
        volume: s.series * repsVal * s.peso,
        ordem: sIdx,
        user_id: "user-1",
        created_at: `${date}T10:00:00Z`,
      };
    });
    return {
      id: `${id}-e${idx}`,
      workout_id: id,
      nome: ex.nome,
      ordem: idx,
      total_series: sets.reduce((sum, s) => sum + s.series, 0),
      user_id: "user-1",
      volume_total: sets.reduce((sum, s) => sum + s.volume, 0),
      created_at: `${date}T10:00:00Z`,
      exercise_sets: sets,
    };
  });

  return {
    id,
    aluno_id: "aluno-42",
    data_treino: date,
    tipo_treino: tipo,
    observacoes,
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

describe("studentPeriodExport", () => {
  const workouts = [
    makeSampleWorkout(
      "old-outside",
      "2026-09-01",
      "Antigo",
      [{ nome: "Leg Press", sets: [{ series: 3, repeticoes: "12", peso: 100 }] }],
    ),
    makeSampleWorkout(
      "w1",
      "2026-12-05",
      "Lower A",
      [
        {
          nome: "Agachamento livre",
          sets: [
            { series: 2, repeticoes: "10", peso: 60 },
            { series: 2, repeticoes: "8", peso: 70 },
          ],
        },
        {
          nome: "Rosca direta unilateral",
          sets: [{ series: 3, repeticoes: "10/10", peso: 8 }],
        },
      ],
      "Duração da sessão: 00:48:00 • FC Bluetooth: média 128 bpm | máx 158 bpm (90 leituras)",
    ),
    makeSampleWorkout("w2", "2026-12-12", "Lower A", [
      {
        nome: "Agachamento livre",
        sets: [{ series: 4, repeticoes: "8", peso: 75 }],
      },
    ]),
  ];

  it("generates consolidated parser text round-trip compatible with parseWorkoutTextModel", () => {
    const analytics = computeStudentAnalytics(workouts, {
      ...DEFAULT_ANALYTICS_CONFIG,
      periodPreset: "custom",
      customStartDate: "2026-12-01",
      customEndDate: "2026-12-16",
      referenceDate: new Date(2026, 11, 16),
    });

    expect(analytics.sessions.length).toBe(2);

    const consolidated = buildPeriodParserText(analytics.sessions, {
      mode: "consolidated",
    });

    const parsed = parseWorkoutTextModel(consolidated);
    expect(parsed.exercises.length).toBe(2);
    // Uses latest Agachamento livre (4x8x75 = 2400) + Rosca unilateral (3x10/10x8 = 480) = 2880
    expect(parsed.totalSets).toBe(7);
    expect(parsed.totalVolume).toBe(2880);
  });

  it("builds chronological parser output and prefill state safely", () => {
    const analytics = computeStudentAnalytics(workouts, {
      ...DEFAULT_ANALYTICS_CONFIG,
      periodPreset: "custom",
      customStartDate: "2026-12-01",
      customEndDate: "2026-12-16",
      referenceDate: new Date(2026, 11, 16),
    });

    const chrono = buildPeriodParserText(analytics.sessions, {
      mode: "chronological",
    });
    expect(chrono).toContain("=== 05/12/2026 • Lower A ===");
    expect(chrono).toContain("=== 12/12/2026 • Lower A ===");

    const prefill = buildPrefillParserState("aluno-42", analytics.sessions, {
      mode: "chronological",
      tipoTreino: "Revisão Período",
      targetDate: "2026-12-16",
    });
    expect(prefill.alunoId).toBe("aluno-42");
    expect(parseWorkoutTextModel(prefill.workoutText).exercises.length).toBe(3);
  });

  it("exports UTF-8 BOM CSV strictly scoped to filtered period rows", () => {
    const analytics = computeStudentAnalytics(workouts, {
      ...DEFAULT_ANALYTICS_CONFIG,
      periodPreset: "custom",
      customStartDate: "2026-12-01",
      customEndDate: "2026-12-16",
      referenceDate: new Date(2026, 11, 16),
    });

    const csv = buildPeriodCsv(analytics.sessions);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).not.toContain("2026-09-01");
    expect(csv).not.toContain("Leg Press");
    expect(csv).toContain("Agachamento livre");
    expect(csv).toContain("Rosca direta unilateral");

    const lines = csv.replace(/^\uFEFF/, "").split("\n");
    // 1 header + 4 set rows from Dec 05 (2+1) and Dec 12 (1)
    expect(lines.length).toBe(5);
  });

  it("formats Portuguese analytical summary respecting telemetry availability", () => {
    const analytics = computeStudentAnalytics(workouts, {
      ...DEFAULT_ANALYTICS_CONFIG,
      periodPreset: "custom",
      customStartDate: "2026-12-01",
      customEndDate: "2026-12-16",
      referenceDate: new Date(2026, 11, 16),
    });

    const summary = buildPeriodAnalyticalSummary({
      studentName: "João Silva",
      periodLabel: "01/12 a 16/12",
      analytics,
    });

    expect(summary).toContain("João Silva");
    expect(summary).toContain("Sessões: 2");
    expect(summary).toContain("FC Média (real): 128 bpm");
  });
});
