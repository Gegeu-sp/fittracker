import {
  classifyMuscleGroup,
  estimate1Rm,
  parseSessionTelemetry,
  parseSingleSideReps,
  type NormalizedExercise,
  type NormalizedSession,
  type NormalizedSet,
} from "@/lib/studentAnalytics";
import { parseEffectiveReps } from "@/lib/workoutParserModel";
import { formatLocalIsoDate } from "@/lib/weeklyVolume";
import type { WorkoutWithDetails } from "@/services/apiWorkouts";

export type HistoryPeriodPreset = "7d" | "30d" | "90d" | "all" | "custom";

export interface HistoryFilterState {
  searchQuery: string;
  alunoId: string;
  periodPreset: HistoryPeriodPreset;
  customStartDate: string;
  customEndDate: string;
  tipoTreino: string;
}

export const DEFAULT_HISTORY_FILTERS: HistoryFilterState = {
  searchQuery: "",
  alunoId: "all",
  periodPreset: "all",
  customStartDate: "",
  customEndDate: "",
  tipoTreino: "all",
};

export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function extractWorkoutTypes(workouts: WorkoutWithDetails[]): string[] {
  const unique = new Set<string>();
  for (const workout of workouts) {
    const label = workout.tipo_treino?.trim();
    if (label) {
      unique.add(label);
    }
  }
  return Array.from(unique).sort((a, b) => a.localeCompare(b, "pt-BR"));
}

export function isHistoryDateRangeInvalid(
  filters: Pick<
    HistoryFilterState,
    "periodPreset" | "customStartDate" | "customEndDate"
  >,
): boolean {
  if (filters.periodPreset !== "custom") return false;
  if (!filters.customStartDate || !filters.customEndDate) return false;
  return filters.customStartDate > filters.customEndDate;
}

export function hasActiveHistoryFilters(filters: HistoryFilterState): boolean {
  return (
    filters.searchQuery.trim().length > 0 ||
    (Boolean(filters.alunoId) && filters.alunoId !== "all") ||
    filters.periodPreset !== "all" ||
    Boolean(filters.customStartDate) ||
    Boolean(filters.customEndDate) ||
    (Boolean(filters.tipoTreino) && filters.tipoTreino !== "all")
  );
}

function getDateOnly(iso: string | null | undefined): string {
  return (iso || "").split("T")[0];
}

function addDays(base: Date, delta: number): Date {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + delta);
}

export function filterWorkouts(
  workouts: WorkoutWithDetails[],
  filters: HistoryFilterState,
  referenceDate: Date = new Date(),
): WorkoutWithDetails[] {
  if (isHistoryDateRangeInvalid(filters)) {
    return [];
  }

  const todayMidnight = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );
  const endToday = formatLocalIsoDate(todayMidnight);

  let minDate = "";
  let maxDate = "";

  if (filters.periodPreset === "7d") {
    minDate = formatLocalIsoDate(addDays(todayMidnight, -6));
    maxDate = endToday;
  } else if (filters.periodPreset === "30d") {
    minDate = formatLocalIsoDate(addDays(todayMidnight, -29));
    maxDate = endToday;
  } else if (filters.periodPreset === "90d") {
    minDate = formatLocalIsoDate(addDays(todayMidnight, -89));
    maxDate = endToday;
  } else if (filters.periodPreset === "custom") {
    minDate = filters.customStartDate || "";
    maxDate = filters.customEndDate || "";
  }

  const normalizedQuery = normalizeSearchText(filters.searchQuery);

  return workouts.filter((workout) => {
    if (filters.alunoId && filters.alunoId !== "all" && workout.aluno_id !== filters.alunoId) {
      return false;
    }

    if (filters.tipoTreino && filters.tipoTreino !== "all") {
      if ((workout.tipo_treino || "").trim() !== filters.tipoTreino) {
        return false;
      }
    }

    const workoutDate = getDateOnly(workout.data_treino);
    if (minDate && workoutDate < minDate) return false;
    if (maxDate && workoutDate > maxDate) return false;

    if (normalizedQuery) {
      const haystackParts = [
        workout.aluno?.nome || "",
        workout.tipo_treino || "",
        workout.observacoes || "",
        ...(workout.exercises || []).map((ex) => ex.nome || ""),
      ];
      const matches = haystackParts.some((part) =>
        normalizeSearchText(part).includes(normalizedQuery),
      );
      if (!matches) return false;
    }

    return true;
  });
}

export function toNormalizedSessionFromWorkout(
  workout: WorkoutWithDetails,
): NormalizedSession {
  const exercises: NormalizedExercise[] = (workout.exercises || []).map((exercise) => {
    const sets: NormalizedSet[] = (exercise.exercise_sets || []).map((s) => {
      const effectiveReps = parseEffectiveReps(s.repeticoes);
      const singleSideReps = parseSingleSideReps(s.repeticoes);
      const weightKg = Number(s.peso) || 0;
      const series = Number(s.series) || 0;
      const totalReps = series * effectiveReps;
      const volumeKg = Number(s.volume) || series * effectiveReps * weightKg;
      const estimated1RmKg = estimate1Rm(weightKg, singleSideReps, "epley");

      return {
        series,
        repeticoesRaw: s.repeticoes,
        effectiveRepsPerSet: effectiveReps,
        singleSideRepsPerSet: singleSideReps,
        totalReps,
        weightKg,
        volumeKg,
        estimated1RmKg,
        isHighRepLowPrecision: singleSideReps > 12,
      };
    });

    const setsCount = sets.reduce((sum, s) => sum + s.series, 0);
    const totalReps = sets.reduce((sum, s) => sum + s.totalReps, 0);
    const tonnageKg = sets.reduce((sum, s) => sum + s.volumeKg, 0);
    const bestEstimated1RmKg = sets.reduce(
      (best, s) => (s.estimated1RmKg > best ? s.estimated1RmKg : best),
      0,
    );

    return {
      id: exercise.id,
      name: exercise.nome,
      normalizedName: normalizeSearchText(exercise.nome),
      muscleGroup: classifyMuscleGroup(exercise.nome),
      setsCount,
      totalReps,
      tonnageKg,
      bestEstimated1RmKg,
      hasHighRepSets: sets.some((s) => s.isHighRepLowPrecision),
      sets,
    };
  });

  const setsCount =
    exercises.length > 0
      ? exercises.reduce((sum, ex) => sum + ex.setsCount, 0)
      : Number(workout.total_series) || 0;
  const repsCount =
    exercises.length > 0
      ? exercises.reduce((sum, ex) => sum + ex.totalReps, 0)
      : Number(workout.total_repeticoes) || 0;
  const tonnageKg =
    Number(workout.volume_total) || exercises.reduce((sum, ex) => sum + ex.tonnageKg, 0);

  return {
    id: workout.id,
    date: getDateOnly(workout.data_treino),
    tipoTreino: workout.tipo_treino,
    observacoes: workout.observacoes,
    tonnageKg,
    setsCount,
    repsCount,
    exercisesCount:
      exercises.length > 0 ? exercises.length : Number(workout.total_exercicios) || 0,
    telemetry: parseSessionTelemetry(workout.observacoes),
    exercises,
    acwrAtDate: null,
  };
}
