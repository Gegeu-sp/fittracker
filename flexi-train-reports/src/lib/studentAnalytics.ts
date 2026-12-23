import { parseEffectiveReps } from "@/lib/workoutParserModel";
import { formatLocalIsoDate } from "@/lib/weeklyVolume";
import {
  resolveExerciseCanonical,
  type ResolvedExerciseCatalog,
} from "@/lib/exerciseCatalog";
import {
  formatDecimalPtBr,
  formatIntegerPtBr,
  formatKg,
  formatPercentPtBr,
} from "@/lib/numberFormat";
import type { WorkoutWithDetails } from "@/services/apiWorkouts";

export type VolumeMetric = "tonnage" | "sets" | "reps";
export type PeriodPreset = "28d" | "56d" | "84d" | "all" | "custom";
export type MovingAverageMethod = "sma" | "ewma";
export type OneRmFormula = "epley" | "brzycki" | "lombardi";
export type MuscleGroup =
  | "Peito"
  | "Costas"
  | "Quadríceps"
  | "Posterior"
  | "Ombros"
  | "Braços"
  | "Panturrilha"
  | "Core"
  | "Outros / Geral";

export const MUSCLE_GROUPS: readonly MuscleGroup[] = [
  "Peito",
  "Costas",
  "Quadríceps",
  "Posterior",
  "Ombros",
  "Braços",
  "Panturrilha",
  "Core",
  "Outros / Geral",
] as const;

export const MUSCLE_GROUP_COLORS: Record<MuscleGroup, string> = {
  Peito: "#ec4899",
  Costas: "#3b82f6",
  Quadríceps: "#ff8c00",
  Posterior: "#a855f7",
  Ombros: "#f59e0b",
  Braços: "#06b6d4",
  Panturrilha: "#fb7185",
  Core: "#94a3b8",
  "Outros / Geral": "#64748b",
};

export interface AnalyticsConfig {
  periodPreset: PeriodPreset;
  customStartDate?: string;
  customEndDate?: string;
  metric: VolumeMetric;
  acuteWindowDays: number;
  chronicWindowDays: number;
  movingAverageMethod: MovingAverageMethod;
  uncoupledChronic: boolean;
  showAcwrOverlay: boolean;
  oneRmFormula: OneRmFormula;
  weeklySetTargets: {
    mev: number;
    mav: number;
    mrv: number;
  };
  prilepinHypertrophyAdapt: boolean;
  referenceDate?: Date;
}

export const DEFAULT_ANALYTICS_CONFIG: AnalyticsConfig = {
  periodPreset: "84d",
  metric: "tonnage",
  acuteWindowDays: 7,
  chronicWindowDays: 28,
  movingAverageMethod: "sma",
  uncoupledChronic: false,
  showAcwrOverlay: true,
  oneRmFormula: "epley",
  weeklySetTargets: {
    mev: 6,
    mav: 14,
    mrv: 20,
  },
  prilepinHypertrophyAdapt: false,
};

export interface SessionTelemetry {
  durationSeconds: number | null;
  durationMinutes: number | null;
  avgHrBpm: number | null;
  maxHrBpm: number | null;
  hrSampleCount: number;
  hasDuration: boolean;
  hasHeartRate: boolean;
  rpe: number | null;
  rpeLabel: string | null;
  hasRpe: boolean;
}

export interface NormalizedSet {
  series: number;
  repeticoesRaw: string;
  effectiveRepsPerSet: number;
  singleSideRepsPerSet: number;
  totalReps: number;
  weightKg: number;
  volumeKg: number;
  estimated1RmKg: number;
  isHighRepLowPrecision: boolean;
}

export interface NormalizedExercise {
  id: string;
  name: string;
  normalizedName: string;
  muscleGroup: MuscleGroup;
  setsCount: number;
  totalReps: number;
  tonnageKg: number;
  bestEstimated1RmKg: number;
  hasHighRepSets: boolean;
  sets: NormalizedSet[];
}

export interface NormalizedSession {
  id: string;
  date: string;
  tipoTreino: string | null;
  observacoes: string | null;
  tonnageKg: number;
  setsCount: number;
  repsCount: number;
  exercisesCount: number;
  telemetry: SessionTelemetry;
  exercises: NormalizedExercise[];
  acwrAtDate: number | null;
}

export interface DailyLoadPoint {
  date: string;
  displayDate: string;
  tonnageKg: number;
  setsCount: number;
  repsCount: number;
  metricValue: number;
  acuteAvg: number | null;
  chronicAvg: number | null;
  acwr: number | null;
  trained: boolean;
  sessionCount: number;
}

export interface WeeklyLoadPoint {
  weekKey: string;
  weekLabel: string;
  startDate: string;
  endDate: string;
  tonnageKg: number;
  setsCount: number;
  repsCount: number;
  metricValue: number;
  byMuscleGroup: Record<MuscleGroup, number>;
}

export interface AcwrZoneStatus {
  key: "none" | "low" | "ideal" | "warn" | "risk";
  label: string;
  value: number | null;
}

export interface ExerciseStrengthSummary {
  exerciseKey: string;
  exerciseName: string;
  muscleGroup: MuscleGroup;
  initial1Rm: number;
  current1Rm: number;
  deltaPercent: number;
  bestLoadKg: number;
  totalSets: number;
  totalVolumeKg: number;
  hasHighRepWarning: boolean;
  weekly1Rm: { weekLabel: string; estimated1Rm: number | null }[];
}

export interface ParetoExerciseItem {
  exerciseName: string;
  muscleGroup: MuscleGroup;
  metricValue: number;
  sharePercent: number;
  cumulativePercent: number;
  setsCount: number;
  repsCount: number;
}

export interface PrilepinZone {
  minIntensity: number;
  maxIntensity: number;
  label: string;
  repsPerSet: string;
  optimalReps: number;
  range: [number, number];
}

export const PRILEPIN_TABLE: readonly PrilepinZone[] = [
  {
    minIntensity: 55,
    maxIntensity: 70,
    label: "55–70%",
    repsPerSet: "3–6",
    optimalReps: 24,
    range: [18, 30],
  },
  {
    minIntensity: 70,
    maxIntensity: 80,
    label: "70–80%",
    repsPerSet: "3–6",
    optimalReps: 18,
    range: [12, 24],
  },
  {
    minIntensity: 80,
    maxIntensity: 90,
    label: "80–90%",
    repsPerSet: "2–4",
    optimalReps: 15,
    range: [10, 20],
  },
  {
    minIntensity: 90,
    maxIntensity: 101,
    label: "90%+",
    repsPerSet: "1–2",
    optimalReps: 7,
    range: [4, 10],
  },
] as const;

export interface PrilepinAnalysis {
  sessionId: string;
  exerciseName: string;
  reference1RmKg: number;
  avgIntensityPercent: number;
  totalReps: number;
  zoneLabel: string | null;
  recommendedRange: [number, number] | null;
  optimalReps: number | null;
  status: "below_55" | "under" | "optimal" | "excess" | "no_ref";
  excessReps: number;
}

