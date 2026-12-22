import {
  computeStudentAnalytics,
  DEFAULT_ANALYTICS_CONFIG,
  parseSessionTelemetry,
  type AcwrZoneStatus,
} from "@/lib/studentAnalytics";
import { formatLocalIsoDate } from "@/lib/weeklyVolume";
import { formatDecimalPtBr } from "@/lib/numberFormat";
import type { Database } from "@/integrations/supabase/types";
import type { WorkoutWithDetails } from "@/services/apiWorkouts";

type AlunoRow = Database["public"]["Tables"]["alunos"]["Row"];

export interface PortfolioBreakdown {
  total: number;
  active: number;
  paused: number;
  inactive: number;
}

export interface DailySessionPoint {
  date: string;
  shortDate: string;
  weekday: string;
  sessionsCount: number;
  studentNames: string[];
}

export interface StudentOperationalRow {
  id: string;
  nome: string;
  fotoUrl: string | null;
  status: string;
  whatsapp: string | null;
  telefone: string | null;
  totalWorkouts: number;
  lastWorkoutDate: string | null;
  daysSinceLastWorkout: number | null;
  sessionsLast7d: number;
  sessionsLast28d: number;
  weeklyFrequency28d: number;
  acwrStatus: AcwrZoneStatus;
}

export interface DashboardAttentionAlert {
  id: string;
  alunoId: string;
  alunoNome: string;
  fotoUrl: string | null;
  type: "inactivity" | "acwr_risk" | "acwr_low";
  severity: "danger" | "warn" | "info";
  title: string;
  detail: string;
  daysSinceLastWorkout: number | null;
}

export interface DashboardOverview {
  portfolio: PortfolioBreakdown;
  sessionsLast7Days: number;
  sessionsPrev7Days: number;
  sessionsDelta7d: number;
  engagedActiveStudents7d: number;
  adherenceRate7d: number;
  dailySessionsSeries: DailySessionPoint[];
  studentRows: StudentOperationalRow[];
  attentionAlerts: DashboardAttentionAlert[];
  attentionStudentCount: number;
}

export interface WeeklyReportSeriesPoint {
  weekStart: string;
  weekLabel: string;
  sessions: number;
  uniqueStudents: number;
}

export interface ActiveStudentRankingItem {
  id: string;
  nome: string;
  status: string;
  workoutCount: number;
  totalVolume: number;
}

export interface PopularExerciseItem {
  name: string;
  count: number;
}

export interface ReportsSummary {
  periodDays: number;
  startDate: string;
  endDate: string;
  totalWorkouts: number;
  totalExercises: number;
  totalSets: number;
  studentsTrainedCount: number;
  totalRegisteredStudents: number;
  avgSessionsPerWeek: number;
  weeklySessionsSeries: WeeklyReportSeriesPoint[];
  topActiveStudents: ActiveStudentRankingItem[];
  topExercises: PopularExerciseItem[];
}

export interface HistoryStats {
  totalWorkouts: number;
  totalVolume: number;
  uniqueExercisesCount: number;
}

function addLocalDays(date: Date, deltaDays: number): Date {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + deltaDays,
  );
}

function parseIsoToLocalMidnight(iso: string): Date | null {
  const part = iso.split("T")[0];
  const segments = part.split("-");
  if (segments.length !== 3) return null;
  const year = Number(segments[0]);
  const month = Number(segments[1]);
  const day = Number(segments[2]);
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return null;
  }
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

function diffDaysLocal(fromIso: string, toDate: Date): number | null {
  const from = parseIsoToLocalMidnight(fromIso);
  if (!from) return null;
  const toMidnight = new Date(
    toDate.getFullYear(),
    toDate.getMonth(),
    toDate.getDate(),
  );
  return Math.round((toMidnight.getTime() - from.getTime()) / (24 * 60 * 60 * 1000));
}

function formatShortBrDate(iso: string): string {
  const [, month, day] = iso.split("-");
  if (!month || !day) return iso;
  return `${day}/${month}`;
}

export function extractSessionDurationMinutes(observacoes: string | null): number | null {
  return parseSessionTelemetry(observacoes).durationMinutes;
}

