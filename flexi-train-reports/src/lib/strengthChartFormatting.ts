import { formatIntegerPtBr, formatKg } from "@/lib/numberFormat";
import type { NormalizedExercise, PrilepinAnalysis } from "@/lib/studentAnalytics";

export interface PrilepinZoneVerdict {
  badgeLabel: string;
  tone: "ok" | "info" | "warn" | "danger";
  headline: string;
  detail: string;
  activeRowLabel: string | null;
}

export interface PrilepinGaugeSegments {
  maxScale: number;
  underWidthPct: number;
  idealLeftPct: number;
  idealWidthPct: number;
  excessLeftPct: number;
  excessWidthPct: number;
  markerLeftPct: number;
}

/**
 * Converts an ISO date (`YYYY-MM-DD`) to a short Brazilian label (`dd/MM`)
 * without timezone shifts.
 */
export function formatWeekShortLabel(startDateIso: string | null | undefined): string {
  if (!startDateIso) return "—";
  const match = startDateIso.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return startDateIso;
  return `${match[3]}/${match[2]}`;
}

/**
 * Builds a concise, human-readable summary of what the student actually lifted
 * in the selected session exercise (e.g. "3×10 com 60 kg · 1×8 com 70 kg").
 */
export function formatExerciseExecutionSummary(
  exercise: Pick<NormalizedExercise, "sets"> | null | undefined,
): string {
  if (!exercise || exercise.sets.length === 0) {
    return "Sem séries registradas nesta sessão.";
  }

  return exercise.sets
    .map((setItem) => {
      const weightLabel = setItem.weightKg > 0 ? `com ${formatKg(setItem.weightKg)}` : "peso corporal";
      return `${setItem.series}×${setItem.repeticoesRaw} ${weightLabel}`;
    })
    .join(" · ");
}

/**
 * Computes normalized percentage segments for the 3-zone Prilepin gauge
 * (Abaixo, Zona Ideal, Excedente) and a clamped marker position.
 */
export function computePrilepinGaugeSegments(
  recommendedRange: [number, number],
  totalReps: number,
): PrilepinGaugeSegments {
  const minReps = Math.max(0, recommendedRange[0]);
  const maxReps = Math.max(minReps + 1, recommendedRange[1]);
  const safeTotal = Number.isFinite(totalReps) ? Math.max(0, totalReps) : 0;
  const maxScale = Math.max(maxReps * 1.4, safeTotal * 1.15, 10);

  const underWidthPct = Math.min(100, (minReps / maxScale) * 100);
  const idealWidthPct = Math.max(4, Math.min(100 - underWidthPct, ((maxReps - minReps) / maxScale) * 100));
  const excessLeftPct = Math.min(100, underWidthPct + idealWidthPct);
  const excessWidthPct = Math.max(0, 100 - excessLeftPct);
  const rawMarker = (safeTotal / maxScale) * 100;
  const markerLeftPct = Math.min(96, Math.max(4, rawMarker));

  return {
    maxScale: Math.round(maxScale),
    underWidthPct,
    idealLeftPct: underWidthPct,
    idealWidthPct,
    excessLeftPct,
    excessWidthPct,
    markerLeftPct,
  };
}

/**
 * Translates technical Prilepin analysis statuses into plain Portuguese
 * guidance suitable for personal trainers and students.
 */
export function getPrilepinZoneVerdict(prilepin: PrilepinAnalysis): PrilepinZoneVerdict {
  const minReps = prilepin.recommendedRange?.[0] ?? 0;
  const maxReps = prilepin.recommendedRange?.[1] ?? 0;
  const intensity = Math.round(prilepin.avgIntensityPercent);
  const ref1Rm = formatKg(prilepin.reference1RmKg);

  switch (prilepin.status) {
    case "optimal":
      return {
        badgeLabel: "Dose ideal",
        tone: "ok",
        headline: "Volume excelente para essa carga",
        detail: `${prilepin.exerciseName} somou ${formatIntegerPtBr(prilepin.totalReps)} repetições a ${intensity}% do 1RM (${ref1Rm}) — bem dentro da faixa ideal de ${minReps} a ${maxReps} reps.`,
        activeRowLabel: prilepin.zoneLabel,
      };
    case "under": {
      const missing = Math.max(0, minReps - prilepin.totalReps);
      return {
        badgeLabel: "Abaixo da dose",
        tone: "info",
        headline: "Espaço para mais estímulo se houver energia",
        detail: `Foram ${formatIntegerPtBr(prilepin.totalReps)} repetições a ${intensity}% do 1RM (${ref1Rm}). Faltam cerca de ${formatIntegerPtBr(missing)} rep(s) para entrar na zona ideal (${minReps}–${maxReps} reps).`,
        activeRowLabel: prilepin.zoneLabel,
      };
    }
    case "excess":
      return {
        badgeLabel: "Acima do teto",
        tone: "warn",
        headline: "Volume alto para essa intensidade",
        detail: `Foram ${formatIntegerPtBr(prilepin.excessReps)} rep(s) acima do teto (${maxReps} reps) para ${intensity}% do 1RM (${ref1Rm}). Atenção à queda de técnica ou acúmulo de fadiga nas últimas séries.`,
        activeRowLabel: prilepin.zoneLabel,
      };
    case "below_55":
      return {
        badgeLabel: "Treino metabólico / leve",
        tone: "info",
        headline: "Carga abaixo de 55% do 1RM estimado",
        detail: `Intensidade média de ${intensity}% (1RM de referência: ${ref1Rm}). O Guia de Prilepin foi criado para cargas de força (≥55%); use este bloco apenas como contexto de resistência/hipertrofia leve.`,
        activeRowLabel: null,
      };
    case "no_ref":
    default:
      return {
        badgeLabel: "Sem referência de carga",
        tone: "info",
        headline: "Sem carga registrada para comparar",
        detail: "Registre peso acima de 0 kg neste exercício para estimar o 1RM e enquadrar a dose de repetições.",
        activeRowLabel: null,
      };
  }
}
