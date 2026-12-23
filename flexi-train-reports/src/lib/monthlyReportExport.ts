import {
  formatDecimalPtBr,
  formatIntegerPtBr,
  formatKg,
  formatPercentPtBr,
} from "@/lib/numberFormat";
import {
  resolveExerciseCanonical,
  type ResolvedExerciseCatalog,
} from "@/lib/exerciseCatalog";
import { normalizeExerciseKey } from "@/lib/sessionLiveHelpers";
import {
  estimate1Rm,
  parseSessionTelemetry,
  parseSingleSideReps,
} from "@/lib/studentAnalytics";
import { formatDateDisplay } from "@/lib/utils";
import { parseEffectiveReps } from "@/lib/workoutParserModel";
import type { WorkoutWithDetails } from "@/services/apiWorkouts";

export interface MonthlyReportMonthOption {
  yearMonth: string; // YYYY-MM
  label: string;
  workoutCount: number;
}

export interface MonthlyWorkoutTypeBreakdown {
  tipoTreino: string;
  count: number;
  percentage: number;
}

export type PersonalRecordKind = "pr" | "first_record";
export type PersonalRecordMetric = "weight" | "estimated_1rm" | "both";

export interface MonthlyPersonalRecord {
  normalizedName: string;
  exerciseName: string;
  date: string;
  kind: PersonalRecordKind;
  metric: PersonalRecordMetric;
  currentWeightKg: number;
  previousWeightKg: number | null;
  current1RmKg: number;
  previous1RmKg: number | null;
}

export interface StudentMonthlyReportData {
  yearMonth: string;
  monthLabel: string;
  totalCount: number;
  totalVolume: number;
  averageVolume: number;
  avgSessionsPerWeek: number;
  totalExercises: number;
  totalSets: number;
  typeBreakdown: MonthlyWorkoutTypeBreakdown[];
  personalRecords: MonthlyPersonalRecord[];
  workouts: WorkoutWithDetails[];
}

function getDateOnly(iso: string | null | undefined): string {
  return (iso || "").split("T")[0];
}

export function formatYearMonthLabel(yearMonth: string): string {
  const [yStr, mStr] = yearMonth.split("-");
  const year = Number.parseInt(yStr, 10);
  const month = Number.parseInt(mStr, 10);
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    return yearMonth;
  }
  const date = new Date(year, month - 1, 1);
  const formatted = date.toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function getCurrentYearMonth(referenceDate: Date = new Date()): string {
  return `${referenceDate.getFullYear()}-${String(referenceDate.getMonth() + 1).padStart(2, "0")}`;
}

export function listAvailableMonths(
  workouts: WorkoutWithDetails[],
  referenceDate: Date = new Date(),
): MonthlyReportMonthOption[] {
  const counts = new Map<string, number>();
  const current = getCurrentYearMonth(referenceDate);
  counts.set(current, 0);

  for (const workout of workouts) {
    const ym = getDateOnly(workout.data_treino).slice(0, 7);
    if (/^\d{4}-\d{2}$/.test(ym)) {
      counts.set(ym, (counts.get(ym) ?? 0) + 1);
    }
  }

  return Array.from(counts.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([yearMonth, workoutCount]) => ({
      yearMonth,
      label: formatYearMonthLabel(yearMonth),
      workoutCount,
    }));
}

function getDaysInMonth(yearMonth: string): number {
  const [yStr, mStr] = yearMonth.split("-");
  const year = Number.parseInt(yStr, 10);
  const month = Number.parseInt(mStr, 10);
  if (!Number.isInteger(year) || !Number.isInteger(month)) return 30;
  return new Date(year, month, 0).getDate();
}