export function computeDashboardOverview(
  students: AlunoRow[],
  workouts: WorkoutWithDetails[],
  referenceDate: Date = new Date(),
): DashboardOverview {
  const todayMidnight = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );
  const todayIso = formatLocalIsoDate(todayMidnight);
  const start7dIso = formatLocalIsoDate(addLocalDays(todayMidnight, -6));
  const prevStart7dIso = formatLocalIsoDate(addLocalDays(todayMidnight, -13));
  const prevEnd7dIso = formatLocalIsoDate(addLocalDays(todayMidnight, -7));
  const start28dIso = formatLocalIsoDate(addLocalDays(todayMidnight, -27));

  const portfolio: PortfolioBreakdown = {
    total: students.length,
    active: students.filter((s) => s.status === "ativo").length,
    paused: students.filter((s) => s.status === "pausado").length,
    inactive: students.filter((s) => s.status === "inativo").length,
  };

  const studentNameById = new Map(students.map((s) => [s.id, s.nome]));
  const workoutsByStudent = new Map<string, WorkoutWithDetails[]>();
  const workoutsByDate = new Map<string, WorkoutWithDetails[]>();

  let sessionsLast7Days = 0;
  let sessionsPrev7Days = 0;
  const engagedStudentIds7d = new Set<string>();

  for (const workout of workouts) {
    const dateKey = (workout.data_treino || "").split("T")[0];
    if (!dateKey) continue;

    const studentList = workoutsByStudent.get(workout.aluno_id) ?? [];
    studentList.push(workout);
    workoutsByStudent.set(workout.aluno_id, studentList);

    const dayList = workoutsByDate.get(dateKey) ?? [];
    dayList.push(workout);
    workoutsByDate.set(dateKey, dayList);

    if (dateKey >= start7dIso && dateKey <= todayIso) {
      sessionsLast7Days += 1;
      engagedStudentIds7d.add(workout.aluno_id);
    } else if (dateKey >= prevStart7dIso && dateKey <= prevEnd7dIso) {
      sessionsPrev7Days += 1;
    }
  }

  const sessionsDelta7d = sessionsLast7Days - sessionsPrev7Days;

  const dailySessionsSeries: DailySessionPoint[] = Array.from(
    { length: 14 },
    (_, index) => {
      const dateObj = addLocalDays(todayMidnight, -(13 - index));
      const iso = formatLocalIsoDate(dateObj);
      const dayWorkouts = workoutsByDate.get(iso) ?? [];
      const uniqueNames = Array.from(
        new Set(
          dayWorkouts
            .map((w) => w.aluno?.nome || studentNameById.get(w.aluno_id) || "Aluno")
            .filter(Boolean),
        ),
      ).sort((a, b) => a.localeCompare(b, "pt-BR"));

      return {
        date: iso,
        shortDate: formatShortBrDate(iso),
        weekday: dateObj.toLocaleDateString("pt-BR", { weekday: "short" }),
        sessionsCount: dayWorkouts.length,
        studentNames: uniqueNames,
      };
    },
  );

  const engagedActiveStudents7d = students.filter(
    (s) => s.status === "ativo" && engagedStudentIds7d.has(s.id),
  ).length;
  const adherenceRate7d =
    portfolio.active > 0
      ? Math.round((engagedActiveStudents7d / portfolio.active) * 100)
      : 0;

  const studentRows: StudentOperationalRow[] = [];
  const attentionAlerts: DashboardAttentionAlert[] = [];

  for (const student of students) {
    const studentWorkouts = workoutsByStudent.get(student.id) ?? [];
    const sortedDates = studentWorkouts
      .map((w) => (w.data_treino || "").split("T")[0])
      .filter((d) => d.length === 10 && d <= todayIso)
      .sort((a, b) => b.localeCompare(a));

    const lastWorkoutDate = sortedDates[0] ?? null;
    const daysSinceLastWorkout = lastWorkoutDate
      ? diffDaysLocal(lastWorkoutDate, todayMidnight)
      : null;

    let sessionsLast7d = 0;
    let sessionsLast28d = 0;
    for (const dateKey of sortedDates) {
      if (dateKey >= start7dIso && dateKey <= todayIso) {
        sessionsLast7d += 1;
      }
      if (dateKey >= start28dIso && dateKey <= todayIso) {
        sessionsLast28d += 1;
      }
    }

    const analytics = computeStudentAnalytics(studentWorkouts, {
      ...DEFAULT_ANALYTICS_CONFIG,
      periodPreset: "84d",
      referenceDate: todayMidnight,
    });

    studentRows.push({
      id: student.id,
      nome: student.nome,
      fotoUrl: student.foto_url ?? null,
      status: student.status,
      whatsapp: student.whatsapp ?? null,
      telefone: student.telefone ?? null,
      totalWorkouts: studentWorkouts.length,
      lastWorkoutDate,
      daysSinceLastWorkout,
      sessionsLast7d,
      sessionsLast28d,
      weeklyFrequency28d: Math.round((sessionsLast28d / 4) * 10) / 10,
      acwrStatus: analytics.acwrStatus,
    });

    if (student.status === "ativo") {
      if (daysSinceLastWorkout === null) {
        attentionAlerts.push({
          id: `${student.id}-inactivity-never`,
          alunoId: student.id,
          alunoNome: student.nome,
          fotoUrl: student.foto_url ?? null,
          type: "inactivity",
          severity: "danger",
          title: "Sem treinos registrados",
          detail: "Aluno ativo ainda sem nenhuma sessão lançada",
          daysSinceLastWorkout: null,
        });
      } else if (daysSinceLastWorkout >= 14) {
        attentionAlerts.push({
          id: `${student.id}-inactivity-14d`,
          alunoId: student.id,
          alunoNome: student.nome,
          fotoUrl: student.foto_url ?? null,
          type: "inactivity",
          severity: "danger",
          title: `${daysSinceLastWorkout} dias sem treinar`,
          detail: "Risco alto de abandono — recomenda-se contato",
          daysSinceLastWorkout,
        });
      } else if (daysSinceLastWorkout >= 7) {
        attentionAlerts.push({
          id: `${student.id}-inactivity-7d`,
          alunoId: student.id,
          alunoNome: student.nome,
          fotoUrl: student.foto_url ?? null,
          type: "inactivity",
          severity: "warn",
          title: `${daysSinceLastWorkout} dias sem treinar`,
          detail: "Frequência caiu na última semana",
          daysSinceLastWorkout,
        });
      }

      if (analytics.acwrStatus.key === "risk" && analytics.acwrStatus.value !== null) {
        attentionAlerts.push({
          id: `${student.id}-acwr-risk`,
          alunoId: student.id,
          alunoNome: student.nome,
          fotoUrl: student.foto_url ?? null,
          type: "acwr_risk",
          severity: "danger",
          title: `Pico agudo (ACWR ${formatDecimalPtBr(analytics.acwrStatus.value, 2)})`,
          detail: "Carga recente >1,5x acima da média crônica individual",
          daysSinceLastWorkout,
        });
      } else if (
        analytics.acwrStatus.key === "low" &&
        analytics.acwrStatus.value !== null &&
        (daysSinceLastWorkout === null || daysSinceLastWorkout < 7)
      ) {
        attentionAlerts.push({
          id: `${student.id}-acwr-low`,
          alunoId: student.id,
          alunoNome: student.nome,
          fotoUrl: student.foto_url ?? null,
          type: "acwr_low",
          severity: "info",
          title: `Ritmo reduzido (ACWR ${formatDecimalPtBr(analytics.acwrStatus.value, 2)})`,
          detail: "Estímulo abaixo da base crônica (<0,8)",
          daysSinceLastWorkout,
        });
      }
    }
  }

  const severityOrder: Record<DashboardAttentionAlert["severity"], number> = {
    danger: 0,
    warn: 1,
    info: 2,
  };

  attentionAlerts.sort((a, b) => {
    const diff = severityOrder[a.severity] - severityOrder[b.severity];
    if (diff !== 0) return diff;
    const da = a.daysSinceLastWorkout ?? Number.MAX_SAFE_INTEGER;
    const db = b.daysSinceLastWorkout ?? Number.MAX_SAFE_INTEGER;
    return db - da;
  });

  studentRows.sort((a, b) => {
    if (a.status === "ativo" && b.status !== "ativo") return -1;
    if (a.status !== "ativo" && b.status === "ativo") return 1;
    const la = a.lastWorkoutDate ?? "";
    const lb = b.lastWorkoutDate ?? "";
    if (la !== lb) return lb.localeCompare(la);
    return a.nome.localeCompare(b.nome, "pt-BR");
  });

  const attentionStudentCount = new Set(
    attentionAlerts.map((alert) => alert.alunoId),
  ).size;

  return {
    portfolio,
    sessionsLast7Days,
    sessionsPrev7Days,
    sessionsDelta7d,
    engagedActiveStudents7d,
    adherenceRate7d,
    dailySessionsSeries,
    studentRows,
    attentionAlerts,
    attentionStudentCount,
  };
}

