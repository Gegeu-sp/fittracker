import { formatDateDisplay } from "@/lib/utils";
import {
  formatDecimalPtBr,
  formatIntegerPtBr,
  formatKg,
  formatPercentPtBr,
} from "@/lib/numberFormat";
import { serializeWorkoutToText, type SerializableExercise } from "@/lib/workoutParserModel";
import type {
  NormalizedExercise,
  NormalizedSession,
  StudentAnalyticsResult,
} from "@/lib/studentAnalytics";

export type PeriodParserMode = "consolidated" | "chronological";

export interface PrefillParserState {
  alunoId: string;
  workoutText: string;
  tipoTreino?: string;
  dataTreino?: string;
}

function toSerializableExercises(
  exercises: NormalizedExercise[],
): SerializableExercise[] {
  return exercises.map((ex) => ({
    nome: ex.name,
    exercise_sets: ex.sets.map((s) => ({
      series: s.series,
      repeticoes: s.repeticoesRaw,
      peso: s.weightKg,
    })),
  }));
}

/**
 * Gera texto estruturado no formato aceito pelo parseWorkoutTextModel a partir das sessões do período.
 */
export function buildPeriodParserText(
  sessions: NormalizedSession[],
  options: { mode: PeriodParserMode; includeSessionHeaders?: boolean },
): string {
  if (sessions.length === 0) return "";

  const chronological = [...sessions].sort((a, b) =>
    a.date.localeCompare(b.date),
  );

  if (options.mode === "consolidated") {
    const latestByExercise = new Map<string, NormalizedExercise>();
    for (const session of chronological) {
      for (const ex of session.exercises) {
        latestByExercise.set(ex.normalizedName, ex);
      }
    }
    return serializeWorkoutToText(
      toSerializableExercises(Array.from(latestByExercise.values())),
    );
  }

  const includeHeaders = options.includeSessionHeaders ?? true;
  return chronological
    .map((session) => {
      const body = serializeWorkoutToText(toSerializableExercises(session.exercises));
      if (!includeHeaders) return body;
      const focus = session.tipoTreino ? ` • ${session.tipoTreino}` : "";
      return `=== ${formatDateDisplay(session.date)}${focus} ===\n${body}`;
    })
    .filter((block) => block.trim().length > 0)
    .join("\n\n");
}

/**
 * Monta estado de navegação compatível com WorkoutParser.tsx mantendo o texto 100% parseável.
 */
export function buildPrefillParserState(
  alunoId: string,
  sessions: NormalizedSession[],
  options: { mode: PeriodParserMode; tipoTreino?: string; targetDate?: string },
): PrefillParserState {
  const workoutText =
    options.mode === "consolidated"
      ? buildPeriodParserText(sessions, { mode: "consolidated" })
      : buildPeriodParserText(sessions, {
          mode: "chronological",
          includeSessionHeaders: false,
        });

  return {
    alunoId,
    workoutText,
    tipoTreino: options.tipoTreino,
    dataTreino: options.targetDate,
  };
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? "");
  if (/[";\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Gera planilha CSV UTF-8 com BOM (;) contendo exclusivamente as séries das sessões filtradas no período.
 */
export function buildPeriodCsv(sessions: NormalizedSession[]): string {
  const header = [
    "data_treino",
    "tipo_treino",
    "exercicio",
    "grupamento_estimado",
    "serie_bloco",
    "series",
    "repeticoes",
    "peso_kg",
    "volume_kg",
    "duracao_min",
    "fc_media_bpm",
    "fc_max_bpm",
    "observacoes",
  ].join(";");

  const chronological = [...sessions].sort((a, b) =>
    a.date.localeCompare(b.date),
  );

  const lines: string[] = [header];

  for (const session of chronological) {
    for (const ex of session.exercises) {
      ex.sets.forEach((set, idx) => {
        lines.push(
          [
            escapeCsvCell(session.date),
            escapeCsvCell(session.tipoTreino || "Geral"),
            escapeCsvCell(ex.name),
            escapeCsvCell(ex.muscleGroup),
            idx + 1,
            set.series,
            escapeCsvCell(set.repeticoesRaw),
            set.weightKg,
            Math.round(set.volumeKg * 100) / 100,
            session.telemetry.durationMinutes ?? "",
            session.telemetry.avgHrBpm ?? "",
            session.telemetry.maxHrBpm ?? "",
            escapeCsvCell(session.observacoes || ""),
          ].join(";"),
        );
      });
    }
  }

  return `\uFEFF${lines.join("\n")}`;
}

/**
 * Gera resumo analítico em Português (pt-BR) do período selecionado para cópia ou compartilhamento.
 */
export function buildPeriodAnalyticalSummary(params: {
  studentName: string;
  periodLabel: string;
  analytics: StudentAnalyticsResult;
}): string {
  const { studentName, periodLabel, analytics } = params;
  const { periodTotals, acwrStatus, exerciseRanking, telemetrySummary } = analytics;

  const deltaText =
    periodTotals.periodDeltaPercent !== null
      ? `${formatPercentPtBr(periodTotals.periodDeltaPercent, { signed: true })} vs período anterior`
      : "sem comparativo anterior";

  const acwrText =
    acwrStatus.value !== null
      ? `${formatDecimalPtBr(acwrStatus.value, 2)} (${acwrStatus.label})`
      : "— (base crônica insuficiente)";

  const topExercises = exerciseRanking
    .slice(0, 5)
    .map(
      (ex, index) =>
        `${index + 1}. ${ex.exerciseName}: ${ex.setsCount} séries | ${formatIntegerPtBr(ex.metricValue)} (${formatPercentPtBr(ex.sharePercent)})`,
    );

  const lines = [
    `📊 Resumo de Treino • ${studentName}`,
    `🗓️ Período: ${periodLabel} (${formatDateDisplay(analytics.startDate)} a ${formatDateDisplay(analytics.endDate)})`,
    `🏋️ Sessões: ${periodTotals.sessionsCount} | Séries: ${formatIntegerPtBr(periodTotals.setsCount)} | Repetições: ${formatIntegerPtBr(periodTotals.repsCount)}`,
    `⚖️ Tonelagem Total: ${formatKg(periodTotals.tonnageKg)} (${deltaText})`,
    `📈 ACWR Atual: ${acwrText}`,
  ];

  if (telemetrySummary.sessionsWithHr > 0 && telemetrySummary.avgHrBpm !== null) {
    lines.push(
      `❤️ FC Média (real): ${telemetrySummary.avgHrBpm} bpm | Máx: ${telemetrySummary.maxHrBpm ?? "-"} bpm (${telemetrySummary.sessionsWithHr} sessão(ões))`,
    );
  }

  if (topExercises.length > 0) {
    lines.push("", "🏆 Principais Exercícios:", ...topExercises);
  }

  return lines.join("\n");
}