export interface ReconciliationRow {
  metricLabel: string;
  bySetTotal: number;
  byDailyTotal: number;
  byWeeklyTotal: number;
  matches: boolean;
  unit: string;
}

export interface AuditCheckItem {
  id: string;
  title: string;
  status: "ok" | "warn";
  detail: string;
}

export interface StudentInsight {
  id: string;
  tone: "ok" | "warn" | "info" | "danger";
  text: string;
}

export interface TelemetrySummary {
  totalSessions: number;
  sessionsWithDuration: number;
  sessionsWithHr: number;
  avgDurationMinutes: number | null;
  avgHrBpm: number | null;
  maxHrBpm: number | null;
  totalHrSamples: number;
}

export interface StudentAnalyticsResult {
  dateRangeError: string | null;
  startDate: string;
  endDate: string;
  totalWorkoutsAllTime: number;
  sessions: NormalizedSession[];
  dailySeries: DailyLoadPoint[];
  weeklySeries: WeeklyLoadPoint[];
  cumulativeSeries: { date: string; displayDate: string; cumulative: number }[];
  muscleWeeklyTotals: Record<MuscleGroup, number>;
  acwrStatus: AcwrZoneStatus;
  acwrZoneDayCounts: Record<"low" | "ideal" | "warn" | "risk", number>;
  periodTotals: {
    tonnageKg: number;
    setsCount: number;
    repsCount: number;
    sessionsCount: number;
    metricTotal: number;
    acuteAvgNow: number | null;
    chronicAvgNow: number | null;
    periodDeltaPercent: number | null;
    activeDaysCount: number;
    totalCalendarDays: number;
  };
  strengthSummaries: ExerciseStrengthSummary[];
  exerciseRanking: ParetoExerciseItem[];
  pareto80Count: number;
  best1RmByExercise: Record<string, number>;
  telemetrySummary: TelemetrySummary;
  reconciliation: ReconciliationRow[];
  auditChecks: AuditCheckItem[];
  insights: StudentInsight[];
}

export function normalizeExerciseKey(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ");
}

export function parseLocalIsoDate(dateStr: string): Date {
  const isoPart = dateStr.split("T")[0];
  const [y, m, d] = isoPart.split("-").map((part) => Number.parseInt(part, 10));
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) {
    return new Date();
  }
  return new Date(y, m - 1, d);
}

function addLocalDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function diffLocalDays(from: Date, to: Date): number {
  const utcFrom = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const utcTo = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((utcTo - utcFrom) / 86400000);
}

function getMondayStart(date: Date): Date {
  const offset = (date.getDay() + 6) % 7;
  return addLocalDays(date, -offset);
}

function formatShortBrDate(isoDate: string): string {
  const datePart = isoDate.split("T")[0];
  const [, month, day] = datePart.split("-");
  if (!month || !day) return isoDate;
  return `${day}/${month}`;
}

