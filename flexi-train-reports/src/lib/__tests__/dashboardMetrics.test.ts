import { describe, expect, it } from "vitest";
import type { Database } from "@/integrations/supabase/types";
import type { WorkoutWithDetails } from "@/services/apiWorkouts";
import {
  computeDashboardOverview,
  computeHistoryStats,
  computeReportsSummary,
} from "../dashboardMetrics";

type AlunoRow = Database["public"]["Tables"]["alunos"]["Row"];

function makeStudent(
  id: string,
  nome: string,
  status: "ativo" | "pausado" | "inativo" = "ativo",
): AlunoRow {
  return {
    id,
    nome,
    email: `${id}@example.com`,
    telefone: null,
    whatsapp: null,
    status,
    foto_url: null,
    objetivo: null,
    created_at: "2026-10-01T10:00:00Z",
    updated_at: "2026-10-01T10:00:00Z",
    user_id: "user-1",
  };
}

function makeWorkout(
  id: string,
  alunoId: string,
  alunoNome: string,
  date: string,
  exerciseNames: string[],
  volume = 1000,
): WorkoutWithDetails {
  const exercises = exerciseNames.map((nome, idx) => ({
    id: `${id}-ex-${idx}`,
    workout_id: id,
    nome,
    ordem: idx + 1,
    total_series: 3,
    user_id: "user-1",
    volume_total: volume / Math.max(1, exerciseNames.length),
    created_at: `${date}T10:00:00Z`,
    exercise_sets: [
      {
        id: `${id}-set-${idx}`,
        exercise_id: `${id}-ex-${idx}`,
        series: 3,
        repeticoes: "10",
        peso: 40,
        volume: volume / Math.max(1, exerciseNames.length),
        ordem: 1,
        user_id: "user-1",
        created_at: `${date}T10:00:00Z`,
      },
    ],
  }));

  return {
    id,
    aluno_id: alunoId,
    data_treino: date,
    tipo_treino: "Força",
    observacoes: null,
    total_exercicios: exercises.length,
    total_series: exercises.length * 3,
    total_repeticoes: exercises.length * 30,
    volume_total: volume,
    created_at: `${date}T10:00:00Z`,
    updated_at: `${date}T10:00:00Z`,
    user_id: "user-1",
    exercises,
    aluno: {
      id: alunoId,
      nome: alunoNome,
      email: `${alunoId}@example.com`,
      foto_url: null,
    },
  };
}

