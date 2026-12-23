import { getScopedStorageKey } from "@/lib/authValidation";
import { getExerciseTotalReps, type ParsedWorkout } from "@/lib/workoutParserModel";
import { formatIntegerPtBr, formatKg } from "@/lib/numberFormat";

export const WORKOUT_CARD_PREFS_SCHEMA_VERSION = 1;
const WORKOUT_CARD_PREFS_SUFFIX = "workout_card_prefs";

export const MAX_BRAND_HANDLE_LENGTH = 60;
export const MAX_MOTIVATIONAL_QUOTE_LENGTH = 90;

export type WorkoutCardThemeId =
  | "emerald-dark"
  | "midnight-gold"
  | "clean-light"
  | "ocean-blue";

export type WorkoutCardDisplayMode = "compact" | "detailed";

export interface WorkoutCardPreferences {
  schemaVersion: typeof WORKOUT_CARD_PREFS_SCHEMA_VERSION;
  themeId: WorkoutCardThemeId;
  displayMode: WorkoutCardDisplayMode;
  brandHandle: string;
  motivationalQuote: string;
}

export interface WorkoutCardThemePalette {
  id: WorkoutCardThemeId;
  label: string;
  description: string;
  exportBackgroundColor: string;
  backgroundGradient: string;
  dotColor: string;
  glowPrimary: string;
  glowSecondary: string;
  surfaceBg: string;
  surfaceBorder: string;
  statBg: string;
  statBorder: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  accentText: string;
  checkColor: string;
  footerBg: string;
  footerBorder: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  isLight: boolean;
}

export const DEFAULT_WORKOUT_CARD_PREFS: WorkoutCardPreferences = {
  schemaVersion: WORKOUT_CARD_PREFS_SCHEMA_VERSION,
  themeId: "emerald-dark",
  displayMode: "compact",
  brandHandle: "",
  motivationalQuote: "Foco, consistência e evolução.",
};

