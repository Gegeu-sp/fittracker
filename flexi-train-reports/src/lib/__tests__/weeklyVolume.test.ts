import { describe, expect, it } from "vitest";
import {
  buildWeeklyVolumeSeries,
  formatLocalIsoDate,
  type WorkoutVolumeEntry,
} from "@/lib/weeklyVolume";

describe("formatLocalIsoDate", () => {
  it("formats local calendar date without UTC day shift", () => {
    const lateNightLocal = new Date(2026, 11, 11, 23, 45, 0);
    expect(formatLocalIsoDate(lateNightLocal)).toBe("2026-12-11");
  });
});

describe("buildWeeklyVolumeSeries", () => {
  const referenceDate = new Date(2026, 11, 11, 14, 0, 0); // 2026-12-11

  it("returns 7 consecutive zeroed days when workouts list is empty", () => {
    const series = buildWeeklyVolumeSeries([], referenceDate);

    expect(series).toHaveLength(7);
    expect(series.map((p) => p.fullDate)).toEqual([
      "2026-12-05",
      "2026-12-06",
      "2026-12-07",
      "2026-12-08",
      "2026-12-09",
      "2026-12-10",
      "2026-12-11",
    ]);
    expect(series.every((p) => p.volume === 0)).toBe(true);
  });

  it("sums and rounds multiple workouts on the same local date and handles ISO timestamps or nulls", () => {
    const workouts: WorkoutVolumeEntry[] = [
      { data_treino: "2026-12-11", volume_total: 1200.4 },
      { data_treino: "2026-12-11T09:30:00Z", volume_total: 800.4 },
      { data_treino: "2026-12-05", volume_total: "450.6" },
      { data_treino: "2026-12-08", volume_total: null },
      { data_treino: "2026-11-01", volume_total: 9999 }, // outside 7-day window
    ];

    const series = buildWeeklyVolumeSeries(workouts, referenceDate);

    expect(series[0].volume).toBe(451);
    expect(series[3].volume).toBe(0);
    expect(series[6].volume).toBe(2001);
  });

  it("reflects additions, edits, and deletions immediately when recalculated", () => {
    const initial = buildWeeklyVolumeSeries(
      [{ data_treino: "2026-12-11", volume_total: 1000 }],
      referenceDate
    );
    expect(initial[6].volume).toBe(1000);

    const afterEdit = buildWeeklyVolumeSeries(
      [{ data_treino: "2026-12-11", volume_total: 2450 }],
      referenceDate
    );
    expect(afterEdit[6].volume).toBe(2450);

    const afterDelete = buildWeeklyVolumeSeries([], referenceDate);
    expect(afterDelete[6].volume).toBe(0);
  });
});
