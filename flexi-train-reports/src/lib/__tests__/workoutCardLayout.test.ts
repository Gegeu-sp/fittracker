import { describe, expect, it } from "vitest";
import { computeWorkoutCardLayout } from "@/lib/workoutCardLayout";

describe("computeWorkoutCardLayout", () => {
  it("assigns expected density tiers across 0..25 exercises", () => {
    expect(computeWorkoutCardLayout(0, "João").tier).toBe("spacious");
    expect(computeWorkoutCardLayout(1, "João").tier).toBe("spacious");
    expect(computeWorkoutCardLayout(3, "João").tier).toBe("spacious");
    expect(computeWorkoutCardLayout(4, "João").tier).toBe("standard");
    expect(computeWorkoutCardLayout(6, "João").tier).toBe("standard");
    expect(computeWorkoutCardLayout(7, "João").tier).toBe("compact");
    expect(computeWorkoutCardLayout(10, "João").tier).toBe("compact");
    expect(computeWorkoutCardLayout(11, "João").tier).toBe("extended");
    expect(computeWorkoutCardLayout(15, "João").tier).toBe("extended");
    expect(computeWorkoutCardLayout(20, "João").tier).toBe("extended");
    expect(computeWorkoutCardLayout(25, "João").tier).toBe("extended");
  });

  it("enforces fixed 720px width, >= 1280px minHeight, and vertical growth", () => {
    [1, 3, 6, 10, 15, 20, 25].forEach((count) => {
      const cfg = computeWorkoutCardLayout(count, "Maria Santos");
      expect(cfg.cardWidth).toBe(720);
      expect(cfg.minHeight).toBe(1280);
      expect(cfg.allowVerticalGrowth).toBe(true);
      expect(cfg.columns.setsWidth).toBeGreaterThanOrEqual(62);
      expect(cfg.columns.repsWidth).toBeGreaterThanOrEqual(72);
      expect(cfg.columns.volumeWidth).toBeGreaterThanOrEqual(114);
      expect(cfg.typography.exerciseNameFontSize).toBeGreaterThanOrEqual(15);
      expect(cfg.typography.statValueFontSize).toBeGreaterThanOrEqual(16);
    });
  });

  it("scales title font size based on student name length thresholds", () => {
    expect(computeWorkoutCardLayout(5, "Ana").titleFontSize).toBe(46);
    expect(computeWorkoutCardLayout(5, "Carlos Eduardo").titleFontSize).toBe(46); // 14 chars
    expect(computeWorkoutCardLayout(5, "Carlos Eduardo1").titleFontSize).toBe(40); // 15 chars
    expect(computeWorkoutCardLayout(5, "Maria Clara Almeida").titleFontSize).toBe(36); // 19 chars
    expect(computeWorkoutCardLayout(5, "Fernanda Cristina Oliveira").titleFontSize).toBe(30); // 26 chars
  });

  it("reserves vertical safe-area padding for Stories across all density tiers", () => {
    [1, 5, 8, 15].forEach((count) => {
      const { spacing } = computeWorkoutCardLayout(count, "Aluno Teste");
      const [top, , bottom] = spacing.contentPadding.split(" ").map((v) => Number.parseInt(v, 10));
      expect(top).toBeGreaterThanOrEqual(64);
      expect(bottom).toBeGreaterThanOrEqual(52);
    });
  });
});