export const WORKOUT_CARD_THEMES: Record<WorkoutCardThemeId, WorkoutCardThemePalette> = {
  "emerald-dark": {
    id: "emerald-dark",
    label: "Dark Emerald Pro",
    description: "Visual oficial escuro com destaque esmeralda",
    exportBackgroundColor: "#0b1120",
    backgroundGradient: "linear-gradient(155deg, #0b1120 0%, #0f172a 55%, #062820 100%)",
    dotColor: "rgba(148, 163, 184, 0.14)",
    glowPrimary: "radial-gradient(circle, rgba(16, 185, 129, 0.22) 0%, rgba(16, 185, 129, 0) 70%)",
    glowSecondary: "radial-gradient(circle, rgba(56, 189, 248, 0.16) 0%, rgba(56, 189, 248, 0) 70%)",
    surfaceBg: "rgba(17, 24, 39, 0.78)",
    surfaceBorder: "rgba(148, 163, 184, 0.18)",
    statBg: "rgba(15, 23, 42, 0.85)",
    statBorder: "rgba(16, 185, 129, 0.24)",
    textPrimary: "#f8fafc",
    textSecondary: "#cbd5e1",
    textMuted: "#94a3b8",
    accent: "#10b981",
    accentSoft: "rgba(16, 185, 129, 0.14)",
    accentText: "#34d399",
    checkColor: "#10b981",
    footerBg: "rgba(15, 23, 42, 0.85)",
    footerBorder: "rgba(16, 185, 129, 0.25)",
    badgeBg: "rgba(56, 189, 248, 0.14)",
    badgeText: "#7dd3fc",
    badgeBorder: "rgba(56, 189, 248, 0.35)",
    isLight: false,
  },
  "midnight-gold": {
    id: "midnight-gold",
    label: "Midnight Slate & Gold",
    description: "Contraste premium grafite com âmbar dourado",
    exportBackgroundColor: "#090d16",
    backgroundGradient: "linear-gradient(155deg, #090d16 0%, #111827 55%, #1e1b18 100%)",
    dotColor: "rgba(245, 158, 11, 0.12)",
    glowPrimary: "radial-gradient(circle, rgba(245, 158, 11, 0.20) 0%, rgba(245, 158, 11, 0) 70%)",
    glowSecondary: "radial-gradient(circle, rgba(148, 163, 184, 0.14) 0%, rgba(148, 163, 184, 0) 70%)",
    surfaceBg: "rgba(17, 24, 39, 0.82)",
    surfaceBorder: "rgba(245, 158, 11, 0.18)",
    statBg: "rgba(9, 13, 22, 0.85)",
    statBorder: "rgba(245, 158, 11, 0.26)",
    textPrimary: "#f8fafc",
    textSecondary: "#cbd5e1",
    textMuted: "#94a3b8",
    accent: "#f59e0b",
    accentSoft: "rgba(245, 158, 11, 0.14)",
    accentText: "#fbbf24",
    checkColor: "#f59e0b",
    footerBg: "rgba(9, 13, 22, 0.88)",
    footerBorder: "rgba(245, 158, 11, 0.28)",
    badgeBg: "rgba(245, 158, 11, 0.14)",
    badgeText: "#fcd34d",
    badgeBorder: "rgba(245, 158, 11, 0.35)",
    isLight: false,
  },
  "clean-light": {
    id: "clean-light",
    label: "Clean Light Editorial",
    description: "Fundo claro nítido ideal para leitura e impressão",
    exportBackgroundColor: "#f8fafc",
    backgroundGradient: "linear-gradient(155deg, #ffffff 0%, #f8fafc 55%, #eef2f6 100%)",
    dotColor: "rgba(15, 23, 42, 0.08)",
    glowPrimary: "radial-gradient(circle, rgba(5, 150, 105, 0.12) 0%, rgba(5, 150, 105, 0) 70%)",
    glowSecondary: "radial-gradient(circle, rgba(14, 165, 233, 0.10) 0%, rgba(14, 165, 233, 0) 70%)",
    surfaceBg: "#ffffff",
    surfaceBorder: "#e2e8f0",
    statBg: "#f8fafc",
    statBorder: "#cbd5e1",
    textPrimary: "#0f172a",
    textSecondary: "#334155",
    textMuted: "#64748b",
    accent: "#059669",
    accentSoft: "rgba(5, 150, 105, 0.10)",
    accentText: "#047857",
    checkColor: "#059669",
    footerBg: "#0f172a",
    footerBorder: "#1e293b",
    badgeBg: "rgba(5, 150, 105, 0.10)",
    badgeText: "#047857",
    badgeBorder: "rgba(5, 150, 105, 0.28)",
    isLight: true,
  },
  "ocean-blue": {
    id: "ocean-blue",
    label: "Ocean Blue Refined",
    description: "Evolução moderna do azul clássico com alto contraste",
    exportBackgroundColor: "#0a1628",
    backgroundGradient: "linear-gradient(155deg, #0a1628 0%, #102a43 55%, #0b3954 100%)",
    dotColor: "rgba(125, 211, 252, 0.12)",
    glowPrimary: "radial-gradient(circle, rgba(56, 189, 248, 0.22) 0%, rgba(56, 189, 248, 0) 70%)",
    glowSecondary: "radial-gradient(circle, rgba(250, 204, 21, 0.14) 0%, rgba(250, 204, 21, 0) 70%)",
    surfaceBg: "rgba(15, 23, 42, 0.62)",
    surfaceBorder: "rgba(125, 211, 252, 0.20)",
    statBg: "rgba(10, 22, 40, 0.72)",
    statBorder: "rgba(56, 189, 248, 0.26)",
    textPrimary: "#f8fafc",
    textSecondary: "#bae6fd",
    textMuted: "#93c5fd",
    accent: "#38bdf8",
    accentSoft: "rgba(56, 189, 248, 0.14)",
    accentText: "#facc15",
    checkColor: "#38bdf8",
    footerBg: "rgba(10, 22, 40, 0.78)",
    footerBorder: "rgba(56, 189, 248, 0.24)",
    badgeBg: "rgba(250, 204, 21, 0.14)",
    badgeText: "#fde047",
    badgeBorder: "rgba(250, 204, 21, 0.34)",
    isLight: false,
  },
};

export const WORKOUT_CARD_THEME_LIST: readonly WorkoutCardThemePalette[] = [
  WORKOUT_CARD_THEMES["emerald-dark"],
  WORKOUT_CARD_THEMES["midnight-gold"],
  WORKOUT_CARD_THEMES["clean-light"],
  WORKOUT_CARD_THEMES["ocean-blue"],
];

function getDefaultStorage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

function isValidThemeId(value: unknown): value is WorkoutCardThemeId {
  return (
    value === "emerald-dark" ||
    value === "midnight-gold" ||
    value === "clean-light" ||
    value === "ocean-blue"
  );
}

function isValidDisplayMode(value: unknown): value is WorkoutCardDisplayMode {
  return value === "compact" || value === "detailed";
}

function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLength);
}

export function getWorkoutCardTheme(
  themeId: string | null | undefined,
): WorkoutCardThemePalette {
  if (isValidThemeId(themeId)) {
    return WORKOUT_CARD_THEMES[themeId];
  }
  return WORKOUT_CARD_THEMES[DEFAULT_WORKOUT_CARD_PREFS.themeId];
}

export function getWorkoutCardPrefsKey(userId: string): string {
  return getScopedStorageKey(userId, WORKOUT_CARD_PREFS_SUFFIX);
}