describe("dashboardMetrics", () => {
  const refDate = new Date(2026, 11, 16, 22, 30, 0); // 2026-12-16 22:30 local (UTC-3 test)

  it("separates ativo, pausado and inativo and aligns 7d KPI with 14d chart", () => {
    const students = [
      makeStudent("a1", "Ana Ativa", "ativo"),
      makeStudent("a2", "Bruno Inativo Tempo", "ativo"),
      makeStudent("p1", "Carlos Pausado", "pausado"),
      makeStudent("i1", "Diana Inativa", "inativo"),
    ];

    const workouts = [
      makeWorkout("w1", "a1", "Ana Ativa", "2026-12-16", ["Supino Reto"]),
      makeWorkout("w2", "a1", "Ana Ativa", "2026-12-14", ["Agachamento Livre"]),
      makeWorkout("w3", "a1", "Ana Ativa", "2026-12-09", ["Remada Curvada"]),
      makeWorkout("w4", "a2", "Bruno Inativo Tempo", "2026-12-01", ["Leg Press"]),
      makeWorkout("w5", "p1", "Carlos Pausado", "2026-12-12", ["Rosca Direta"]),
    ];

    const overview = computeDashboardOverview(students, workouts, refDate);

    expect(overview.portfolio).toEqual({
      total: 4,
      active: 2,
      paused: 1,
      inactive: 1,
    });

    // Últimos 7 dias = 2026-12-10 até 2026-12-16 -> w1, w2, w5 (3 sessões)
    expect(overview.sessionsLast7Days).toBe(3);
    // 7 dias anteriores = 2026-12-03 até 2026-12-09 -> w3 (1 sessão)
    expect(overview.sessionsPrev7Days).toBe(1);
    expect(overview.sessionsDelta7d).toBe(2);

    // Soma das últimas 7 barras do gráfico de 14 dias deve bater exatamente com sessionsLast7Days
    const last7ChartSum = overview.dailySessionsSeries
      .slice(-7)
      .reduce((sum, pt) => sum + pt.sessionsCount, 0);
    expect(last7ChartSum).toBe(overview.sessionsLast7Days);

    // Adesão considera apenas alunos ativos que treinaram nos últimos 7d (Ana=1 de 2 ativos => 50%)
    expect(overview.engagedActiveStudents7d).toBe(1);
    expect(overview.adherenceRate7d).toBe(50);

    // Bruno está ativo e tem 15 dias sem treinar -> alerta no Radar; Pausado/Inativo NÃO geram falso alerta
    expect(
      overview.attentionAlerts.some(
        (alert) => alert.alunoId === "a2" && alert.type === "inactivity" && alert.severity === "danger",
      ),
    ).toBe(true);
    expect(
      overview.attentionAlerts.some((alert) => alert.alunoId === "p1" || alert.alunoId === "i1"),
    ).toBe(false);
  });

  it("handles empty portfolio safely without NaN or Infinity", () => {
    const overview = computeDashboardOverview([], [], refDate);
    expect(overview.adherenceRate7d).toBe(0);
    expect(overview.sessionsLast7Days).toBe(0);
    expect(overview.dailySessionsSeries).toHaveLength(14);
    expect(overview.attentionStudentCount).toBe(0);
  });

  it("computes reports using local calendar dates, trained-only ranking and normalized exercises", () => {
    const students = [
      makeStudent("a1", "Ana Ativa", "ativo"),
      makeStudent("a2", "Bruno Sem Treino", "ativo"),
    ];
    const workouts = [
      makeWorkout("w1", "a1", "Ana Ativa", "2026-12-16", ["Supino Reto", "Crucifixo"]),
      makeWorkout("w2", "a1", "Ana Ativa", "2026-12-10", ["supino reto ", "Leg Press"]),
      makeWorkout("w3", "a1", "Ana Ativa", "2026-11-01", ["Remada"]),
    ];

    const summary = computeReportsSummary(students, workouts, 7, refDate);
    expect(summary.startDate).toBe("2026-12-10");
    expect(summary.endDate).toBe("2026-12-16");
    expect(summary.totalWorkouts).toBe(2);
    expect(summary.studentsTrainedCount).toBe(1);
    expect(summary.topActiveStudents).toHaveLength(1);
    expect(summary.topActiveStudents[0].nome).toBe("Ana Ativa");
    expect(summary.topExercises[0].count).toBe(2);
    expect(summary.topExercises[0].name.toLowerCase()).toBe("supino reto");
    expect(summary.weeklySessionsSeries.length).toBeGreaterThan(0);
  });

  it("counts distinct normalized exercises and exact volume in computeHistoryStats", () => {
    const workouts = [
      makeWorkout("w1", "a1", "Ana", "2026-12-15", ["Supino Reto", "Rosca Direta"], 800),
      makeWorkout("w2", "a1", "Ana", "2026-12-16", ["supino reto", "Agachamento"], 1200),
    ];

    const stats = computeHistoryStats(workouts);
    expect(stats).toEqual({
      totalWorkouts: 2,
      totalVolume: 2000,
      uniqueExercisesCount: 3,
    });
  });

  it("filters computeReportsSummary by optional alunoId without breaking existing callers", () => {
    const students = [
      makeStudent("a1", "Ana Ativa", "ativo"),
      makeStudent("a2", "Bruno Ativo", "ativo"),
    ];
    const workouts = [
      makeWorkout("w1", "a1", "Ana Ativa", "2026-12-16", ["Supino Reto"], 1000),
      makeWorkout("w2", "a2", "Bruno Ativo", "2026-12-15", ["Agachamento"], 2000),
    ];

    const allSummary = computeReportsSummary(students, workouts, 7, refDate);
    expect(allSummary.totalWorkouts).toBe(2);
    expect(allSummary.totalRegisteredStudents).toBe(2);

    const anaSummary = computeReportsSummary(students, workouts, 7, refDate, "a1");
    expect(anaSummary.totalWorkouts).toBe(1);
    expect(anaSummary.totalRegisteredStudents).toBe(1);
    expect(anaSummary.topActiveStudents[0].nome).toBe("Ana Ativa");
    expect(anaSummary.topExercises[0].name).toBe("Supino Reto");
  });
});
