import { parseWorkoutTextModel } from "@/lib/workoutParserModel";
import type { WorkoutWithDetails } from "@/services/apiWorkouts";

export interface WorkoutTemplate {
  id: string;
  user_id: string;
  nome: string;
  categoria: string | null;
  descricao: string | null;
  workout_text: string;
  total_exercicios: number;
  total_series: number;
  total_repeticoes: number;
  volume_total: number;
  created_at: string;
  updated_at: string;
}

export interface StudentActivePlanItem {
  id: string;
  user_id: string;
  aluno_id: string;
  template_id: string;
  rotulo_divisao: string;
  ordem: number;
  created_at: string;
  template: WorkoutTemplate;
}

export interface NextDivisionSuggestion {
  item: StudentActivePlanItem | null;
  index: number;
  reason: "next_in_rotation" | "first_default" | "empty_plan";
  lastWorkoutType: string | null;
  lastWorkoutDate: string | null;
}

export interface TemplateMetrics {
  totalExercicios: number;
  totalSeries: number;
  totalRepeticoes: number;
  volumeTotal: number;
}

function normalizeLabel(value: string | null | undefined): string {
  return (value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function computeTemplateMetrics(workoutText: string): TemplateMetrics {
  const parsed = parseWorkoutTextModel(workoutText);
  return {
    totalExercicios: parsed.exercises.length,
    totalSeries: parsed.totalSets,
    totalRepeticoes: parsed.totalReps,
    volumeTotal: Math.round(parsed.totalVolume * 100) / 100,
  };
}

export function extractTemplateCategories(templates: WorkoutTemplate[]): string[] {
  const unique = new Set<string>();
  for (const template of templates) {
    const label = template.categoria?.trim();
    if (label) unique.add(label);
  }
  return Array.from(unique).sort((a, b) => a.localeCompare(b, "pt-BR"));
}

export function filterTemplates(
  templates: WorkoutTemplate[],
  query: string,
  category = "all",
): WorkoutTemplate[] {
  const normalizedQuery = normalizeLabel(query);

  return templates.filter((template) => {
    if (category && category !== "all") {
      if ((template.categoria || "").trim() !== category) return false;
    }

    if (normalizedQuery) {
      const fields = [
        template.nome,
        template.categoria || "",
        template.descricao || "",
        template.workout_text,
      ];
      return fields.some((field) => normalizeLabel(field).includes(normalizedQuery));
    }

    return true;
  });
}

function matchesDivision(
  lastTypeNormalized: string,
  item: StudentActivePlanItem,
): boolean {
  if (!lastTypeNormalized) return false;

  const candidates = [
    normalizeLabel(item.rotulo_divisao),
    normalizeLabel(item.template.categoria),
    normalizeLabel(item.template.nome),
  ].filter(Boolean);

  return candidates.some(
    (candidate) =>
      candidate === lastTypeNormalized ||
      (candidate.length >= 2 && lastTypeNormalized.includes(candidate)) ||
      (lastTypeNormalized.length >= 2 && candidate.includes(lastTypeNormalized)),
  );
}

export function suggestNextPlanDivision(
  activePlans: StudentActivePlanItem[],
  studentWorkouts: WorkoutWithDetails[],
): NextDivisionSuggestion {
  if (activePlans.length === 0) {
    return {
      item: null,
      index: -1,
      reason: "empty_plan",
      lastWorkoutType: null,
      lastWorkoutDate: null,
    };
  }

  const orderedPlans = [...activePlans].sort((a, b) => a.ordem - b.ordem);

  if (studentWorkouts.length === 0) {
    return {
      item: orderedPlans[0],
      index: 0,
      reason: "first_default",
      lastWorkoutType: null,
      lastWorkoutDate: null,
    };
  }

  const latestWorkout = [...studentWorkouts].sort((a, b) => {
    const dateA = (a.data_treino || "").split("T")[0];
    const dateB = (b.data_treino || "").split("T")[0];
    if (dateA !== dateB) return dateB.localeCompare(dateA);
    return (b.created_at || "").localeCompare(a.created_at || "");
  })[0];

  const lastDate = (latestWorkout.data_treino || "").split("T")[0] || null;
  const lastType = latestWorkout.tipo_treino || null;
  const lastNormalized = normalizeLabel(lastType);

  const matchedIndex = orderedPlans.findIndex((item) =>
    matchesDivision(lastNormalized, item),
  );

  if (matchedIndex === -1) {
    return {
      item: orderedPlans[0],
      index: 0,
      reason: "first_default",
      lastWorkoutType: lastType,
      lastWorkoutDate: lastDate,
    };
  }

  const nextIndex = (matchedIndex + 1) % orderedPlans.length;
  return {
    item: orderedPlans[nextIndex],
    index: nextIndex,
    reason: "next_in_rotation",
    lastWorkoutType: lastType,
    lastWorkoutDate: lastDate,
  };
}
