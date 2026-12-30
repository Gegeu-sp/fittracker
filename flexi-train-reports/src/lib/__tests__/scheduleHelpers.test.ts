import { describe, expect, it } from "vitest";
import {
  computeAttendanceStats,
  detectScheduleConflicts,
  expandWeeklyRecurrenceDates,
  formatRelativeDaysLabel,
  getTodaySessions,
  getWeekDates,
  parseTimeToMinutes,
  type ScheduledSession,
} from "@/lib/scheduleHelpers";

function makeSession(
  id: string,
  date: string,
  hora: string,
  duracao = 60,
  status: ScheduledSession["status"] = "agendada",
): ScheduledSession {
  return {
    id,
    user_id: "u1",
    aluno_id: `a-${id}`,
    data_aula: date,
    hora_inicio: hora,
    duracao_min: duracao,
    foco_divisao: "Treino A",
    status,
    observacoes: null,
    created_at: `${date}T10:00:00Z`,
    updated_at: `${date}T10:00:00Z`,
  };
}

describe("scheduleHelpers", () => {
  it("parses valid HH:MM times and rejects invalid values", () => {
    expect(parseTimeToMinutes("08:30")).toBe(510);
    expect(parseTimeToMinutes("24:00")).toBeNull();
    expect(parseTimeToMinutes("abc")).toBeNull();
  });

  it("detects overlapping sessions on the same day while ignoring rescheduled ones", () => {
    const list = [
      makeSession("1", "2026-12-28", "08:00", 60),
      makeSession("2", "2026-12-28", "08:30", 60),
      makeSession("3", "2026-12-28", "09:30", 60),
      makeSession("4", "2026-12-28", "08:15", 60, "remarcada"),
    ];
    const conflicts = detectScheduleConflicts(list);
    expect(conflicts.has("1")).toBe(true);
    expect(conflicts.has("2")).toBe(true);
    expect(conflicts.has("3")).toBe(false);
    expect(conflicts.has("4")).toBe(false);
  });

  it("computes attendance rate, today filter and Monday-Sunday week dates", () => {
    const list = [
      makeSession("1", "2026-12-28", "10:00", 60, "presente"),
      makeSession("2", "2026-12-28", "08:00", 60, "presente"),
      makeSession("3", "2026-12-28", "14:00", 60, "falta"),
      makeSession("4", "2026-12-29", "09:00", 60, "agendada"),
    ];
    const stats = computeAttendanceStats(list);
    expect(stats.attendanceRatePct).toBe(67);
    expect(stats.presentes).toBe(2);
    expect(stats.faltas).toBe(1);

    const today = getTodaySessions(list, new Date(2026, 11, 28));
    expect(today.map((s) => s.id)).toEqual(["2", "1", "3"]);

    const week = getWeekDates(new Date(2026, 11, 28)); // Mon 2026-12-28
    expect(week[0]).toBe("2026-12-28");
    expect(week[6]).toBe("2027-01-03");
  });

  it("expands weekly recurrence dates clamped to 1..12 weeks", () => {
    // 2026-12-28 is Monday (1)
    const dates = expandWeeklyRecurrenceDates("2026-12-28", [1, 3, 5], 2);
    expect(dates).toEqual([
      "2026-12-28",
      "2026-12-30",
      "2027-01-01",
      "2027-01-04",
      "2027-01-06",
      "2027-01-08",
    ]);

    expect(expandWeeklyRecurrenceDates("2026-12-28", [], 4)).toEqual([]);
    expect(expandWeeklyRecurrenceDates("invalid", [1], 4)).toEqual([]);
    expect(expandWeeklyRecurrenceDates("2026-12-28", [1], 0)).toHaveLength(1);
    expect(expandWeeklyRecurrenceDates("2026-12-28", [1], 20)).toHaveLength(12);
  });

  it("formats relative days label in Portuguese", () => {
    const ref = new Date(2026, 11, 30, 15, 0);
    expect(formatRelativeDaysLabel(null, ref)).toBe("Sem treinos");
    expect(formatRelativeDaysLabel("", ref)).toBe("Sem treinos");
    expect(formatRelativeDaysLabel("2026-12-30", ref)).toBe("Hoje");
    expect(formatRelativeDaysLabel("2026-12-29", ref)).toBe("Ontem");
    expect(formatRelativeDaysLabel("2026-12-25", ref)).toBe("Há 5d");
    expect(formatRelativeDaysLabel("2026-12-31", ref)).toBe("Hoje");
  });
});
