export interface ExerciseSet {
  sets: number;
  reps: number | string;
  weight: number;
  volume: number;
}

export interface Exercise {
  name: string;
  details: ExerciseSet[];
  totalVolume: number;
  totalSets: number;
}

export interface ParsedWorkout {
  exercises: Exercise[];
  totalSets: number;
  totalReps: number;
  totalVolume: number;
  summary: string;
}

export interface SerializableExerciseSet {
  series: number;
  repeticoes: string;
  peso: number;
}

export interface SerializableExercise {
  nome: string;
  exercise_sets: SerializableExerciseSet[];
}

export interface EditWorkoutState {
  id: string | null;
  aluno_id: string;
  data_treino: string;
  tipo_treino?: string | null;
  observacoes?: string | null;
  exercises: SerializableExercise[];
}

export function parseEffectiveReps(reps: number | string): number {
  if (typeof reps === 'number') {
    return Number.isFinite(reps) && reps > 0 ? reps : 0;
  }

  const trimmed = reps.trim();
  if (!trimmed) return 0;

  if (trimmed.includes('/')) {
    const parts = trimmed.split('/').map((part) => Number.parseInt(part.trim(), 10));
    if (parts.length > 0 && parts.every((part) => Number.isFinite(part) && part >= 0)) {
      const sum = parts.reduce((acc, part) => acc + part, 0);
      if (sum > 0) return sum;
    }
    const fallback = Number.parseInt(trimmed, 10);
    return Number.isFinite(fallback) && fallback > 0 ? fallback : 0;
  }

  const parsed = Number.parseInt(trimmed, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function getExerciseTotalReps(exercise: Pick<Exercise, 'details'>): number {
  return exercise.details.reduce(
    (sum, detail) => sum + detail.sets * parseEffectiveReps(detail.reps),
    0
  );
}

export function serializeWorkoutToText(exercises: SerializableExercise[]): string {
  return exercises
    .map((ex) => {
      const sets = ex.exercise_sets
        .map((s) => `${s.series}x${s.repeticoes}x${s.peso}kg`)
        .join('\n');
      return `${ex.nome}\n${sets}`;
    })
    .join('\n\n');
}

function buildExerciseSet(sets: number, reps: string, weight: number): ExerciseSet | null {
  if (!Number.isFinite(sets) || sets <= 0 || !Number.isFinite(weight) || weight < 0) {
    return null;
  }
  const effectiveReps = parseEffectiveReps(reps);
  if (effectiveReps <= 0) {
    return null;
  }
  const volume = sets * effectiveReps * weight;
  return { sets, reps, weight, volume };
}

function finalizeExercise(current: { name: string; details: ExerciseSet[] } | null, target: Exercise[]): void {
  if (!current || current.details.length === 0) return;
  const totalVolume = current.details.reduce((sum, detail) => sum + detail.volume, 0);
  const totalSets = current.details.reduce((sum, detail) => sum + detail.sets, 0);
  target.push({
    name: current.name,
    details: current.details,
    totalVolume,
    totalSets,
  });
}

export const parseWorkoutTextModel = (text: string): ParsedWorkout => {
  const lines = text.split('\n').filter((line) => line.trim() !== '');
  const exercises: Exercise[] = [];
  let currentExercise: { name: string; details: ExerciseSet[] } | null = null;

  lines.forEach((line) => {
    const trimmedLine = line.trim();

    // Ex: 1x12x40kg, 1x12 40kg, 1x12 - 40kg, 1x12 com 40kg
    const seriesMatch = trimmedLine.match(
      /^(\d+)\s*x\s*(\d+(?:\/\d+)?)(?:\s*x\s*|\s+(?:-|com)?\s*|\s+)(\d+(?:[,.]\d+)?)\s*(?:kgs?)?$/i
    );

    if (seriesMatch && currentExercise) {
      const sets = Number.parseInt(seriesMatch[1], 10);
      const reps = seriesMatch[2];
      const weight = Number.parseFloat(seriesMatch[3].replace(',', '.'));
      const setItem = buildExerciseSet(sets, reps, weight);
      if (setItem) {
        currentExercise.details.push(setItem);
      }
      return;
    }

    // Padrões para formatos combinados (Nome + Séries na mesma linha)
    const patterns = [
      // Formato: Nome do exercício seguido de séries (Ex: Supino 3x10x20kg ou Supino: 3x10x20kg, 1x8x25kg)
      /^([A-Za-zÀ-ÿ0-9\s.]+?)(?:\s*:|\s+)\s*(\d+\s*x\s*\d+(?:\/\d+)?\s*(?:x\s*|\s+)\d+(?:[,.]\d+)?\s*(?:kgs?)?(?:\s*[,;]\s*\d+\s*x\s*\d+(?:\/\d+)?\s*(?:x\s*|\s+)\d+(?:[,.]\d+)?\s*(?:kgs?)?)*)$/i,
      // Formato tradicional: Supino 3x12 com 80kg
      /^([A-Za-zÀ-ÿ0-9\s.]+?)\s+(\d+)\s*(?:x|vezes?)\s*(\d+(?:\/\d+)?)\s*(?:repetições?|reps?)?\s*(?:com\s*)?(\d+(?:[,.]\d+)?)\s*(?:kg|quilos?)?$/i,
      // Formato: Nome 3 séries de 12 com 80kg
      /^([A-Za-zÀ-ÿ0-9\s.]+?)\s+(\d+)\s*séries?\s+de\s+(\d+(?:\/\d+)?)\s*(?:com\s*)?(\d+(?:[,.]\d+)?)\s*(?:kg|quilos?)?$/i,
    ];

    for (let patternIdx = 0; patternIdx < patterns.length; patternIdx++) {
      const match = trimmedLine.match(patterns[patternIdx]);
      if (!match) continue;

      finalizeExercise(currentExercise, exercises);

      const exerciseName = match[1].trim();
      const details: ExerciseSet[] = [];

      if (patternIdx === 0 && match[2]) {
        const seriesParts = match[2].split(/[,;]/);
        seriesParts.forEach((part) => {
          const partMatch = part
            .trim()
            .match(/^(\d+)\s*x\s*(\d+(?:\/\d+)?)(?:\s*x\s*|\s+)(\d+(?:[,.]\d+)?)\s*(?:kgs?)?$/i);
          if (partMatch) {
            const sets = Number.parseInt(partMatch[1], 10);
            const reps = partMatch[2];
            const weight = Number.parseFloat(partMatch[3].replace(',', '.'));
            const setItem = buildExerciseSet(sets, reps, weight);
            if (setItem) details.push(setItem);
          }
        });
      } else if (match[2] && match[3] && match[4]) {
        const sets = Number.parseInt(match[2], 10);
        const reps = match[3];
        const weight = Number.parseFloat(match[4].replace(',', '.'));
        const setItem = buildExerciseSet(sets, reps, weight);
        if (setItem) details.push(setItem);
      }

      if (details.length > 0) {
        currentExercise = {
          name: exerciseName.charAt(0).toUpperCase() + exerciseName.slice(1),
          details,
        };
        return;
      }
    }

    const exerciseNameMatch = trimmedLine.match(/^[A-Za-zÀ-ÿ0-9\s.\-()]+$/);
    if (exerciseNameMatch && !trimmedLine.match(/^\d+x\d+/i)) {
      finalizeExercise(currentExercise, exercises);
      currentExercise = {
        name: trimmedLine.charAt(0).toUpperCase() + trimmedLine.slice(1),
        details: [],
      };
    }
  });

  finalizeExercise(currentExercise, exercises);

  const totalSets = exercises.reduce((sum, ex) => sum + ex.totalSets, 0);
  const totalReps = exercises.reduce((sum, ex) => sum + getExerciseTotalReps(ex), 0);
  const totalVolume = exercises.reduce((sum, ex) => sum + ex.totalVolume, 0);

  return {
    exercises,
    totalSets,
    totalReps,
    totalVolume,
    summary: `${exercises.length} exercícios • ${totalSets} séries • ${totalReps} repetições • ${totalVolume.toFixed(1)} kg volume total`,
  };
};