export function loadWorkoutCardPreferences(
  userId: string | null | undefined,
  storage: Pick<Storage, "getItem"> | null = getDefaultStorage(),
): WorkoutCardPreferences {
  if (!userId || !storage) {
    return { ...DEFAULT_WORKOUT_CARD_PREFS };
  }

  try {
    const raw = storage.getItem(getWorkoutCardPrefsKey(userId));
    if (!raw) return { ...DEFAULT_WORKOUT_CARD_PREFS };

    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || parsed.schemaVersion !== WORKOUT_CARD_PREFS_SCHEMA_VERSION) {
      return { ...DEFAULT_WORKOUT_CARD_PREFS };
    }

    return {
      schemaVersion: WORKOUT_CARD_PREFS_SCHEMA_VERSION,
      themeId: isValidThemeId(parsed.themeId)
        ? parsed.themeId
        : DEFAULT_WORKOUT_CARD_PREFS.themeId,
      displayMode: isValidDisplayMode(parsed.displayMode)
        ? parsed.displayMode
        : DEFAULT_WORKOUT_CARD_PREFS.displayMode,
      brandHandle:
        typeof parsed.brandHandle === "string"
          ? sanitizeText(parsed.brandHandle, MAX_BRAND_HANDLE_LENGTH)
          : DEFAULT_WORKOUT_CARD_PREFS.brandHandle,
      motivationalQuote:
        typeof parsed.motivationalQuote === "string"
          ? sanitizeText(parsed.motivationalQuote, MAX_MOTIVATIONAL_QUOTE_LENGTH)
          : DEFAULT_WORKOUT_CARD_PREFS.motivationalQuote,
    };
  } catch {
    return { ...DEFAULT_WORKOUT_CARD_PREFS };
  }
}

export function saveWorkoutCardPreferences(
  userId: string | null | undefined,
  prefs: WorkoutCardPreferences,
  storage: Pick<Storage, "setItem"> | null = getDefaultStorage(),
): void {
  if (!userId || !storage) return;

  try {
    const sanitized: WorkoutCardPreferences = {
      schemaVersion: WORKOUT_CARD_PREFS_SCHEMA_VERSION,
      themeId: isValidThemeId(prefs.themeId)
        ? prefs.themeId
        : DEFAULT_WORKOUT_CARD_PREFS.themeId,
      displayMode: isValidDisplayMode(prefs.displayMode)
        ? prefs.displayMode
        : DEFAULT_WORKOUT_CARD_PREFS.displayMode,
      brandHandle: sanitizeText(prefs.brandHandle, MAX_BRAND_HANDLE_LENGTH),
      motivationalQuote: sanitizeText(
        prefs.motivationalQuote,
        MAX_MOTIVATIONAL_QUOTE_LENGTH,
      ),
    };
    storage.setItem(getWorkoutCardPrefsKey(userId), JSON.stringify(sanitized));
  } catch {
    // Ignora falha silenciosa de quota/armazenamento restrito
  }
}

export function formatWorkoutShareText(params: {
  parsedWorkout: ParsedWorkout;
  studentName?: string;
  dateFormatted?: string;
  workoutType?: string;
  brandHandle?: string;
  trainerSignature?: string;
}): string {
  const {
    parsedWorkout,
    studentName,
    dateFormatted,
    workoutType,
    brandHandle,
    trainerSignature,
  } = params;
  const lines: string[] = [];

  const titleParts = ["TREINO"];
  if (studentName?.trim()) titleParts.push(`— ${studentName.trim()}`);
  lines.push(titleParts.join(" "));

  if (workoutType?.trim()) {
    lines.push(workoutType.trim());
  }
  if (dateFormatted?.trim()) {
    lines.push(`Data: ${dateFormatted.trim()}`);
  }

  lines.push("");

  parsedWorkout.exercises.forEach((exercise, idx) => {
    const totalReps = getExerciseTotalReps(exercise);
    const vol = formatKg(exercise.totalVolume);
    lines.push(
      `${idx + 1}. ${exercise.name} (${formatIntegerPtBr(exercise.totalSets)}s • ${formatIntegerPtBr(totalReps)}r • ${vol})`,
    );
    exercise.details.forEach((detail) => {
      lines.push(`   • ${detail.sets}x${detail.reps} × ${formatKg(detail.weight)}`);
    });
  });

  lines.push("");
  lines.push(
    `Resumo: ${formatIntegerPtBr(parsedWorkout.exercises.length)} exercício(s) • ${formatIntegerPtBr(parsedWorkout.totalSets)} séries • ${formatIntegerPtBr(parsedWorkout.totalReps)} reps • ${formatKg(parsedWorkout.totalVolume)}`,
  );

  const signature = trainerSignature?.trim() || brandHandle?.trim();
  if (signature) {
    lines.push(signature);
  }

  return lines.join("\n");
}
