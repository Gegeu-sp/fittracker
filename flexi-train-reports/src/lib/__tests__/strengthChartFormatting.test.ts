import { describe, expect, it } from "vitest";
import {
  computePrilepinGaugeSegments,
  formatExerciseExecutionSummary,
  formatWeekShortLabel,
  getPrilepinZoneVerdict,
} from "@/lib/strengthChartFormatting";
import type { PrilepinAnalysis } from "@/lib/studentAnalytics";

const basePrilepin: PrilepinAnalysis = {
  sessionId: "s1",
  exerciseName: "Supino reto",
  reference1RmKg: 100,
  avgIntensityPercent: 75,
  totalReps: 18,
  zoneLabel: "70–80%",
  recommendedRange: [12, 24],
  optimalReps: 18,
  status: "optimal",
  excessReps: 0,
};

describe("strengthChartFormatting", () => {
  it("formats ISO week start dates as dd/MM without timezone shifts", () => {
    expect(formatWeekShortLabel("2026-12-08")).toBe("08/12");
    expect(formatWeekShortLabel("2026-01-05")).toBe("05/01");
    expect(formatWeekShortLabel(null)).toBe("—");
    expect(formatWeekShortLabel("")).toBe("—");
  });

  it("summarizes real exercise execution in plain Portuguese with pt-BR loads", () => {
    expect(
      formatExerciseExecutionSummary({
        sets: [
          {
            series: 3,
            repeticoesRaw: "10",
            effectiveRepsPerSet: 10,
            singleSideRepsPerSet: 10,
            totalReps: 30,
            weightKg: 60,
            volumeKg: 1800,
            estimated1RmKg: 80,
            isHighRepLowPrecision: false,
          },
          {
            series: 1,
            repeticoesRaw: "8",
            effectiveRepsPerSet: 8,
            singleSideRepsPerSet: 8,
            totalReps: 8,
            weightKg: 0,
            volumeKg: 0,
            estimated1RmKg: 0,
            isHighRepLowPrecision: false,
          },
        ],
      }),
    ).toBe("3×10 com 60 kg · 1×8 peso corporal");

    expect(formatExerciseExecutionSummary({ sets: [] })).toContain("Sem séries");
  });

  it("computes normalized Prilepin gauge segments and clamps marker inside bar", () => {
    const seg = computePrilepinGaugeSegments([12, 24], 18);
    expect(seg.underWidthPct + seg.idealWidthPct + seg.excessWidthPct).toBeCloseTo(100, 1);
    expect(seg.markerLeftPct).toBeGreaterThan(seg.idealLeftPct);
    expect(seg.markerLeftPct).toBeLessThan(seg.excessLeftPct);

    const overflow = computePrilepinGaugeSegments([12, 24], 999);
    expect(overflow.markerLeftPct).toBeLessThanOrEqual(96);

    const zero = computePrilepinGaugeSegments([12, 24], 0);
    expect(zero.markerLeftPct).toBeGreaterThanOrEqual(4);
  });

  it("produces plain Portuguese verdicts for all 5 Prilepin statuses", () => {
    expect(getPrilepinZoneVerdict({ ...basePrilepin, status: "optimal" })).toMatchObject({
      badgeLabel: "Dose ideal",
      tone: "ok",
      activeRowLabel: "70–80%",
    });
    expect(
      getPrilepinZoneVerdict({ ...basePrilepin, status: "under", totalReps: 8 }),
    ).toMatchObject({
      badgeLabel: "Abaixo da dose",
      tone: "info",
      activeRowLabel: "70–80%",
    });
    expect(
      getPrilepinZoneVerdict({
        ...basePrilepin,
        status: "excess",
        totalReps: 30,
        excessReps: 6,
      }),
    ).toMatchObject({
      badgeLabel: "Acima do teto",
      tone: "warn",
      activeRowLabel: "70–80%",
    });
    expect(
      getPrilepinZoneVerdict({
        ...basePrilepin,
        status: "below_55",
        avgIntensityPercent: 45,
        zoneLabel: null,
        recommendedRange: null,
      }),
    ).toMatchObject({
      badgeLabel: "Treino metabólico / leve",
      activeRowLabel: null,
    });
    expect(
      getPrilepinZoneVerdict({
        ...basePrilepin,
        status: "no_ref",
        reference1RmKg: 0,
        zoneLabel: null,
        recommendedRange: null,
      }),
    ).toMatchObject({
      badgeLabel: "Sem referência de carga",
      activeRowLabel: null,
    });
  });
});
