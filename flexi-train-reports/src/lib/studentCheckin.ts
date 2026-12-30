import { formatIntegerPtBr, formatKg } from "@/lib/numberFormat";
import { normalizeExerciseKey } from "@/lib/sessionLiveHelpers";
import { parseEffectiveReps, parseWorkoutTextModel } from "@/lib/workoutParserModel";

export const STUDENT_CHECKIN_TAG = "[Check-in do Aluno]";
export const STUDENT_CHECKIN_DRAFT_PREFIX = "fittracker_student_checkin_draft_v1:";

export interface WorkspaceActivePlanItem {
  rotuloDivisao: string;
  templateNome: string;
  workoutText: string;
  totalExercicios: number;
  totalSeries: number;
  volumeTotal: number;
}

export interface WorkspaceWorkoutSet {
  series: number;
  repeticoes: string;
  peso: number;
  volume: number;
}

export interface WorkspaceWorkoutExercise {
  nome: string;
  totalSeries: number;
  volumeTotal: number;
  sets: WorkspaceWorkoutSet[];
}

export interface WorkspaceRecentWorkout {
  id: string;
  dataTreino: string;
  tipoTreino: string | null;
  totalExercicios: number;
  totalSeries: number;
  totalRepeticoes: number;
  volumeTotal: number;
  isStudentCheckin: boolean;
  exercises: WorkspaceWorkoutExercise[];
}

export interface WorkspaceTodaySchedule {
  id: string;
  horaInicio: string;
  duracaoMin: number;
  focoDivisao: string | null;
  status: string;
}

export interface EditableCheckinSet {
  id: string;
  series: number;
  repeticoes: string;
  peso: number;
  completed: boolean;
}

export interface EditableCheckinExercise {
  id: string;
  name: string;
  sets: EditableCheckinSet[];
  lastReferenceSummary?: string | null;
  lastReferenceDate?: string | null;
  isExtra?: boolean;
}