function getMondayWeekStartIso(isoDate: string): string {
  const local = parseIsoToLocalMidnight(isoDate);
  if (!local) return isoDate;
  const dayOfWeek = local.getDay();
  const offset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  return formatLocalIsoDate(addLocalDays(local, offset));
}

export function computeReportsSummary(
  students: AlunoRow[],
  workouts: WorkoutWithDetails[],
  periodDays: number,
  referenceDate: Date = new Date(),
  alunoId?: string,
): ReportsSummary {
  const safeDays = Math.max(1, Math.round(periodDays));
  const todayMidnight = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );
  const endDate = formatLocalIsoDate(todayMidnight);
  const startDate = formatLocalIsoDate(addLocalDays(todayMidnight, -(safeDays - 1)));
  const filterByAluno = Boolean(alunoId && alunoId !== "all");

  const filtered = workouts.filter((w) => {
    if (filterByAluno && w.aluno_id !== alunoId) return false;
    const d = (w.data_treino || "").split("T")[0];
    return d >= startDate && d <= endDate;
  });

  const scopedStudents = filterByAluno
    ? students.filter((s) => s.id === alunoId)
    : students;

  let totalExercises = 0;
  let totalSets = 0;
  const trainedStudentIds = new Set<string>();
  const studentMap = new Map<string, { workoutCount: number; totalVolume: number }>();
  const exerciseBuckets = new Map<
    string,
    { count: number; variants: Map<string, number> }
  >();
  const weeklyMap = new Map<string, { sessions: number; students: Set<string> }>();

  for (const workout of filtered) {
    totalExercises += workout.total_exercicios || 0;
    totalSets += workout.total_series || 0;
    trainedStudentIds.add(workout.aluno_id);

    const prevStudent = studentMap.get(workout.aluno_id) ?? {
      workoutCount: 0,
      totalVolume: 0,
    };
    prevStudent.workoutCount += 1;
    prevStudent.totalVolume += Number(workout.volume_total) || 0;
    studentMap.set(workout.aluno_id, prevStudent);

    const dateKey = (workout.data_treino || "").split("T")[0];
    if (dateKey) {
      const weekStart = getMondayWeekStartIso(dateKey);
      const weekEntry = weeklyMap.get(weekStart) ?? {
        sessions: 0,
        students: new Set<string>(),
      };
      weekEntry.sessions += 1;
      weekEntry.students.add(workout.aluno_id);
      weeklyMap.set(weekStart, weekEntry);
    }

    for (const exercise of workout.exercises || []) {
      const trimmed = exercise.nome.trim();
      if (!trimmed) continue;
      const key = trimmed.toLowerCase();
      const bucket = exerciseBuckets.get(key) ?? {
        count: 0,
        variants: new Map<string, number>(),
      };
      bucket.count += 1;
      bucket.variants.set(trimmed, (bucket.variants.get(trimmed) ?? 0) + 1);
      exerciseBuckets.set(key, bucket);
    }
  }

  const weeklySessionsSeries: WeeklyReportSeriesPoint[] = Array.from(
    weeklyMap.entries(),
  )
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([weekStart, entry]) => ({
      weekStart,
      weekLabel: formatShortBrDate(weekStart),
      sessions: entry.sessions,
      uniqueStudents: entry.students.size,
    }));

  const studentById = new Map(students.map((s) => [s.id, s]));
  const topActiveStudents: ActiveStudentRankingItem[] = Array.from(
    studentMap.entries(),
  )
    .map(([id, stats]) => {
      const student = studentById.get(id);
      return {
        id,
        nome: student?.nome || "Aluno",
        status: student?.status || "ativo",
        workoutCount: stats.workoutCount,
        totalVolume: Math.round(stats.totalVolume),
      };
    })
    .filter((item) => item.workoutCount > 0)
    .sort((a, b) => {
      if (b.workoutCount !== a.workoutCount) return b.workoutCount - a.workoutCount;
      return b.totalVolume - a.totalVolume;
    });

  const topExercises: PopularExerciseItem[] = Array.from(exerciseBuckets.values())
    .map((bucket) => {
      let bestLabel = "";
      let bestFreq = -1;
      for (const [label, freq] of bucket.variants.entries()) {
        if (freq > bestFreq) {
          bestFreq = freq;
          bestLabel = label;
        }
      }
      return { name: bestLabel, count: bucket.count };
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const weeksSpan = Math.max(1, safeDays / 7);

  return {
    periodDays: safeDays,
    startDate,
    endDate,
    totalWorkouts: filtered.length,
    totalExercises,
    totalSets,
    studentsTrainedCount: trainedStudentIds.size,
    totalRegisteredStudents: scopedStudents.length,
    avgSessionsPerWeek: Math.round((filtered.length / weeksSpan) * 10) / 10,
    weeklySessionsSeries,
    topActiveStudents,
    topExercises,
  };
}

export function computeHistoryStats(workouts: WorkoutWithDetails[]): HistoryStats {
  const uniqueNames = new Set<string>();
  let totalVolume = 0;

  for (const workout of workouts) {
    totalVolume += Number(workout.volume_total) || 0;
    for (const exercise of workout.exercises || []) {
      const normalized = exercise.nome.trim().toLowerCase();
      if (normalized) {
        uniqueNames.add(normalized);
      }
    }
  }

  return {
    totalWorkouts: workouts.length,
    totalVolume: Math.round(totalVolume * 10) / 10,
    uniqueExercisesCount: uniqueNames.size,
  };
}
