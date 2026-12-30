import { formatLocalIsoDate } from "@/lib/weeklyVolume";

export type ScheduledSessionStatus = "agendada" | "presente" | "falta" | "remarcada";

export interface ScheduledSession {
  id: string;
  user_id: string;
  aluno_id: string;
  data_aula: string;
  hora_inicio: string;
  duracao_min: number;
  foco_divisao: string | null;
  status: ScheduledSessionStatus;
  observacoes: string | null;
  created_at: string;
  updated_at: string;
  aluno?: {
    id: string;
    nome: string;
    status: string;
  } | null;
}

export const SCHEDULE_STATUS_META: Record<
  ScheduledSessionStatus,
  { label: string; badgeClass: string }
> = {
  agendada: {
    label: "Agendada",
    badgeClass: "border-sky-500/40 bg-sky-500/12 text-sky-700 dark:text-sky-300",
  },
  presente: {
    label: "Presente",
    badgeClass:
      "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  },
  falta: {
    label: "Falta",
    badgeClass: "border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-300",
  },
  remarcada: {
    label: "Remarcada",
    badgeClass: "border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300",
  },
};

export interface AttendanceStats {
  total: number;
  presentes: number;
  faltas: number;
  remarcadas: number;
  agendadas: number;
  attendanceRatePct: number;
}

export function parseTimeToMinutes(timeHHMM: string): number | null {
  const match = timeHHMM.trim().match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  if (!match) return null;
  return Number.parseInt(match[1], 10) * 60 + Number.parseInt(match[2], 10);
}

export function detectScheduleConflicts(sessions: ScheduledSession[]): Set<string> {
  const conflicts = new Set<string>();
  const byDay = new Map<string, ScheduledSession[]>();

  for (const session of sessions) {
    if (session.status === "remarcada") continue;
    const day = (session.data_aula || "").split("T")[0];
    if (!day) continue;
    const bucket = byDay.get(day) ?? [];
    bucket.push(session);
    byDay.set(day, bucket);
  }

  for (const daySessions of byDay.values()) {
    for (let i = 0; i < daySessions.length; i += 1) {
      const a = daySessions[i];
      const startA = parseTimeToMinutes(a.hora_inicio);
      if (startA === null) continue;
      const endA = startA + Math.max(15, a.duracao_min || 60);

      for (let j = i + 1; j < daySessions.length; j += 1) {
        const b = daySessions[j];
        const startB = parseTimeToMinutes(b.hora_inicio);
        if (startB === null) continue;
        const endB = startB + Math.max(15, b.duracao_min || 60);

        if (startA < endB && startB < endA) {
          conflicts.add(a.id);
          conflicts.add(b.id);
        }
      }
    }
  }

  return conflicts;
}

export function computeAttendanceStats(sessions: ScheduledSession[]): AttendanceStats {
  let presentes = 0;
  let faltas = 0;
  let remarcadas = 0;
  let agendadas = 0;

  for (const session of sessions) {
    if (session.status === "presente") presentes += 1;
    else if (session.status === "falta") faltas += 1;
    else if (session.status === "remarcada") remarcadas += 1;
    else agendadas += 1;
  }

  const resolved = presentes + faltas;
  const attendanceRatePct =
    resolved > 0 ? Math.round((presentes / resolved) * 100) : 0;

  return {
    total: sessions.length,
    presentes,
    faltas,
    remarcadas,
    agendadas,
    attendanceRatePct,
  };
}

export function getTodaySessions(
  sessions: ScheduledSession[],
  referenceDate: Date = new Date(),
): ScheduledSession[] {
  const todayIso = formatLocalIsoDate(referenceDate);
  return sessions
    .filter((s) => (s.data_aula || "").split("T")[0] === todayIso)
    .sort((a, b) => a.hora_inicio.localeCompare(b.hora_inicio));
}

export function getWeekDates(referenceDate: Date): string[] {
  const local = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );
  const day = local.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const monday = new Date(
    local.getFullYear(),
    local.getMonth(),
    local.getDate() + mondayOffset,
  );

  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    return formatLocalIsoDate(d);
  });
}

export const WEEKDAY_LABELS = [
  { value: 0, short: "Dom", label: "Domingo" },
  { value: 1, short: "Seg", label: "Segunda" },
  { value: 2, short: "Ter", label: "Terça" },
  { value: 3, short: "Qua", label: "Quarta" },
  { value: 4, short: "Qui", label: "Quinta" },
  { value: 5, short: "Sex", label: "Sexta" },
  { value: 6, short: "Sáb", label: "Sábado" },
] as const;

export function expandWeeklyRecurrenceDates(
  startDateIso: string,
  weekdays: number[],
  weeksCount: number,
): string[] {
  const cleanDate = (startDateIso || "").split("T")[0];
  const match = cleanDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return [];

  const year = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10) - 1;
  const day = Number.parseInt(match[3], 10);
  const start = new Date(year, month, day);
  if (Number.isNaN(start.getTime())) return [];

  const validWeekdays = new Set(
    weekdays.filter((w) => Number.isInteger(w) && w >= 0 && w <= 6),
  );
  if (validWeekdays.size === 0) return [];

  const safeWeeks = Math.max(1, Math.min(12, Math.floor(Number.isFinite(weeksCount) ? weeksCount : 1)));
  const totalDays = safeWeeks * 7;
  const results: string[] = [];

  for (let offset = 0; offset < totalDays; offset += 1) {
    const current = new Date(year, month, day + offset);
    if (validWeekdays.has(current.getDay())) {
      results.push(formatLocalIsoDate(current));
    }
  }

  return results;
}

export function formatRelativeDaysLabel(
  lastDateIso: string | null | undefined,
  referenceDate: Date = new Date(),
): string {
  const cleanDate = (lastDateIso || "").split("T")[0];
  const match = cleanDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return "Sem treinos";

  const target = new Date(
    Number.parseInt(match[1], 10),
    Number.parseInt(match[2], 10) - 1,
    Number.parseInt(match[3], 10),
  );
  if (Number.isNaN(target.getTime())) return "Sem treinos";

  const refMidnight = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );
  const diffMs = refMidnight.getTime() - target.getTime();
  const diffDays = Math.round(diffMs / 86_400_000);

  if (diffDays <= 0) return "Hoje";
  if (diffDays === 1) return "Ontem";
  return `Há ${diffDays}d`;
}