export function parseSingleSideReps(repeticoes: number | string): number {
  if (typeof repeticoes === "number") {
    return Number.isFinite(repeticoes) && repeticoes > 0 ? repeticoes : 0;
  }

  const trimmed = repeticoes.trim();
  if (!trimmed) return 0;

  if (trimmed.includes("/")) {
    const first = Number.parseInt(trimmed.split("/")[0].trim(), 10);
    if (Number.isFinite(first) && first > 0) return first;
  }

  const parsed = Number.parseInt(trimmed, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function parseSessionTelemetry(
  observacoes?: string | null,
): SessionTelemetry {
  if (!observacoes || !observacoes.trim()) {
    return {
      durationSeconds: null,
      durationMinutes: null,
      avgHrBpm: null,
      maxHrBpm: null,
      hrSampleCount: 0,
      hasDuration: false,
      hasHeartRate: false,
      rpe: null,
      rpeLabel: null,
      hasRpe: false,
    };
  }

  let durationSeconds: number | null = null;
  const durationMatch = observacoes.match(
    /Dura[çc][ãa]o da sess[ãa]o:\s*(\d{1,2}):(\d{2}):(\d{2})/i,
  );
  if (durationMatch) {
    const h = Number.parseInt(durationMatch[1], 10);
    const m = Number.parseInt(durationMatch[2], 10);
    const s = Number.parseInt(durationMatch[3], 10);
    if (Number.isFinite(h) && Number.isFinite(m) && Number.isFinite(s)) {
      durationSeconds = h * 3600 + m * 60 + s;
    }
  }

  let avgHrBpm: number | null = null;
  let maxHrBpm: number | null = null;
  let hrSampleCount = 0;

  const hrMatch = observacoes.match(
    /FC Bluetooth:\s*m[ée]dia\s*(\d+)\s*bpm\s*\|\s*m[áa]x\s*(\d+)\s*bpm(?:\s*\((\d+)\s*leituras?\))?/i,
  );
  if (hrMatch) {
    const avgVal = Number.parseInt(hrMatch[1], 10);
    const maxVal = Number.parseInt(hrMatch[2], 10);
    const samplesVal = hrMatch[3] ? Number.parseInt(hrMatch[3], 10) : 0;
    if (Number.isFinite(avgVal) && avgVal > 0) avgHrBpm = avgVal;
    if (Number.isFinite(maxVal) && maxVal > 0) maxHrBpm = maxVal;
    if (Number.isFinite(samplesVal) && samplesVal > 0) {
      hrSampleCount = samplesVal;
    }
  }

  let rpe: number | null = null;
  let rpeLabel: string | null = null;
  const rpeMatch = observacoes.match(
    /PSE:\s*(\d{1,2})\s*\/\s*10(?:\s*\(([^)]+)\))?/i,
  );
  if (rpeMatch) {
    const parsedRpe = Number.parseInt(rpeMatch[1], 10);
    if (Number.isInteger(parsedRpe) && parsedRpe >= 1 && parsedRpe <= 10) {
      rpe = parsedRpe;
      const rawLabel = rpeMatch[2]?.trim();
      rpeLabel = rawLabel ? rawLabel : null;
    }
  }

  return {
    durationSeconds,
    durationMinutes:
      durationSeconds !== null ? Math.round((durationSeconds / 60) * 10) / 10 : null,
    avgHrBpm,
    maxHrBpm,
    hrSampleCount,
    hasDuration: durationSeconds !== null && durationSeconds > 0,
    hasHeartRate: avgHrBpm !== null || maxHrBpm !== null,
    rpe,
    rpeLabel,
    hasRpe: rpe !== null,
  };
}

const MUSCLE_PATTERNS: { group: MuscleGroup; patterns: RegExp[] }[] = [
  {
    group: "Quadríceps",
    patterns: [
      /\bagach/i,
      /\bleg\s*press/i,
      /\bextensor/i,
      /\bafundo/i,
      /\bpassada/i,
      /\bbulgar/i,
      /\bhack\b/i,
      /\bsissy/i,
    ],
  },
  {
    group: "Posterior",
    patterns: [
      /\bterra\b/i,
      /\bstiff/i,
      /\bflexor/i,
      /\bposterior/i,
      /\belevacao pelvica/i,
      /\bhip thrust/i,
      /\bglute/i,
      /\badutor/i,
      /\babdutor/i,
    ],
  },
  {
    group: "Peito",
    patterns: [
      /\bsupino/i,
      /\bcrucifix/i,
      /\bpeck/i,
      /\bcross\s*over/i,
      /\bcrossover/i,
      /\bvoador/i,
      /\bflexao de braco/i,
    ],
  },
  {
    group: "Costas",
    patterns: [
      /\bpuxad/i,
      /\bremad/i,
      /\bbarra fixa/i,
      /\bpull\s*down/i,
      /\bpulldown/i,
      /\bpull\s*over/i,
      /\bserrote/i,
      /\bcavalinho/i,
      /\blomba/i,
      /\bhiperextens/i,
    ],
  },
  {
    group: "Ombros",
    patterns: [
      /\bdesenvolv/i,
      /\bmilitar/i,
      /\belevacao lateral/i,
      /\belevacao frontal/i,
      /\bombro/i,
      /\bdeltoid/i,
      /\bface\s*pull/i,
      /\bencolhimento/i,
      /\btrapez/i,
    ],
  },
  {
    group: "Braços",
    patterns: [
      /\brosca/i,
      /\bbicep/i,
      /\btricep/i,
      /\bfrances/i,
      /\btesta\b/i,
      /\bmartelo/i,
      /\bscott/i,
      /\bcoice/i,
      /\bmergulho/i,
      /\bantebraco/i,
    ],
  },
  {
    group: "Panturrilha",
    patterns: [/\bpanturrilha/i, /\bgemeos/i, /\bsoleo/i],
  },
  {
    group: "Core",
    patterns: [/\babdom/i, /\bprancha/i, /\bcore\b/i, /\binfra\b/i, /\bsupra\b/i, /\bobliquo/i],
  },
];

export function classifyMuscleGroup(exerciseName: string): MuscleGroup {
  const normalized = normalizeExerciseKey(exerciseName);
  if (!normalized) return "Outros / Geral";

  for (const entry of MUSCLE_PATTERNS) {
    if (entry.patterns.some((pattern) => pattern.test(normalized))) {
      return entry.group;
    }
  }
  return "Outros / Geral";
}

export function estimate1Rm(
  weightKg: number,
  repsPerSide: number,
  formula: OneRmFormula,
): number {
  if (!Number.isFinite(weightKg) || weightKg <= 0) return 0;
  if (!Number.isFinite(repsPerSide) || repsPerSide <= 0) return 0;
  if (repsPerSide === 1) return weightKg;

  if (formula === "brzycki") {
    return repsPerSide < 37
      ? (weightKg * 36) / (37 - repsPerSide)
      : weightKg * (1 + repsPerSide / 30);
  }
  if (formula === "lombardi") {
    return weightKg * Math.pow(repsPerSide, 0.1);
  }
  return weightKg * (1 + repsPerSide / 30);
}

export function computeMovingAverage(
  values: number[],
  windowSize: number,
  method: MovingAverageMethod,
): (number | null)[] {
  const safeWindow = Math.max(1, Math.floor(windowSize));
  if (values.length === 0) return [];

  if (method === "ewma") {
    const alpha = 2 / (safeWindow + 1);
    let prev: number | null = null;
    return values.map((val, index) => {
      prev = prev === null ? val : alpha * val + (1 - alpha) * prev;
      return index >= safeWindow - 1 ? prev : null;
    });
  }

  const out: (number | null)[] = [];
  let rollingSum = 0;
  for (let i = 0; i < values.length; i++) {
    rollingSum += values[i];
    if (i >= safeWindow) {
      rollingSum -= values[i - safeWindow];
    }
    if (i < safeWindow - 1) {
      out.push(null);
    } else {
      out.push(rollingSum / safeWindow);
    }
  }
  return out;
}

export function getAcwrZoneStatus(acwr: number | null): AcwrZoneStatus {
  if (acwr === null || !Number.isFinite(acwr)) {
    return { key: "none", label: "Sem base", value: null };
  }
  if (acwr < 0.8) {
    return { key: "low", label: "Destreino / deload", value: acwr };
  }
  if (acwr <= 1.3) {
    return { key: "ideal", label: "Zona ideal", value: acwr };
  }
  if (acwr <= 1.5) {
    return { key: "warn", label: "Alerta moderado", value: acwr };
  }
  return { key: "risk", label: "Pico de risco", value: acwr };
}

export function analyzePrilepinForExercise(
  session: NormalizedSession,
  exercise: NormalizedExercise,
  reference1RmKg: number,
  adaptHypertrophy: boolean,
): PrilepinAnalysis {
  if (!Number.isFinite(reference1RmKg) || reference1RmKg <= 0) {
    return {
      sessionId: session.id,
      exerciseName: exercise.name,
      reference1RmKg: 0,
      avgIntensityPercent: 0,
      totalReps: exercise.totalReps,
      zoneLabel: null,
      recommendedRange: null,
      optimalReps: null,
      status: "no_ref",
      excessReps: 0,
    };
  }

  let weightedPctSum = 0;
  let setsWithWeight = 0;
  for (const set of exercise.sets) {
    if (set.weightKg > 0 && set.series > 0) {
      weightedPctSum += ((set.weightKg / reference1RmKg) * 100) * set.series;
      setsWithWeight += set.series;
    }
  }

  const avgIntensityPercent = setsWithWeight > 0 ? weightedPctSum / setsWithWeight : 0;

  if (avgIntensityPercent < 55) {
    return {
      sessionId: session.id,
      exerciseName: exercise.name,
      reference1RmKg,
      avgIntensityPercent,
      totalReps: exercise.totalReps,
      zoneLabel: null,
      recommendedRange: null,
      optimalReps: null,
      status: "below_55",
      excessReps: 0,
    };
  }

  const matchedZone =
    PRILEPIN_TABLE.find(
      (z) => avgIntensityPercent >= z.minIntensity && avgIntensityPercent < z.maxIntensity,
    ) ?? PRILEPIN_TABLE[PRILEPIN_TABLE.length - 1];

  const factor = adaptHypertrophy ? 2 : 1;
  const recommendedRange: [number, number] = [
    matchedZone.range[0] * factor,
    matchedZone.range[1] * factor,
  ];
  const optimalReps = matchedZone.optimalReps * factor;

  let status: PrilepinAnalysis["status"] = "optimal";
  let excessReps = 0;

  if (exercise.totalReps < recommendedRange[0]) {
    status = "under";
  } else if (exercise.totalReps > recommendedRange[1]) {
    status = "excess";
    excessReps = exercise.totalReps - recommendedRange[1];
  }

  return {
    sessionId: session.id,
    exerciseName: exercise.name,
    reference1RmKg,
    avgIntensityPercent,
    totalReps: exercise.totalReps,
    zoneLabel: matchedZone.label,
    recommendedRange,
    optimalReps,
    status,
    excessReps,
  };
}

function getMetricValue(
  totals: { tonnageKg: number; setsCount: number; repsCount: number },
  metric: VolumeMetric,
): number {
  if (metric === "sets") return totals.setsCount;
  if (metric === "reps") return totals.repsCount;
  return totals.tonnageKg;
}

function normalizeWorkout(
  workout: WorkoutWithDetails,
  formula: OneRmFormula,
  catalog?: ResolvedExerciseCatalog,
): NormalizedSession {
  const date = (workout.data_treino || "").split("T")[0];
  const exercises: NormalizedExercise[] = (workout.exercises || []).map((ex) => {
    const sets: NormalizedSet[] = (ex.exercise_sets || []).map((set) => {
      const series = Number(set.series) || 0;
      const effectiveRepsPerSet = parseEffectiveReps(set.repeticoes);
      const singleSideRepsPerSet = parseSingleSideReps(set.repeticoes);
      const totalReps = series * effectiveRepsPerSet;
      const weightKg = Number(set.peso) || 0;
      const rawVolume = Number(set.volume);
      const volumeKg = Number.isFinite(rawVolume)
        ? rawVolume
        : series * effectiveRepsPerSet * weightKg;
      const estimated1RmKg = estimate1Rm(weightKg, singleSideRepsPerSet, formula);

      return {
        series,
        repeticoesRaw: set.repeticoes,
        effectiveRepsPerSet,
        singleSideRepsPerSet,
        totalReps,
        weightKg,
        volumeKg,
        estimated1RmKg,
        isHighRepLowPrecision: singleSideRepsPerSet > 12,
      };
    });

    const setsCount = sets.reduce((sum, s) => sum + s.series, 0);
    const totalReps = sets.reduce((sum, s) => sum + s.totalReps, 0);
    const tonnageKg = sets.reduce((sum, s) => sum + s.volumeKg, 0);
    const bestEstimated1RmKg = sets.reduce(
      (max, s) => (s.estimated1RmKg > max ? s.estimated1RmKg : max),
      0,
    );
    const hasHighRepSets = sets.some((s) => s.isHighRepLowPrecision);

    const resolved = catalog
      ? resolveExerciseCanonical(ex.nome, catalog, classifyMuscleGroup)
      : null;

    return {
      id: ex.id,
      name: resolved ? resolved.canonicalName : ex.nome,
      normalizedName: resolved ? resolved.normalizedKey : normalizeExerciseKey(ex.nome),
      muscleGroup: resolved ? resolved.primaryGroup : classifyMuscleGroup(ex.nome),
      setsCount,
      totalReps,
      tonnageKg,
      bestEstimated1RmKg,
      hasHighRepSets,
      sets,
    };
  });

  const tonnageKg = exercises.reduce((sum, ex) => sum + ex.tonnageKg, 0);
  const setsCount = exercises.reduce((sum, ex) => sum + ex.setsCount, 0);
  const repsCount = exercises.reduce((sum, ex) => sum + ex.totalReps, 0);

  return {
    id: workout.id,
    date,
    tipoTreino: workout.tipo_treino,
    observacoes: workout.observacoes,
    tonnageKg,
    setsCount,
    repsCount,
    exercisesCount: exercises.length,
    telemetry: parseSessionTelemetry(workout.observacoes),
    exercises,
    acwrAtDate: null,
  };
}

function createEmptyMuscleTotals(): Record<MuscleGroup, number> {
  return {
    Peito: 0,
    Costas: 0,
    Quadríceps: 0,
    Posterior: 0,
    Ombros: 0,
    Braços: 0,
    Panturrilha: 0,
    Core: 0,
    "Outros / Geral": 0,
  };
}

export function computeStudentAnalytics(
  workouts: WorkoutWithDetails[],
  rawConfig: AnalyticsConfig,
  catalog?: ResolvedExerciseCatalog,
): StudentAnalyticsResult {
  const referenceDate = rawConfig.referenceDate
    ? new Date(
        rawConfig.referenceDate.getFullYear(),
        rawConfig.referenceDate.getMonth(),
        rawConfig.referenceDate.getDate(),
      )
    : new Date();
  const todayIso = formatLocalIsoDate(referenceDate);

  const acuteWindowDays = Math.max(
    1,
    Math.min(rawConfig.acuteWindowDays, Math.max(1, rawConfig.chronicWindowDays - 1)),
  );
  const chronicWindowDays = Math.max(acuteWindowDays + 1, rawConfig.chronicWindowDays);

  const normalizedAll = workouts
    .filter((w) => Boolean(w.data_treino))
    .map((w) => normalizeWorkout(w, rawConfig.oneRmFormula, catalog))
    .sort((a, b) => a.date.localeCompare(b.date));

  let dateRangeError: string | null = null;
  let endDate = todayIso;
  let startDate = formatLocalIsoDate(addLocalDays(referenceDate, -83));

  if (rawConfig.periodPreset === "custom") {
    const customStart = rawConfig.customStartDate || todayIso;
    const customEnd = rawConfig.customEndDate || todayIso;
    if (customStart > customEnd) {
      dateRangeError =
        "A data inicial não pode ser posterior à data final. Ajuste o intervalo selecionado.";
      startDate = customEnd;
      endDate = customEnd;
    } else {
      startDate = customStart;
      endDate = customEnd;
    }
  } else if (rawConfig.periodPreset === "28d") {
    endDate = todayIso;
    startDate = formatLocalIsoDate(addLocalDays(referenceDate, -27));
  } else if (rawConfig.periodPreset === "56d") {
    endDate = todayIso;
    startDate = formatLocalIsoDate(addLocalDays(referenceDate, -55));
  } else if (rawConfig.periodPreset === "84d") {
    endDate = todayIso;
    startDate = formatLocalIsoDate(addLocalDays(referenceDate, -83));
  } else {
    // "all"
    if (normalizedAll.length > 0) {
      startDate = normalizedAll[0].date;
      const latestSessionDate = normalizedAll[normalizedAll.length - 1].date;
      endDate = latestSessionDate > todayIso ? latestSessionDate : todayIso;
    } else {
      startDate = formatLocalIsoDate(addLocalDays(referenceDate, -27));
      endDate = todayIso;
    }
  }

  // Série diária aquecida desde a sessão mais antiga (ou startDate) até endDate
  const earliestHistoryDate =
    normalizedAll.length > 0 && normalizedAll[0].date < startDate
      ? normalizedAll[0].date
      : startDate;

  const sessionsUpToEnd = dateRangeError
    ? []
    : normalizedAll.filter((s) => s.date <= endDate);

  const dayMap = new Map<
    string,
    { tonnageKg: number; setsCount: number; repsCount: number; sessionCount: number }
  >();

  for (const session of sessionsUpToEnd) {
    const existing = dayMap.get(session.date) ?? {
      tonnageKg: 0,
      setsCount: 0,
      repsCount: 0,
      sessionCount: 0,
    };
    existing.tonnageKg += session.tonnageKg;
    existing.setsCount += session.setsCount;
    existing.repsCount += session.repsCount;
    existing.sessionCount += 1;
    dayMap.set(session.date, existing);
  }

  const warmStartDateObj = parseLocalIsoDate(earliestHistoryDate);
  const endDateObj = parseLocalIsoDate(endDate);
  const totalWarmDays = Math.max(0, diffLocalDays(warmStartDateObj, endDateObj));

  const warmDailyRaw: {
    date: string;
    tonnageKg: number;
    setsCount: number;
    repsCount: number;
    metricValue: number;
    sessionCount: number;
  }[] = [];

  for (let i = 0; i <= totalWarmDays; i++) {
    const iso = formatLocalIsoDate(addLocalDays(warmStartDateObj, i));
    const bucket = dayMap.get(iso);
    const tonnageKg = bucket?.tonnageKg ?? 0;
    const setsCount = bucket?.setsCount ?? 0;
    const repsCount = bucket?.repsCount ?? 0;
    warmDailyRaw.push({
      date: iso,
      tonnageKg,
      setsCount,
      repsCount,
      metricValue: getMetricValue({ tonnageKg, setsCount, repsCount }, rawConfig.metric),
      sessionCount: bucket?.sessionCount ?? 0,
    });
  }

  const firstWorkoutDate = normalizedAll.length > 0 ? normalizedAll[0].date : null;
  const warmMetricValues = warmDailyRaw.map((d) => d.metricValue);
  const firstWorkoutIndex = firstWorkoutDate
    ? warmDailyRaw.findIndex((d) => d.date >= firstWorkoutDate)
    : -1;

  const activeMetricValues =
    firstWorkoutIndex >= 0 ? warmMetricValues.slice(firstWorkoutIndex) : [];

  const activeAcuteSeries = computeMovingAverage(
    activeMetricValues,
    acuteWindowDays,
    rawConfig.movingAverageMethod,
  );

  let activeChronicSeries: (number | null)[] = [];
  if (rawConfig.uncoupledChronic) {
    const uncoupledWindow = Math.max(1, chronicWindowDays - acuteWindowDays);
    const baseSeries = computeMovingAverage(
      activeMetricValues,
      uncoupledWindow,
      rawConfig.movingAverageMethod,
    );
    activeChronicSeries = activeMetricValues.map((_, index) => {
      const shiftedIdx = index - acuteWindowDays;
      return shiftedIdx >= 0 ? baseSeries[shiftedIdx] : null;
    });
  } else {
    activeChronicSeries = computeMovingAverage(
      activeMetricValues,
      chronicWindowDays,
      rawConfig.movingAverageMethod,
    );
  }

  const acuteSeries: (number | null)[] = warmDailyRaw.map((_, index) => {
    if (firstWorkoutIndex < 0 || index < firstWorkoutIndex) return null;
    return activeAcuteSeries[index - firstWorkoutIndex] ?? null;
  });

  const chronicSeries: (number | null)[] = warmDailyRaw.map((_, index) => {
    if (firstWorkoutIndex < 0 || index < firstWorkoutIndex) return null;
    return activeChronicSeries[index - firstWorkoutIndex] ?? null;
  });

  const acwrSeries: (number | null)[] = warmMetricValues.map((_, index) => {
    const acute = acuteSeries[index];
    const chronic = chronicSeries[index];
    if (acute === null || chronic === null || chronic <= 0.0001) return null;
    return acute / chronic;
  });

  const acwrByDate = new Map<string, number | null>();
  warmDailyRaw.forEach((d, index) => {
    acwrByDate.set(d.date, acwrSeries[index]);
  });

  const dailySeries: DailyLoadPoint[] = [];
  if (!dateRangeError) {
    warmDailyRaw.forEach((d, index) => {
      if (d.date >= startDate && d.date <= endDate) {
        dailySeries.push({
          date: d.date,
          displayDate: formatShortBrDate(d.date),
          tonnageKg: d.tonnageKg,
          setsCount: d.setsCount,
          repsCount: d.repsCount,
          metricValue: d.metricValue,
          acuteAvg: acuteSeries[index],
          chronicAvg: chronicSeries[index],
          acwr: acwrSeries[index],
          trained: d.sessionCount > 0,
          sessionCount: d.sessionCount,
        });
      }
    });
  }

  // Sessões filtradas dentro de [startDate, endDate] ordenadas mais recente primeiro para histórico, e cronológicas internamente
  const filteredChronological: NormalizedSession[] = dateRangeError
    ? []
    : normalizedAll
        .filter((s) => s.date >= startDate && s.date <= endDate)
        .map((s) => ({
          ...s,
          acwrAtDate: acwrByDate.get(s.date) ?? null,
        }));

  const sessions = [...filteredChronological].sort((a, b) =>
    b.date.localeCompare(a.date),
  );

  // Acúmulo do período
  let runningCumulative = 0;
  const cumulativeSeries = dailySeries.map((d) => {
    runningCumulative += d.metricValue;
    return {
      date: d.date,
      displayDate: d.displayDate,
      cumulative: runningCumulative,
    };
  });

  // Agregação semanal (S1..Sn) cobrindo apenas sessões dentro de [startDate, endDate]
  const weekBuckets = new Map<
    string,
    {
      startDate: string;
      endDate: string;
      tonnageKg: number;
      setsCount: number;
      repsCount: number;
      byMuscleGroup: Record<MuscleGroup, number>;
    }
  >();

  if (!dateRangeError && filteredChronological.length > 0) {
    const periodStartObj = parseLocalIsoDate(startDate);
    const periodEndObj = parseLocalIsoDate(endDate);
    const firstMonday = getMondayStart(periodStartObj);
    const lastMonday = getMondayStart(periodEndObj);
    const weeksSpan = Math.max(0, Math.round(diffLocalDays(firstMonday, lastMonday) / 7));

    for (let w = 0; w <= weeksSpan; w++) {
      const ws = addLocalDays(firstMonday, w * 7);
      const we = addLocalDays(ws, 6);
      const weekKey = formatLocalIsoDate(ws);
      weekBuckets.set(weekKey, {
        startDate: weekKey,
        endDate: formatLocalIsoDate(we),
        tonnageKg: 0,
        setsCount: 0,
        repsCount: 0,
        byMuscleGroup: createEmptyMuscleTotals(),
      });
    }

    for (const session of filteredChronological) {
      const mondayKey = formatLocalIsoDate(
        getMondayStart(parseLocalIsoDate(session.date)),
      );
      const bucket = weekBuckets.get(mondayKey);
      if (!bucket) continue;
      bucket.tonnageKg += session.tonnageKg;
      bucket.setsCount += session.setsCount;
      bucket.repsCount += session.repsCount;

      for (const ex of session.exercises) {
        const val =
          rawConfig.metric === "tonnage"
            ? ex.tonnageKg
            : rawConfig.metric === "reps"
              ? ex.totalReps
              : ex.setsCount;
        bucket.byMuscleGroup[ex.muscleGroup] += val;
      }
    }
  }

  const weeklySeries: WeeklyLoadPoint[] = Array.from(weekBuckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([weekKey, bucket], index) => ({
      weekKey,
      weekLabel: `S${index + 1}`,
      startDate: bucket.startDate,
      endDate: bucket.endDate,
      tonnageKg: bucket.tonnageKg,
      setsCount: bucket.setsCount,
      repsCount: bucket.repsCount,
      metricValue: getMetricValue(bucket, rawConfig.metric),
      byMuscleGroup: bucket.byMuscleGroup,
    }));

  // Volume semanal por grupamento muscular (em séries na semana mais recente com atividade ou última semana)
  const muscleWeeklyTotals = createEmptyMuscleTotals();
  if (filteredChronological.length > 0 && weeklySeries.length > 0) {
    const lastWeekWithData =
      [...weeklySeries].reverse().find((w) => w.setsCount > 0) ??
      weeklySeries[weeklySeries.length - 1];
    const weekStartIso = lastWeekWithData.startDate;
    const weekEndIso = lastWeekWithData.endDate;
    for (const session of filteredChronological) {
      if (session.date >= weekStartIso && session.date <= weekEndIso) {
        for (const ex of session.exercises) {
          muscleWeeklyTotals[ex.muscleGroup] += ex.setsCount;
        }
      }
    }
  }

  // ACWR atual e contagem de dias por zona no período
  const lastDailyPoint =
    dailySeries.length > 0 ? dailySeries[dailySeries.length - 1] : null;
  const acwrStatus = getAcwrZoneStatus(lastDailyPoint?.acwr ?? null);

  const acwrZoneDayCounts: Record<"low" | "ideal" | "warn" | "risk", number> = {
    low: 0,
    ideal: 0,
    warn: 0,
    risk: 0,
  };
  for (const d of dailySeries) {
    const zone = getAcwrZoneStatus(d.acwr);
    if (zone.key !== "none") {
      acwrZoneDayCounts[zone.key] += 1;
    }
  }

  // Totais do período e comparação com período anterior equivalente
  const tonnageKg = filteredChronological.reduce((s, w) => s + w.tonnageKg, 0);
  const setsCount = filteredChronological.reduce((s, w) => s + w.setsCount, 0);
  const repsCount = filteredChronological.reduce((s, w) => s + w.repsCount, 0);
  const metricTotal = getMetricValue({ tonnageKg, setsCount, repsCount }, rawConfig.metric);

  let periodDeltaPercent: number | null = null;
  if (!dateRangeError && dailySeries.length > 0) {
    if (rawConfig.periodPreset === "all") {
      const last28End = endDate;
      const last28Start = formatLocalIsoDate(
        addLocalDays(parseLocalIsoDate(last28End), -27),
      );
      const prev28End = formatLocalIsoDate(
        addLocalDays(parseLocalIsoDate(last28Start), -1),
      );
      const prev28Start = formatLocalIsoDate(
        addLocalDays(parseLocalIsoDate(prev28End), -27),
      );
      const currentSum = normalizedAll
        .filter((s) => s.date >= last28Start && s.date <= last28End)
        .reduce((sum, s) => sum + getMetricValue(s, rawConfig.metric), 0);
      const prevSum = normalizedAll
        .filter((s) => s.date >= prev28Start && s.date <= prev28End)
        .reduce((sum, s) => sum + getMetricValue(s, rawConfig.metric), 0);
      if (prevSum > 0) {
        periodDeltaPercent = ((currentSum - prevSum) / prevSum) * 100;
      }
    } else {
      const periodLengthDays =
        diffLocalDays(parseLocalIsoDate(startDate), parseLocalIsoDate(endDate)) + 1;
      const prevEnd = formatLocalIsoDate(
        addLocalDays(parseLocalIsoDate(startDate), -1),
      );
      const prevStart = formatLocalIsoDate(
        addLocalDays(parseLocalIsoDate(prevEnd), -(periodLengthDays - 1)),
      );
      const prevSum = normalizedAll
        .filter((s) => s.date >= prevStart && s.date <= prevEnd)
        .reduce((sum, s) => sum + getMetricValue(s, rawConfig.metric), 0);
      if (prevSum > 0) {
        periodDeltaPercent = ((metricTotal - prevSum) / prevSum) * 100;
      }
    }
  }

  // Melhor 1RM por exercício (no histórico completo até endDate para referência de Prilepin) + progressão no período
  const best1RmByExercise: Record<string, number> = {};
  for (const session of sessionsUpToEnd) {
    for (const ex of session.exercises) {
      if (ex.bestEstimated1RmKg > (best1RmByExercise[ex.normalizedName] ?? 0)) {
        best1RmByExercise[ex.normalizedName] = ex.bestEstimated1RmKg;
      }
    }
  }

  const exercisePeriodStats = new Map<
    string,
    {
      exerciseKey: string;
      exerciseName: string;
      muscleGroup: MuscleGroup;
      bestLoadKg: number;
      totalSets: number;
      totalReps: number;
      totalVolumeKg: number;
      hasHighRepWarning: boolean;
      byWeekBest1Rm: Map<string, number>;
    }
  >();

  for (const session of filteredChronological) {
    const mondayKey = formatLocalIsoDate(
      getMondayStart(parseLocalIsoDate(session.date)),
    );
    const matchingWeek = weeklySeries.find((w) => w.weekKey === mondayKey);
    const weekLabel = matchingWeek?.weekLabel ?? mondayKey;

    for (const ex of session.exercises) {
      const existing = exercisePeriodStats.get(ex.normalizedName) ?? {
        exerciseKey: ex.normalizedName,
        exerciseName: ex.name,
        muscleGroup: ex.muscleGroup,
        bestLoadKg: 0,
        totalSets: 0,
        totalReps: 0,
        totalVolumeKg: 0,
        hasHighRepWarning: false,
        byWeekBest1Rm: new Map<string, number>(),
      };

      existing.totalSets += ex.setsCount;
      existing.totalReps += ex.totalReps;
      existing.totalVolumeKg += ex.tonnageKg;
      if (ex.hasHighRepSets) existing.hasHighRepWarning = true;

      for (const s of ex.sets) {
        if (s.weightKg > existing.bestLoadKg) existing.bestLoadKg = s.weightKg;
      }

      if (ex.bestEstimated1RmKg > 0) {
        const prevWeekBest = existing.byWeekBest1Rm.get(weekLabel) ?? 0;
        if (ex.bestEstimated1RmKg > prevWeekBest) {
          existing.byWeekBest1Rm.set(weekLabel, ex.bestEstimated1RmKg);
        }
      }

      exercisePeriodStats.set(ex.normalizedName, existing);
    }
  }

  const strengthSummaries: ExerciseStrengthSummary[] = Array.from(
    exercisePeriodStats.values(),
  )
    .map((stat) => {
      const weekly1Rm = weeklySeries.map((w) => ({
        weekLabel: w.weekLabel,
        estimated1Rm: stat.byWeekBest1Rm.get(w.weekLabel) ?? null,
      }));
      const nonNull = weekly1Rm
        .map((p) => p.estimated1Rm)
        .filter((v): v is number => v !== null && v > 0);
      const initial1Rm = nonNull[0] ?? 0;
      const current1Rm = nonNull[nonNull.length - 1] ?? 0;
      const deltaPercent =
        initial1Rm > 0 ? ((current1Rm - initial1Rm) / initial1Rm) * 100 : 0;

      return {
        exerciseKey: stat.exerciseKey,
        exerciseName: stat.exerciseName,
        muscleGroup: stat.muscleGroup,
        initial1Rm,
        current1Rm,
        deltaPercent,
        bestLoadKg: stat.bestLoadKg,
        totalSets: stat.totalSets,
        totalVolumeKg: stat.totalVolumeKg,
        hasHighRepWarning: stat.hasHighRepWarning,
        weekly1Rm,
      };
    })
    .filter((s) => s.current1Rm > 0)
    .sort((a, b) => b.totalVolumeKg - a.totalVolumeKg);

  // Ranking e Pareto 80%
  const rawRanking = Array.from(exercisePeriodStats.values())
    .map((stat) => {
      const metricValue =
        rawConfig.metric === "tonnage"
          ? stat.totalVolumeKg
          : rawConfig.metric === "reps"
            ? stat.totalReps
            : stat.totalSets;
      return {
        exerciseName: stat.exerciseName,
        muscleGroup: stat.muscleGroup,
        metricValue,
        setsCount: stat.totalSets,
        repsCount: stat.totalReps,
      };
    })
    .filter((r) => r.metricValue > 0)
    .sort((a, b) => b.metricValue - a.metricValue);

  const rankingTotal = rawRanking.reduce((s, r) => s + r.metricValue, 0);
  let cumulativeValue = 0;
  let pareto80Count = 0;
  let reached80 = false;

  const exerciseRanking: ParetoExerciseItem[] = rawRanking.map((item) => {
    const sharePercent = rankingTotal > 0 ? (item.metricValue / rankingTotal) * 100 : 0;
    cumulativeValue += item.metricValue;
    const cumulativePercent =
      rankingTotal > 0 ? (cumulativeValue / rankingTotal) * 100 : 0;
    if (!reached80) {
      pareto80Count += 1;
      if (cumulativePercent >= 80) reached80 = true;
    }
    return {
      ...item,
      sharePercent,
      cumulativePercent,
    };
  });

  // Resumo honesto de telemetria real
  const sessionsWithDuration = filteredChronological.filter(
    (s) => s.telemetry.hasDuration,
  );
  const sessionsWithHr = filteredChronological.filter(
    (s) => s.telemetry.hasHeartRate,
  );
  const hrAvgValues = sessionsWithHr
    .map((s) => s.telemetry.avgHrBpm)
    .filter((v): v is number => v !== null);
  const hrMaxValues = sessionsWithHr
    .map((s) => s.telemetry.maxHrBpm)
    .filter((v): v is number => v !== null);
  const durationMinutesValues = sessionsWithDuration
    .map((s) => s.telemetry.durationMinutes)
    .filter((v): v is number => v !== null);

  const telemetrySummary: TelemetrySummary = {
    totalSessions: filteredChronological.length,
    sessionsWithDuration: sessionsWithDuration.length,
    sessionsWithHr: sessionsWithHr.length,
    avgDurationMinutes:
      durationMinutesValues.length > 0
        ? Math.round(
            (durationMinutesValues.reduce((s, v) => s + v, 0) /
              durationMinutesValues.length) *
              10,
          ) / 10
        : null,
    avgHrBpm:
      hrAvgValues.length > 0
        ? Math.round(
            hrAvgValues.reduce((s, v) => s + v, 0) / hrAvgValues.length,
          )
        : null,
    maxHrBpm: hrMaxValues.length > 0 ? Math.max(...hrMaxValues) : null,
    totalHrSamples: sessionsWithHr.reduce(
      (s, sess) => s + sess.telemetry.hrSampleCount,
      0,
    ),
  };

  // Reconciliação em 3 caminhos (série a série, agregação diária, agregação semanal)
  let bySetTonnage = 0;
  let bySetCount = 0;
  let bySetReps = 0;
  let highRepSetsCount = 0;

  for (const session of filteredChronological) {
    for (const ex of session.exercises) {
      for (const s of ex.sets) {
        bySetTonnage += s.volumeKg;
        bySetCount += s.series;
        bySetReps += s.totalReps;
        if (s.isHighRepLowPrecision) highRepSetsCount += 1;
      }
    }
  }

  const byDailyTonnage = dailySeries.reduce((s, d) => s + d.tonnageKg, 0);
  const byDailySets = dailySeries.reduce((s, d) => s + d.setsCount, 0);
  const byDailyReps = dailySeries.reduce((s, d) => s + d.repsCount, 0);

  const byWeeklyTonnage = weeklySeries.reduce((s, w) => s + w.tonnageKg, 0);
  const byWeeklySets = weeklySeries.reduce((s, w) => s + w.setsCount, 0);
  const byWeeklyReps = weeklySeries.reduce((s, w) => s + w.repsCount, 0);

  const isReconciled = (a: number, b: number, c: number): boolean =>
    Math.abs(a - b) < 0.01 && Math.abs(a - c) < 0.01 && Math.abs(b - c) < 0.01;

  const reconciliation: ReconciliationRow[] = [
    {
      metricLabel: "Tonelagem",
      bySetTotal: bySetTonnage,
      byDailyTotal: byDailyTonnage,
      byWeeklyTotal: byWeeklyTonnage,
      matches: isReconciled(bySetTonnage, byDailyTonnage, byWeeklyTonnage),
      unit: "kg",
    },
    {
      metricLabel: "Séries",
      bySetTotal: bySetCount,
      byDailyTotal: byDailySets,
      byWeeklyTotal: byWeeklySets,
      matches: isReconciled(bySetCount, byDailySets, byWeeklySets),
      unit: "séries",
    },
    {
      metricLabel: "Repetições",
      bySetTotal: bySetReps,
      byDailyTotal: byDailyReps,
      byWeeklyTotal: byWeeklyReps,
      matches: isReconciled(bySetReps, byDailyReps, byWeeklyReps),
      unit: "reps",
    },
  ];

  const restDaysCount = dailySeries.filter((d) => !d.trained).length;
  const activeDaysCount = dailySeries.filter((d) => d.trained).length;
  const allMatch = reconciliation.every((r) => r.matches);
  const realHistorySpanDays = firstWorkoutDate
    ? Math.max(
        0,
        diffLocalDays(parseLocalIsoDate(firstWorkoutDate), endDateObj) + 1,
      )
    : 0;
  const warmDaysSufficient = realHistorySpanDays >= chronicWindowDays;

  const duplicateKeys = new Set<string>();
  let sameDayTypeDupes = 0;
  for (const session of filteredChronological) {
    const key = `${session.date}|${(session.tipoTreino || "geral").trim().toLowerCase()}`;
    if (duplicateKeys.has(key)) sameDayTypeDupes += 1;
    duplicateKeys.add(key);
  }

  const auditChecks: AuditCheckItem[] = [
    {
      id: "continuity",
      title: "Continuidade temporal (dias de descanso = 0)",
      status: "ok",
      detail: `Série diária de ${dailySeries.length} dias corridos com ${restDaysCount} dia(s) sem treino preenchido(s) com zero para não inflar médias móveis.`,
    },
    {
      id: "reconciliation",
      title: "Reconciliação da somatória em 3 caminhos",
      status: allMatch ? "ok" : "warn",
      detail: allMatch
        ? "Totais série a série, diário e semanal coincidem com diferença inferior a 0,01."
        : "Detectada divergência entre caminhos de agregação. Revise os registros de séries.",
    },
    {
      id: "chronic-warmup",
      title: "Aquecimento da janela crônica para ACWR",
      status: warmDaysSufficient ? "ok" : "warn",
      detail: warmDaysSufficient
        ? `Histórico real de ${realHistorySpanDays} dias cobre a janela crônica de ${chronicWindowDays} dias.`
        : `Histórico real acumulado (${realHistorySpanDays} dias) ainda é menor que a janela crônica de ${chronicWindowDays} dias; pontos iniciais permanecem como "—".`,
    },
    {
      id: "high-reps-1rm",
      title: "Validade das fórmulas de 1RM (séries > 12 reps)",
      status: highRepSetsCount === 0 ? "ok" : "warn",
      detail:
        highRepSetsCount === 0
          ? "Todas as séries do período possuem até 12 repetições, mantendo maior precisão nas fórmulas de 1RM."
          : `${highRepSetsCount} série(s) acima de 12 repetições no período. Fórmulas de Epley/Brzycki/Lombardi perdem precisão em repetições altas.`,
    },
    {
      id: "telemetry-coverage",
      title: "Cobertura de telemetria real (duração e FC)",
      status: telemetrySummary.sessionsWithHr > 0 ? "ok" : "warn",
      detail:
        telemetrySummary.sessionsWithHr > 0
          ? `${telemetrySummary.sessionsWithHr} de ${filteredChronological.length} sessões possuem leitura real de FC Bluetooth e ${telemetrySummary.sessionsWithDuration} possuem duração salva.`
          : "Nenhuma sessão do período possui FC Bluetooth registrada nas observações. O painel não simula nem inventa valores cardíacos.",
    },
    {
      id: "same-day-dupes",
      title: "Sessões repetidas na mesma data e foco",
      status: sameDayTypeDupes === 0 ? "ok" : "warn",
      detail:
        sameDayTypeDupes === 0
          ? "Nenhuma duplicidade aparente de mesma data e foco no período."
          : `${sameDayTypeDupes} sessão(ões) compartilham a mesma data e foco no período selecionado.`,
    },
  ];

  // Leitura automática (Insights)
  const insights: StudentInsight[] = [];

  if (filteredChronological.length === 0) {
    insights.push({
      id: "empty",
      tone: "info",
      text: "Nenhuma sessão registrada no período selecionado. Ajuste as datas acima ou registre um novo treino.",
    });
  } else {
    if (acwrStatus.value !== null) {
      insights.push({
        id: "acwr",
        tone:
          acwrStatus.key === "ideal"
            ? "ok"
            : acwrStatus.key === "warn"
              ? "warn"
              : acwrStatus.key === "risk"
                ? "danger"
                : "info",
        text: `ACWR atual em ${formatDecimalPtBr(acwrStatus.value, 2)} (${acwrStatus.label.toLowerCase()}). Média aguda ${formatIntegerPtBr(lastDailyPoint?.acuteAvg ?? 0)} vs. base crônica ${formatIntegerPtBr(lastDailyPoint?.chronicAvg ?? 0)}.`,
      });
    } else {
      insights.push({
        id: "acwr-warmup",
        tone: "info",
        text: `Base crônica (${chronicWindowDays}d) ainda em formação ou zerada neste período — ACWR exibido como "—" sem estimativa artificial.`,
      });
    }

    if (periodDeltaPercent !== null) {
      const absDelta = Math.abs(periodDeltaPercent);
      insights.push({
        id: "delta",
        tone: absDelta > 20 ? "warn" : "ok",
        text: `Volume no período variou ${formatPercentPtBr(periodDeltaPercent, { signed: true })} frente ao período anterior equivalente.`,
      });
    }

    if (exerciseRanking.length > 0) {
      insights.push({
        id: "pareto",
        tone: "info",
        text: `Pareto 80/20: ${pareto80Count} de ${exerciseRanking.length} exercício(s) concentram 80% do estímulo do período (líder: ${exerciseRanking[0].exerciseName}).`,
      });
    }

    const overMrvGroups = MUSCLE_GROUPS.filter(
      (g) => g !== "Outros / Geral" && muscleWeeklyTotals[g] > rawConfig.weeklySetTargets.mrv,
    );
    if (overMrvGroups.length > 0) {
      insights.push({
        id: "mrv",
        tone: "danger",
        text: `Acima da meta MRV (${rawConfig.weeklySetTargets.mrv} séries) na última semana ativa: ${overMrvGroups.join(", ")}.`,
      });
    }

    if (strengthSummaries.length > 0) {
      const topGain = [...strengthSummaries].sort(
        (a, b) => b.deltaPercent - a.deltaPercent,
      )[0];
      if (topGain.initial1Rm > 0 && topGain.current1Rm !== topGain.initial1Rm) {
        insights.push({
          id: "1rm-top",
          tone: topGain.deltaPercent >= 0 ? "ok" : "warn",
          text: `Maior evolução de 1RM estimado (${rawConfig.oneRmFormula}): ${topGain.exerciseName} (${formatPercentPtBr(topGain.deltaPercent, { signed: true })}, de ${formatKg(topGain.initial1Rm)} para ${formatKg(topGain.current1Rm)}).`,
        });
      }
    }
  }

  return {
    dateRangeError,
    startDate,
    endDate,
    totalWorkoutsAllTime: normalizedAll.length,
    sessions,
    dailySeries,
    weeklySeries,
    cumulativeSeries,
    muscleWeeklyTotals,
    acwrStatus,
    acwrZoneDayCounts,
    periodTotals: {
      tonnageKg,
      setsCount,
      repsCount,
      sessionsCount: filteredChronological.length,
      metricTotal,
      acuteAvgNow: lastDailyPoint?.acuteAvg ?? null,
      chronicAvgNow: lastDailyPoint?.chronicAvg ?? null,
      periodDeltaPercent,
      activeDaysCount,
      totalCalendarDays: dailySeries.length,
    },
    strengthSummaries,
    exerciseRanking,
    pareto80Count,
    best1RmByExercise,
    telemetrySummary,
    reconciliation,
    auditChecks,
    insights,
  };
}
