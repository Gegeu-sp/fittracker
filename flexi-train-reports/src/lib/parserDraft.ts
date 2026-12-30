export const PARSER_DRAFT_PREFIX = "fittracker_parser_draft_v1:";
export const WEIGHT_STEP_PREFIX = "fittracker_weight_step_kg_v1:";

export const WEIGHT_STEP_OPTIONS = [1, 2, 2.5, 5] as const;
export type WeightStepKg = (typeof WEIGHT_STEP_OPTIONS)[number];
export const DEFAULT_WEIGHT_STEP_KG: WeightStepKg = 2.5;

export interface ParserDraft {
  schemaVersion: 1;
  updatedAt: number;
  selectedAlunoId?: string;
  workoutDate?: string;
  tipoTreino?: string;
  workoutText?: string;
  sessionRpe?: number | null;
  observacoes?: string;
}

function getDraftKey(userId: string): string {
  return `${PARSER_DRAFT_PREFIX}${userId}`;
}

function getWeightStepKey(userId: string): string {
  return `${WEIGHT_STEP_PREFIX}${userId}`;
}

export function hasMeaningfulParserDraft(draft: Partial<ParserDraft>): boolean {
  return Boolean(
    (draft.workoutText && draft.workoutText.trim().length > 0) ||
      (draft.tipoTreino && draft.tipoTreino.trim().length > 0) ||
      (draft.observacoes && draft.observacoes.trim().length > 0) ||
      (typeof draft.sessionRpe === "number" && Number.isFinite(draft.sessionRpe)),
  );
}

export function loadParserDraft(userId?: string | null): ParserDraft | null {
  if (!userId) return null;
  try {
    const raw = localStorage.getItem(getDraftKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ParserDraft>;
    if (parsed.schemaVersion !== 1) return null;
    const draft: ParserDraft = {
      schemaVersion: 1,
      updatedAt: typeof parsed.updatedAt === "number" ? parsed.updatedAt : Date.now(),
      selectedAlunoId:
        typeof parsed.selectedAlunoId === "string" ? parsed.selectedAlunoId : "",
      workoutDate: typeof parsed.workoutDate === "string" ? parsed.workoutDate : "",
      tipoTreino: typeof parsed.tipoTreino === "string" ? parsed.tipoTreino : "",
      workoutText: typeof parsed.workoutText === "string" ? parsed.workoutText : "",
      sessionRpe:
        typeof parsed.sessionRpe === "number" && Number.isFinite(parsed.sessionRpe)
          ? parsed.sessionRpe
          : null,
      observacoes: typeof parsed.observacoes === "string" ? parsed.observacoes : "",
    };
    return hasMeaningfulParserDraft(draft) ? draft : null;
  } catch {
    return null;
  }
}

export function saveParserDraft(
  userId: string | null | undefined,
  draft: ParserDraft,
): void {
  if (!userId) return;
  try {
    if (!hasMeaningfulParserDraft(draft)) {
      localStorage.removeItem(getDraftKey(userId));
      return;
    }
    localStorage.setItem(
      getDraftKey(userId),
      JSON.stringify({
        ...draft,
        schemaVersion: 1,
        updatedAt: typeof draft.updatedAt === "number" ? draft.updatedAt : Date.now(),
      }),
    );
  } catch {
    // Armazenamento indisponível ou cheio; ignora silenciosamente.
  }
}

export function clearParserDraft(userId?: string | null): void {
  if (!userId) return;
  try {
    localStorage.removeItem(getDraftKey(userId));
  } catch {
    // noop
  }
}

export function loadWeightStepKg(userId?: string | null): WeightStepKg {
  if (!userId) return DEFAULT_WEIGHT_STEP_KG;
  try {
    const raw = localStorage.getItem(getWeightStepKey(userId));
    if (!raw) return DEFAULT_WEIGHT_STEP_KG;
    const numeric = Number(raw);
    return (WEIGHT_STEP_OPTIONS as readonly number[]).includes(numeric)
      ? (numeric as WeightStepKg)
      : DEFAULT_WEIGHT_STEP_KG;
  } catch {
    return DEFAULT_WEIGHT_STEP_KG;
  }
}

export function saveWeightStepKg(
  userId: string | null | undefined,
  step: WeightStepKg,
): void {
  if (!userId) return;
  if (!(WEIGHT_STEP_OPTIONS as readonly number[]).includes(step)) return;
  try {
    localStorage.setItem(getWeightStepKey(userId), String(step));
  } catch {
    // noop
  }
}
