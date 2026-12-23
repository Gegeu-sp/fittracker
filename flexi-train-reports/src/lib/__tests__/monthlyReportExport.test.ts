import { describe, expect, it } from "vitest";
import {
  EMPTY_EXERCISE_CATALOG_OVERRIDES,
  mergeExerciseCatalog,
} from "@/lib/exerciseCatalog";
import {
  buildReportsCsv,
  computeStudentMonthlyReport,
  escapeCsvCell,
  formatMonthlyReportShareText,
  listAvailableMonths,
} from "@/lib/monthlyReportExport";
import type { WorkoutWithDetails } from "@/services/apiWorkouts";

function makeWorkout(
  id: string,
  date: string,
  tipoTreino: string | null,
  exercises: { nome: string; series: number; reps: string; peso: number }[],
  observacoes: string | null = null,
): WorkoutWithDetails {
  const mapped = exercises.map((ex, idx) => {
    const reps = Number.parseInt(ex.reps, 10) || 0;
    const volume = ex.series * reps * ex.peso;
    return {
      id: `${id}-ex-${idx}`,
      workout_id: id,
      nome: ex.nome,
      ordem: idx + 1,
      total_series: ex.series,
      user_id: "u1",
      volume_total: volume,
      created_at: `${date}T10:00:00Z`,
      exercise_sets: [
        {
          id: `${id}-s-${idx}`,
          exercise_id: `${id}-ex-${idx}`,
          series: ex.series,
          repeticoes: ex.reps,
          peso: ex.peso,
          volume,
          ordem: 1,
          user_id: "u1",
          created_at: `${date}T10:00:00Z`,
        },
      ],
    };
  });

  return {
    id,
    aluno_id: "a1",
    data_treino: date,
    tipo_treino: tipoTreino,
    observacoes,
    total_exercicios: mapped.length,
    total_series: mapped.reduce((s, e) => s + e.total_series, 0),
    total_repeticoes: exercises.reduce((s, e) => s + e.series * (Number.parseInt(e.reps, 10) || 0), 0),
    volume_total: mapped.reduce((s, e) => s + e.volume_total, 0),
    created_at: `${date}T10:00:00Z`,
    updated_at: `${date}T10:00:00Z`,
    user_id: "u1",
    exercises: mapped,
    aluno: { id: "a1", nome: "Carlos; Silva", email: "c@mail.com", foto_url: null },
  };
}

describe("monthlyReportExport", () => {
  const workouts = [
    makeWorkout("nov", "2026-11-10", "Peito", [{ nome: "Supino Reto", series: 3, reps: "10", peso: 60 }]),
    makeWorkout(
      "dec1",
      "2026-12-05",
      "Peito",
      [
        { nome: "supino reto", series: 3, reps: "10", peso: 70 },
        { nome: "Prancha", series: 3, reps: "45", peso: 0 }, // peso corporal -> ignora em PRs
      ],
      "PSE: 8/10 (Muito difícil)\nÓtimo foco",
    ),
    makeWorkout("dec2", "2026-12-18", "Costas", [{ nome: "Remada Curvada", series: 4, reps: "8", peso: 50 }]),
  ];

  it("lists available months including current month in descending order", () => {
    const months = listAvailableMonths(workouts, new Date(2026, 11, 22));
    expect(months.map((m) => m.yearMonth)).toEqual(["2026-12", "2026-11"]);
    expect(months[0].workoutCount).toBe(2);
    expect(months[1].workoutCount).toBe(1);
  });

  it("computes monthly stats and distinguishes PR vs first_record ignoring zero load", () => {
    const report = computeStudentMonthlyReport(workouts, "2026-12");
    expect(report.totalCount).toBe(2);
    expect(report.totalVolume).toBe(3 * 10 * 70 + 4 * 8 * 50);
    expect(report.typeBreakdown).toHaveLength(2);

    const supinoPr = report.personalRecords.find((p) => p.normalizedName === "supino reto");
    expect(supinoPr?.kind).toBe("pr");
    expect(supinoPr?.previousWeightKg).toBe(60);
    expect(supinoPr?.currentWeightKg).toBe(70);

    const remadaFirst = report.personalRecords.find((p) => p.normalizedName === "remada curvada");
    expect(remadaFirst?.kind).toBe("first_record");
    expect(remadaFirst?.previousWeightKg).toBeNull();

    // Zero load exercise must NOT appear as PR
    expect(report.personalRecords.some((p) => p.normalizedName === "prancha")).toBe(false);

    const shareText = formatMonthlyReportShareText("Carlos", report);
    expect(shareText).toContain("3.700 kg");
    expect(shareText).toContain("Novos Recordes Pessoais");
  });

  it("handles empty month safely", () => {
    const empty = computeStudentMonthlyReport(workouts, "2026-01");
    expect(empty.totalCount).toBe(0);
    expect(empty.totalVolume).toBe(0);
    expect(empty.personalRecords).toEqual([]);
  });

  it("builds pt-BR CSV with UTF-8 BOM, semicolon delimiter and RFC-4180 escaping", () => {
    expect(escapeCsvCell('a;b"c\nd')).toBe('"a;b""c\nd"');
    const csv = buildReportsCsv([workouts[1]]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("Data;Aluno;Tipo de Treino;");
    expect(csv).toContain('"Carlos; Silva"');
    expect(csv).toContain("05/12/2026");
    expect(csv).toContain(";8;");
    expect(csv).toContain('"PSE: 8/10 (Muito difícil)\nÓtimo foco"');
  });

  it("unifies exercise aliases when computing monthly PRs with catalog", () => {
    const catalog = mergeExerciseCatalog({
      ...EMPTY_EXERCISE_CATALOG_OVERRIDES,
      aliases: { "supino barra": "Supino Reto" },
    });
    const list = [
      makeWorkout("nov", "2026-11-10", "Peito", [{ nome: "Supino Barra", series: 3, reps: "10", peso: 60 }]),
      makeWorkout("dec", "2026-12-10", "Peito", [{ nome: "Supino Reto", series: 3, reps: "10", peso: 70 }]),
    ];
    const report = computeStudentMonthlyReport(list, "2026-12", catalog);
    const pr = report.personalRecords.find((item) => item.exerciseName === "Supino Reto");
    expect(pr?.kind).toBe("pr");
    expect(pr?.previousWeightKg).toBe(60);
    expect(pr?.currentWeightKg).toBe(70);
  });
});
