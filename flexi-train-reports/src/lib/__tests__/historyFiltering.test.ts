import { describe, expect, it } from "vitest";
import {
  DEFAULT_HISTORY_FILTERS,
  extractWorkoutTypes,
  filterWorkouts,
  hasActiveHistoryFilters,
  isHistoryDateRangeInvalid,
  toNormalizedSessionFromWorkout,
} from "@/lib/historyFiltering";
import type { WorkoutWithDetails } from "@/services/apiWorkouts";

function makeWorkout(
  id: string,
  alunoId: string,
  alunoNome: string,
  date: string,
  tipoTreino: string | null,
  exercises: string[],
  observacoes: string | null = null,
): WorkoutWithDetails {
  const mapped = exercises.map((nome, idx) => ({
    id: `${id}-ex-${idx}`,
    workout_id: id,
    nome,
    ordem: idx + 1,
    total_series: 3,
    user_id: "user-1",
    volume_total: 1200,
    created_at: `${date}T10:00:00Z`,
    exercise_sets: [
      {
        id: `${id}-s-${idx}`,
        exercise_id: `${id}-ex-${idx}`,
        series: 3,
        repeticoes: "10",
        peso: 40,
        volume: 1200,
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
    tipo_treino: tipoTreino,
    observacoes,
    total_exercicios: mapped.length,
    total_series: mapped.length * 3,
    total_repeticoes: mapped.length * 30,
    volume_total: mapped.length * 1200,
    created_at: `${date}T10:00:00Z`,
    updated_at: `${date}T10:00:00Z`,
    user_id: "user-1",
    exercises: mapped,
    aluno: { id: alunoId, nome: alunoNome, email: `${alunoId}@mail.com`, foto_url: null },
  };
}

describe("historyFiltering", () => {
  const refDate = new Date(2026, 11, 22);
  const sample = [
    makeWorkout("w1", "a1", "Ana Júlia", "2026-12-21", "Inferiores", ["Agachamento Búlgaro"], "PSE: 8/10 (Muito difícil)"),
    makeWorkout("w2", "a1", "Ana Júlia", "2026-12-10", "Superiores", ["Supino Reto"], "Foco em técnica"),
    makeWorkout("w3", "a2", "João Pedro", "2026-10-01", "Full Body", ["Remada Curvada"], null),
  ];

  it("extracts sorted unique workout types", () => {
    expect(extractWorkoutTypes(sample)).toEqual(["Full Body", "Inferiores", "Superiores"]);
  });

  it("filters case- and accent-insensitively across student, type, exercises and notes", () => {
    expect(
      filterWorkouts(sample, { ...DEFAULT_HISTORY_FILTERS, searchQuery: "bulgaro" }, refDate).map((w) => w.id),
    ).toEqual(["w1"]);

    expect(
      filterWorkouts(sample, { ...DEFAULT_HISTORY_FILTERS, searchQuery: "joao" }, refDate).map((w) => w.id),
    ).toEqual(["w3"]);

    expect(
      filterWorkouts(sample, { ...DEFAULT_HISTORY_FILTERS, searchQuery: "tecnica" }, refDate).map((w) => w.id),
    ).toEqual(["w2"]);
  });

  it("combines aluno, period presets and custom range validation", () => {
    expect(
      filterWorkouts(
        sample,
        { ...DEFAULT_HISTORY_FILTERS, alunoId: "a1", periodPreset: "7d" },
        refDate,
      ).map((w) => w.id),
    ).toEqual(["w1"]);

    expect(
      filterWorkouts(
        sample,
        { ...DEFAULT_HISTORY_FILTERS, tipoTreino: "Superiores", periodPreset: "30d" },
        refDate,
      ).map((w) => w.id),
    ).toEqual(["w2"]);

    const invalid = {
      ...DEFAULT_HISTORY_FILTERS,
      periodPreset: "custom" as const,
      customStartDate: "2026-12-20",
      customEndDate: "2026-12-10",
    };
    expect(isHistoryDateRangeInvalid(invalid)).toBe(true);
    expect(filterWorkouts(sample, invalid, refDate)).toEqual([]);
    expect(hasActiveHistoryFilters(DEFAULT_HISTORY_FILTERS)).toBe(false);
    expect(hasActiveHistoryFilters(invalid)).toBe(true);
  });

  it("converts WorkoutWithDetails to NormalizedSession including PSE telemetry", () => {
    const session = toNormalizedSessionFromWorkout(sample[0]);
    expect(session.id).toBe("w1");
    expect(session.exercisesCount).toBe(1);
    expect(session.tonnageKg).toBe(1200);
    expect(session.telemetry.hasRpe).toBe(true);
    expect(session.telemetry.rpe).toBe(8);
    expect(session.telemetry.rpeLabel).toBe("Muito difícil");
  });
});
