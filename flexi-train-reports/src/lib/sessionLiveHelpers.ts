import {
  resolveExerciseCanonical,
  type ResolvedExerciseCatalog,
} from "@/lib/exerciseCatalog";
import { formatKg } from "@/lib/numberFormat";
import {
  parseWorkoutTextModel,
  serializeWorkoutToText,
  type SerializableExercise,
} from "@/lib/workoutParserModel";
import type { WorkoutWithDetails } from "@/services/apiWorkouts";

export interface PseScaleEntry {
  value: number;
  label: string;
  description: string;
}

export const PSE_SCALE: readonly PseScaleEntry[] = [
  { value: 1, label: "Muito leve", description: "Esforço mínimo / recuperação ativa" },
  { value: 2, label: "Leve", description: "Confortável, sem fadiga relevante" },
  { value: 3, label: "Moderado leve", description: "Ritmo tranquilo e controlado" },
  { value: 4, label: "Moderado", description: "Esforço moderado, muitas reps na reserva" },
  { value: 5, label: "Algo difícil", description: "Exige foco, ainda confortável" },
  { value: 6, label: "Difícil leve", description: "Começa a acumular fadiga muscular" },
  { value: 7, label: "Difícil", description: "Cerca de 3 repetições na reserva" },
  { value: 8, label: "Muito difícil", description: "Cerca de 2 repetições na reserva" },
  { value: 9, label: "Quase máximo", description: "Cerca de 1 repetição na reserva" },
  { value: 10, label: "Máximo", description: "Esforço máximo / até a falha" },
] as const;

export const DEFAULT_WEIGHT_STEP_KG = 2;

export function getPseEntry(value: number | null | undefined): PseScaleEntry | null {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > 10) {
    return null;
  }
  return PSE_SCALE.find((entry) => entry.value === value) ?? null;
}

export function formatPseSummary(value: number | null | undefined): string | null {
  const entry = getPseEntry(value);
  if (!entry) return null;
  return `PSE: ${entry.value}/10 (${entry.label})`;
}

export function normalizeExerciseKey(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export interface LastExerciseReference {
  normalizedName: string;
  exerciseName: string;
  date: string;
  setsSummary: string;
  bestWeightKg: number;
  totalSets: number;
  totalReps: number;
}

function getDateOnly(iso: string | null | undefined): string {
  return (iso || "").split("T")[0];
}

export function findLastExerciseExecutionMap(
  workouts: WorkoutWithDetails[],
  excludeWorkoutDate?: string,
  catalog?: ResolvedExerciseCatalog,
): Map<string, LastExerciseReference> {
  const result = new Map<string, LastExerciseReference>();

  const sorted = [...workouts].sort((a, b) => {
    const dateA = getDateOnly(a.data_treino);
    const dateB = getDateOnly(b.data_treino);
    if (dateA !== dateB) return dateB.localeCompare(dateA);
    return (b.created_at || "").localeCompare(a.created_at || "");
  });

  for (const workout of sorted) {
    const workoutDate = getDateOnly(workout.data_treino);
    if (excludeWorkoutDate && workoutDate === excludeWorkoutDate) continue;

    for (const exercise of workout.exercises || []) {
      const resolved = catalog
        ? resolveExerciseCanonical(exercise.nome || "", catalog)
        : null;
      const key = resolved
        ? resolved.normalizedKey
        : normalizeExerciseKey(exercise.nome || "");
      const displayName = resolved ? resolved.canonicalName : exercise.nome;
      if (!key || result.has(key)) continue;

      const sets = exercise.exercise_sets || [];
      if (sets.length === 0) continue;

      const setsSummary = sets
        .map((s) => `${s.series}×${s.repeticoes}×${formatKg(Number(s.peso) || 0)}`)
        .join(" • ");

      const bestWeightKg = sets.reduce(
        (best, s) => Math.max(best, Number(s.peso) || 0),
        0,
      );
      const totalSets = sets.reduce((sum, s) => sum + (Number(s.series) || 0), 0);
      const totalReps = sets.reduce((sum, s) => {
        const raw = String(s.repeticoes || "").trim();
        const perSet = raw.includes("/")
          ? raw
              .split("/")
              .map((p) => Number.parseInt(p.trim(), 10))
              .filter((n) => Number.isFinite(n) && n > 0)
              .reduce((acc, n) => acc + n, 0)
          : Number.parseInt(raw, 10) || 0;
        return sum + (Number(s.series) || 0) * perSet;
      }, 0);

      result.set(key, {
        normalizedName: key,
        exerciseName: displayName,
        date: workoutDate,
        setsSummary,
        bestWeightKg,
        totalSets,
        totalReps,
      });
    }
  }

  return result;
}

export type SetQuickAdjustField = "weight" | "reps";

export interface SetQuickAdjustDelta {
  exerciseIndex: number;
  setIndex: number;
  field: SetQuickAdjustField;
  delta: number;
}

function adjustRepsString(rawReps: string | number, delta: number): string {
  const str = String(rawReps).trim();
  if (str.includes("/")) {
    const parts = str.split("/").map((part) => {
      const parsed = Number.parseInt(part.trim(), 10);
      const safe = Number.isFinite(parsed) ? parsed : 1;
      return Math.max(1, Math.round(safe + delta));
    });
    return parts.join("/");
  }

  const parsed = Number.parseInt(str, 10);
  const safe = Number.isFinite(parsed) ? parsed : 1;
  return String(Math.max(1, Math.round(safe + delta)));
}

export function adjustWorkoutSetInText(
  workoutText: string,
  adjustment: SetQuickAdjustDelta,
): string {
  const parsed = parseWorkoutTextModel(workoutText);
  const targetExercise = parsed.exercises[adjustment.exerciseIndex];
  if (!targetExercise) return workoutText;

  const targetSet = targetExercise.details[adjustment.setIndex];
  if (!targetSet) return workoutText;

  const serializable: SerializableExercise[] = parsed.exercises.map((ex, exIdx) => ({
    nome: ex.name,
    exercise_sets: ex.details.map((detail, sIdx) => {
      const isTarget =
        exIdx === adjustment.exerciseIndex && sIdx === adjustment.setIndex;
      if (!isTarget) {
        return {
          series: detail.sets,
          repeticoes: String(detail.reps),
          peso: detail.weight,
        };
      }

      if (adjustment.field === "weight") {
        const nextWeight = Math.max(
          0,
          Math.round((detail.weight + adjustment.delta) * 100) / 100,
        );
        return {
          series: detail.sets,
          repeticoes: String(detail.reps),
          peso: nextWeight,
        };
      }

      return {
        series: detail.sets,
        repeticoes: adjustRepsString(detail.reps, adjustment.delta),
        peso: detail.weight,
      };
    }),
  }));

  return serializeWorkoutToText(serializable);
}