export function computeStudentMonthlyReport(
  workouts: WorkoutWithDetails[],
  yearMonth: string,
  catalog?: ResolvedExerciseCatalog,
): StudentMonthlyReportData {
  const monthStart = `${yearMonth}-01`;
  const monthWorkouts = workouts
    .filter((w) => getDateOnly(w.data_treino).startsWith(yearMonth))
    .sort((a, b) => getDateOnly(b.data_treino).localeCompare(getDateOnly(a.data_treino)));

  const priorWorkouts = workouts.filter((w) => {
    const d = getDateOnly(w.data_treino);
    return d.length === 10 && d < monthStart;
  });

  const totalCount = monthWorkouts.length;
  const totalVolume = Math.round(
    monthWorkouts.reduce((sum, w) => sum + (Number(w.volume_total) || 0), 0),
  );
  const averageVolume = totalCount > 0 ? Math.round(totalVolume / totalCount) : 0;
  const weeksInMonth = Math.max(1, getDaysInMonth(yearMonth) / 7);
  const avgSessionsPerWeek = Math.round((totalCount / weeksInMonth) * 10) / 10;
  const totalExercises = monthWorkouts.reduce(
    (sum, w) => sum + (Number(w.total_exercicios) || 0),
    0,
  );
  const totalSets = monthWorkouts.reduce(
    (sum, w) => sum + (Number(w.total_series) || 0),
    0,
  );

  // Distribuição por tipo de treino
  const typeCounts = new Map<string, number>();
  for (const w of monthWorkouts) {
    const label = w.tipo_treino?.trim() || "Sem categoria";
    typeCounts.set(label, (typeCounts.get(label) ?? 0) + 1);
  }
  const typeBreakdown: MonthlyWorkoutTypeBreakdown[] = Array.from(typeCounts.entries())
    .map(([tipoTreino, count]) => ({
      tipoTreino,
      count,
      percentage: totalCount > 0 ? Math.round((count / totalCount) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.count - a.count);

  // Melhor marca histórica estritamente anterior ao mês selecionado
  const priorBest = new Map<string, { weightKg: number; estimated1RmKg: number }>();
  for (const workout of priorWorkouts) {
    for (const exercise of workout.exercises || []) {
      const resolved = catalog
        ? resolveExerciseCanonical(exercise.nome || "", catalog)
        : null;
      const key = resolved
        ? resolved.normalizedKey
        : normalizeExerciseKey(exercise.nome || "");
      if (!key) continue;

      for (const s of exercise.exercise_sets || []) {
        const weightKg = Number(s.peso) || 0;
        const effectiveReps = parseEffectiveReps(s.repeticoes);
        if (weightKg <= 0 || effectiveReps <= 0) continue;

        const singleReps = parseSingleSideReps(s.repeticoes);
        const oneRm = estimate1Rm(weightKg, singleReps, "epley");
        const prev = priorBest.get(key) ?? { weightKg: 0, estimated1RmKg: 0 };
        priorBest.set(key, {
          weightKg: Math.max(prev.weightKg, weightKg),
          estimated1RmKg: Math.max(prev.estimated1RmKg, oneRm),
        });
      }
    }
  }

  // Melhor marca dentro do mês selecionado (somente cargas externas > 0)
  const monthBest = new Map<
    string,
    {
      exerciseName: string;
      date: string;
      weightKg: number;
      estimated1RmKg: number;
      bestWeightDate: string;
      best1RmDate: string;
    }
  >();

  for (const workout of monthWorkouts) {
    const d = getDateOnly(workout.data_treino);
    for (const exercise of workout.exercises || []) {
      const resolved = catalog
        ? resolveExerciseCanonical(exercise.nome || "", catalog)
        : null;
      const key = resolved
        ? resolved.normalizedKey
        : normalizeExerciseKey(exercise.nome || "");
      const displayName = resolved ? resolved.canonicalName : exercise.nome;
      if (!key) continue;

      for (const s of exercise.exercise_sets || []) {
        const weightKg = Number(s.peso) || 0;
        const effectiveReps = parseEffectiveReps(s.repeticoes);
        if (weightKg <= 0 || effectiveReps <= 0) continue;

        const singleReps = parseSingleSideReps(s.repeticoes);
        const oneRm = estimate1Rm(weightKg, singleReps, "epley");
        const existing = monthBest.get(key);
        if (!existing) {
          monthBest.set(key, {
            exerciseName: displayName,
            date: d,
            weightKg,
            estimated1RmKg: oneRm,
            bestWeightDate: d,
            best1RmDate: d,
          });
        } else {
          if (weightKg > existing.weightKg) {
            existing.weightKg = weightKg;
            existing.bestWeightDate = d;
          }
          if (oneRm > existing.estimated1RmKg) {
            existing.estimated1RmKg = oneRm;
            existing.best1RmDate = d;
          }
        }
      }
    }
  }

  const personalRecords: MonthlyPersonalRecord[] = [];
  for (const [key, current] of monthBest.entries()) {
    const prev = priorBest.get(key);
    if (!prev) {
      personalRecords.push({
        normalizedName: key,
        exerciseName: current.exerciseName,
        date: current.best1RmDate || current.date,
        kind: "first_record",
        metric: "both",
        currentWeightKg: Math.round(current.weightKg * 10) / 10,
        previousWeightKg: null,
        current1RmKg: Math.round(current.estimated1RmKg * 10) / 10,
        previous1RmKg: null,
      });
      continue;
    }

    const beatWeight = current.weightKg > prev.weightKg + 0.01;
    const beat1Rm = current.estimated1RmKg > prev.estimated1RmKg + 0.05;
    if (beatWeight || beat1Rm) {
      personalRecords.push({
        normalizedName: key,
        exerciseName: current.exerciseName,
        date: beat1Rm ? current.best1RmDate : current.bestWeightDate,
        kind: "pr",
        metric: beatWeight && beat1Rm ? "both" : beatWeight ? "weight" : "estimated_1rm",
        currentWeightKg: Math.round(current.weightKg * 10) / 10,
        previousWeightKg: Math.round(prev.weightKg * 10) / 10,
        current1RmKg: Math.round(current.estimated1RmKg * 10) / 10,
        previous1RmKg: Math.round(prev.estimated1RmKg * 10) / 10,
      });
    }
  }

  personalRecords.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === "pr" ? -1 : 1;
    return a.exerciseName.localeCompare(b.exerciseName, "pt-BR");
  });

  return {
    yearMonth,
    monthLabel: formatYearMonthLabel(yearMonth),
    totalCount,
    totalVolume,
    averageVolume,
    avgSessionsPerWeek,
    totalExercises,
    totalSets,
    typeBreakdown,
    personalRecords,
    workouts: monthWorkouts,
  };
}

export function formatMonthlyReportShareText(
  studentName: string,
  report: StudentMonthlyReportData,
): string {
  const lines: string[] = [
    `📊 *Relatório Mensal • ${studentName}* (${report.monthLabel})`,
    `🧰 Treinos realizados: ${formatIntegerPtBr(report.totalCount)}`,
    `📅 Frequência média: ${formatDecimalPtBr(report.avgSessionsPerWeek, 1)} aula(s)/sem`,
    `🏋️ Volume total: ${formatKg(report.totalVolume)}`,
    `📈 Média por treino: ${formatKg(report.averageVolume)}`,
  ];

  if (report.typeBreakdown.length > 0) {
    lines.push("", "*Distribuição por tipo:*");
    report.typeBreakdown.forEach((item) => {
      lines.push(`• ${item.tipoTreino}: ${item.count} (${formatPercentPtBr(item.percentage, { decimals: 0 })})`);
    });
  }

  const realPrs = report.personalRecords.filter((pr) => pr.kind === "pr");
  if (realPrs.length > 0) {
    lines.push("", "🏆 *Novos Recordes Pessoais (PRs):*");
    realPrs.slice(0, 8).forEach((pr) => {
      lines.push(
        `• ${pr.exerciseName}: ${formatKg(pr.currentWeightKg)} (1RM est. ${formatKg(pr.current1RmKg)})`,
      );
    });
  }

  return lines.join("\n");
}

export function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (/[;"\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildReportsCsv(workouts: WorkoutWithDetails[]): string {
  const header = [
    "Data",
    "Aluno",
    "Tipo de Treino",
    "Exercícios",
    "Séries",
    "Repetições",
    "Volume (kg)",
    "Duração (min)",
    "FC Média (bpm)",
    "PSE",
    "Observações",
  ]
    .map(escapeCsvCell)
    .join(";");

  const rows = workouts.map((workout) => {
    const telemetry = parseSessionTelemetry(workout.observacoes);
    const cols = [
      formatDateDisplay(workout.data_treino),
      workout.aluno?.nome || "Aluno",
      workout.tipo_treino || "",
      workout.total_exercicios || 0,
      workout.total_series || 0,
      workout.total_repeticoes || 0,
      formatDecimalPtBr(Number(workout.volume_total) || 0, 1),
      telemetry.durationMinutes !== null
        ? formatDecimalPtBr(telemetry.durationMinutes, 1)
        : "",
      telemetry.avgHrBpm !== null ? telemetry.avgHrBpm : "",
      telemetry.rpe !== null ? telemetry.rpe : "",
      workout.observacoes || "",
    ];
    return cols.map(escapeCsvCell).join(";");
  });

  return `\uFEFF${[header, ...rows].join("\r\n")}`;
}

export function triggerCsvDownload(csvContent: string, filename: string): void {
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