export function createExtraCheckinExercise(input: {
  name: string;
  series: number;
  repeticoes: string;
  peso: number;
}): EditableCheckinExercise {
  const cleanName = input.name.trim();
  const safeSeries = Math.max(1, Math.round(Number.isFinite(input.series) ? input.series : 1));
  const safeReps = input.repeticoes.trim() || "10";
  const safeWeight = Math.max(0, Number.isFinite(input.peso) ? input.peso : 0);
  const id = `extra-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  return {
    id,
    name: cleanName,
    isExtra: true,
    lastReferenceSummary: null,
    lastReferenceDate: null,
    sets: [
      {
        id: `${id}-set-0`,
        series: safeSeries,
        repeticoes: safeReps,
        peso: safeWeight,
        completed: false,
      },
    ],
  };
}

export interface CheckinTotals {
  exercisesCount: number;
  totalSets: number;
  totalReps: number;
  totalVolume: number;
  completedSetsBlocks: number;
  totalSetsBlocks: number;
  summary: string;
}

export interface StudentCheckinDraft {
  schemaVersion: 1;
  updatedAt: number;
  selectedDivisionLabel: string;
  dataTreino: string;
  exercises: EditableCheckinExercise[];
  sessionRpe: number | null;
  observacoes: string;
}

export interface CheckinSubmitExercisePayload {
  nome: string;
  sets: Array<{
    series: number;
    repeticoes: string;
    peso: number;
  }>;
}

export function isStudentCheckinWorkout(observacoes?: string | null): boolean {
  return typeof observacoes === "string" && observacoes.includes(STUDENT_CHECKIN_TAG);
}

export function isValidRepsFormat(rawReps: string): boolean {
  const trimmed = rawReps.trim();
  if (!/^\d+(?:\/\d+)?$/.test(trimmed)) return false;
  return parseEffectiveReps(trimmed) > 0;
}

function normalizeLabel(label: string | null | undefined): string {
  return normalizeExerciseKey(label || "");
}

export function resolveSuggestedDivision(
  activePlan: WorkspaceActivePlanItem[],
  recentWorkouts: WorkspaceRecentWorkout[],
  todaySchedule?: WorkspaceTodaySchedule | null,
): {
  index: number;
  item: WorkspaceActivePlanItem | null;
  reason: "schedule" | "rotation" | "first" | "empty";
} {
  if (!activePlan || activePlan.length === 0) {
    return { index: -1, item: null, reason: "empty" };
  }

  // 1. Prioriza foco da aula agendada para hoje
  const scheduleFocus = normalizeLabel(todaySchedule?.focoDivisao);
  if (scheduleFocus) {
    const matchIdx = activePlan.findIndex((item) => {
      const divNorm = normalizeLabel(item.rotuloDivisao);
      const tplNorm = normalizeLabel(item.templateNome);
      return (
        divNorm === scheduleFocus ||
        tplNorm === scheduleFocus ||
        (divNorm.length >= 2 && scheduleFocus.includes(divNorm)) ||
        (scheduleFocus.length >= 2 && divNorm.includes(scheduleFocus))
      );
    });
    if (matchIdx >= 0) {
      return { index: matchIdx, item: activePlan[matchIdx], reason: "schedule" };
    }
  }

  // 2. Rotação automática baseada no último treino realizado
  const sortedWorkouts = [...recentWorkouts].sort((a, b) =>
    b.dataTreino.localeCompare(a.dataTreino),
  );
  const lastWithType = sortedWorkouts.find((w) => normalizeLabel(w.tipoTreino).length > 0);
  if (lastWithType) {
    const lastNorm = normalizeLabel(lastWithType.tipoTreino);
    const lastIdx = activePlan.findIndex((item) => {
      const divNorm = normalizeLabel(item.rotuloDivisao);
      const tplNorm = normalizeLabel(item.templateNome);
      return (
        divNorm === lastNorm ||
        tplNorm === lastNorm ||
        (divNorm.length >= 2 && lastNorm.includes(divNorm))
      );
    });
    if (lastIdx >= 0) {
      const nextIdx = (lastIdx + 1) % activePlan.length;
      return { index: nextIdx, item: activePlan[nextIdx], reason: "rotation" };
    }
  }

  return { index: 0, item: activePlan[0], reason: "first" };
}

interface LastExerciseLookup {
  date: string;
  summary: string;
  weights: number[];
}

function buildLastExecutionLookup(
  recentWorkouts: WorkspaceRecentWorkout[],
): Map<string, LastExerciseLookup> {
  const map = new Map<string, LastExerciseLookup>();
  const sorted = [...recentWorkouts].sort((a, b) =>
    b.dataTreino.localeCompare(a.dataTreino),
  );

  for (const workout of sorted) {
    for (const exercise of workout.exercises || []) {
      const key = normalizeExerciseKey(exercise.nome || "");
      if (!key || map.has(key)) continue;
      const sets = exercise.sets || [];
      if (sets.length === 0) continue;
      const summary = sets
        .map((s) => `${s.series}×${s.repeticoes}×${formatKg(Number(s.peso) || 0)}`)
        .join(" • ");
      map.set(key, {
        date: (workout.dataTreino || "").split("T")[0],
        summary,
        weights: sets.map((s) => Number(s.peso) || 0),
      });
    }
  }
  return map;
}

export function buildEditableWorkoutFromPlan(
  workoutText: string,
  recentWorkouts: WorkspaceRecentWorkout[],
): EditableCheckinExercise[] {
  const parsed = parseWorkoutTextModel(workoutText || "");
  const lastMap = buildLastExecutionLookup(recentWorkouts);

  return parsed.exercises.map((exercise, exIdx) => {
    const ref = lastMap.get(normalizeExerciseKey(exercise.name));
    const sets: EditableCheckinSet[] = exercise.details.map((detail, sIdx) => {
      const suggestedWeight =
        ref && ref.weights.length > 0
          ? (ref.weights[sIdx] ?? ref.weights[ref.weights.length - 1])
          : detail.weight;
      return {
        id: `ex-${exIdx}-set-${sIdx}`,
        series: detail.sets,
        repeticoes: String(detail.reps),
        peso: Math.max(0, Number.isFinite(suggestedWeight) ? suggestedWeight : 0),
        completed: false,
      };
    });

    return {
      id: `ex-${exIdx}`,
      name: exercise.name,
      sets,
      lastReferenceSummary: ref?.summary ?? null,
      lastReferenceDate: ref?.date ?? null,
    };
  });
}

export function computeCheckinSetVolume(set: Pick<EditableCheckinSet, "series" | "repeticoes" | "peso">): number {
  const safeSeries = Number.isFinite(set.series) && set.series > 0 ? Math.round(set.series) : 0;
  const safeWeight = Number.isFinite(set.peso) && set.peso >= 0 ? set.peso : 0;
  const effectiveReps = isValidRepsFormat(set.repeticoes)
    ? parseEffectiveReps(set.repeticoes)
    : 0;
  if (safeSeries <= 0 || effectiveReps <= 0) return 0;
  return safeSeries * effectiveReps * safeWeight;
}

export function computeCheckinTotals(exercises: EditableCheckinExercise[]): CheckinTotals {
  let exercisesCount = 0;
  let totalSets = 0;
  let totalReps = 0;
  let totalVolume = 0;
  let completedSetsBlocks = 0;
  let totalSetsBlocks = 0;

  for (const exercise of exercises) {
    let validInExercise = 0;
    for (const set of exercise.sets) {
      totalSetsBlocks += 1;
      if (set.completed) completedSetsBlocks += 1;

      const safeSeries = Number.isFinite(set.series) && set.series > 0 ? Math.round(set.series) : 0;
      if (safeSeries <= 0 || !isValidRepsFormat(set.repeticoes) || set.peso < 0) continue;

      const effectiveReps = parseEffectiveReps(set.repeticoes);
      validInExercise += 1;
      totalSets += safeSeries;
      totalReps += safeSeries * effectiveReps;
      totalVolume += safeSeries * effectiveReps * set.peso;
    }
    if (validInExercise > 0) exercisesCount += 1;
  }

  return {
    exercisesCount,
    totalSets,
    totalReps,
    totalVolume,
    completedSetsBlocks,
    totalSetsBlocks,
    summary: `${formatIntegerPtBr(exercisesCount)} exercícios • ${formatIntegerPtBr(totalSets)} séries • ${formatIntegerPtBr(totalReps)} repetições • ${formatKg(totalVolume)} volume total`,
  };
}

export function serializeCheckinForSubmit(
  exercises: EditableCheckinExercise[],
): CheckinSubmitExercisePayload[] {
  const result: CheckinSubmitExercisePayload[] = [];
  for (const exercise of exercises) {
    const cleanName = exercise.name.trim();
    if (!cleanName) continue;
    const validSets = exercise.sets
      .filter(
        (s) =>
          Number.isFinite(s.series) &&
          s.series >= 1 &&
          isValidRepsFormat(s.repeticoes) &&
          Number.isFinite(s.peso) &&
          s.peso >= 0,
      )
      .map((s) => ({
        series: Math.round(s.series),
        repeticoes: s.repeticoes.trim(),
        peso: Math.round(s.peso * 100) / 100,
      }));
    if (validSets.length > 0) {
      result.push({ nome: cleanName, sets: validSets });
    }
  }
  return result;
}

export function generateTemporaryPassword(length = 8): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = new Uint8Array(Math.max(8, length));
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

function getDraftKey(authUserId: string): string {
  return `${STUDENT_CHECKIN_DRAFT_PREFIX}${authUserId}`;
}

export function loadStudentCheckinDraft(
  authUserId?: string | null,
): StudentCheckinDraft | null {
  if (!authUserId) return null;
  try {
    const raw = localStorage.getItem(getDraftKey(authUserId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StudentCheckinDraft>;
    if (
      parsed.schemaVersion !== 1 ||
      !Array.isArray(parsed.exercises) ||
      typeof parsed.selectedDivisionLabel !== "string"
    ) {
      return null;
    }
    return {
      schemaVersion: 1,
      updatedAt: typeof parsed.updatedAt === "number" ? parsed.updatedAt : Date.now(),
      selectedDivisionLabel: parsed.selectedDivisionLabel,
      dataTreino: typeof parsed.dataTreino === "string" ? parsed.dataTreino : "",
      exercises: parsed.exercises,
      sessionRpe: typeof parsed.sessionRpe === "number" ? parsed.sessionRpe : null,
      observacoes: typeof parsed.observacoes === "string" ? parsed.observacoes : "",
    };
  } catch {
    return null;
  }
}

export function saveStudentCheckinDraft(
  authUserId: string | null | undefined,
  draft: StudentCheckinDraft,
): void {
  if (!authUserId) return;
  try {
    localStorage.setItem(getDraftKey(authUserId), JSON.stringify(draft));
  } catch {
    // Armazenamento indisponível ou cheio; ignora silenciosamente.
  }
}

export function clearStudentCheckinDraft(authUserId?: string | null): void {
  if (!authUserId) return;
  try {
    localStorage.removeItem(getDraftKey(authUserId));
  } catch {
    // noop
  }
}

export function formatStudentCredentialsWhatsApp(
  studentName: string,
  email: string,
  password: string,
  appUrl: string,
  trainerSignature?: string,
): string {
  const firstName = studentName.trim().split(" ")[0] || "aluno(a)";
  const lines = [
    `Olá, ${firstName}! Seu acesso ao aplicativo de treinos já está pronto:`,
    "",
    `Link: ${appUrl}`,
    `E-mail: ${email.trim()}`,
    `Senha inicial: ${password}`,
    "",
    "Por lá você visualiza seu treino do dia, ajusta suas cargas e faz check-in direto pelo celular.",
  ];
  if (trainerSignature?.trim()) {
    lines.push("", `— ${trainerSignature.trim()}`);
  }
  return lines.join("\n");
}
