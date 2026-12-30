export type WorkoutCardDensityTier = "spacious" | "standard" | "compact" | "extended";

export interface WorkoutCardLayoutConfig {
  tier: WorkoutCardDensityTier;
  cardWidth: number;
  minHeight: number;
  allowVerticalGrowth: boolean;
  titleFontSize: number;
  columns: {
    setsWidth: number;
    repsWidth: number;
    volumeWidth: number;
    gap: number;
  };
  spacing: {
    contentPadding: string;
    sectionPadding: string;
    sectionGap: number;
    itemPaddingY: number;
    headerMarginBottom: number;
  };
  typography: {
    dateFontSize: number;
    sectionTitleFontSize: number;
    exerciseNameFontSize: number;
    statValueFontSize: number;
    statLabelFontSize: number;
    summaryValueFontSize: number;
    summaryLabelFontSize: number;
    footerFontSize: number;
  };
}

function resolveDensityTier(exerciseCount: number): WorkoutCardDensityTier {
  if (exerciseCount <= 3) return "spacious";
  if (exerciseCount <= 6) return "standard";
  if (exerciseCount <= 10) return "compact";
  return "extended";
}

function resolveTitleFontSize(studentName: string): number {
  const length = studentName.trim().length;
  if (length > 24) return 30;
  if (length > 18) return 36;
  if (length > 14) return 40;
  return 46;
}

export function computeWorkoutCardLayout(
  exerciseCount: number,
  studentName: string
): WorkoutCardLayoutConfig {
  const safeCount = Number.isFinite(exerciseCount) ? Math.max(0, Math.floor(exerciseCount)) : 0;
  const tier = resolveDensityTier(safeCount);
  const titleFontSize = resolveTitleFontSize(studentName);

  switch (tier) {
    case "spacious":
      return {
        tier,
        cardWidth: 720,
        minHeight: 1280,
        allowVerticalGrowth: true,
        titleFontSize,
        columns: {
          setsWidth: 74,
          repsWidth: 82,
          volumeWidth: 126,
          gap: 10,
        },
        spacing: {
          contentPadding: "72px 32px 56px",
          sectionPadding: "26px",
          sectionGap: 26,
          itemPaddingY: 16,
          headerMarginBottom: 24,
        },
        typography: {
          dateFontSize: 23,
          sectionTitleFontSize: 30,
          exerciseNameFontSize: 22,
          statValueFontSize: 24,
          statLabelFontSize: 13,
          summaryValueFontSize: 32,
          summaryLabelFontSize: 15,
          footerFontSize: 26,
        },
      };

    case "standard":
      return {
        tier,
        cardWidth: 720,
        minHeight: 1280,
        allowVerticalGrowth: true,
        titleFontSize,
        columns: {
          setsWidth: 68,
          repsWidth: 76,
          volumeWidth: 122,
          gap: 8,
        },
        spacing: {
          contentPadding: "72px 28px 56px",
          sectionPadding: "22px",
          sectionGap: 20,
          itemPaddingY: 12,
          headerMarginBottom: 18,
        },
        typography: {
          dateFontSize: 20,
          sectionTitleFontSize: 26,
          exerciseNameFontSize: 19,
          statValueFontSize: 21,
          statLabelFontSize: 12,
          summaryValueFontSize: 28,
          summaryLabelFontSize: 14,
          footerFontSize: 22,
        },
      };

    case "compact":
      return {
        tier,
        cardWidth: 720,
        minHeight: 1280,
        allowVerticalGrowth: true,
        titleFontSize,
        columns: {
          setsWidth: 62,
          repsWidth: 72,
          volumeWidth: 118,
          gap: 8,
        },
        spacing: {
          contentPadding: "64px 24px 52px",
          sectionPadding: "16px",
          sectionGap: 14,
          itemPaddingY: 8,
          headerMarginBottom: 12,
        },
        typography: {
          dateFontSize: 18,
          sectionTitleFontSize: 22,
          exerciseNameFontSize: 17,
          statValueFontSize: 18,
          statLabelFontSize: 11,
          summaryValueFontSize: 24,
          summaryLabelFontSize: 12,
          footerFontSize: 19,
        },
      };

    case "extended":
      return {
        tier,
        cardWidth: 720,
        minHeight: 1280,
        allowVerticalGrowth: true,
        titleFontSize,
        columns: {
          setsWidth: 62,
          repsWidth: 72,
          volumeWidth: 118,
          gap: 8,
        },
        spacing: {
          contentPadding: "64px 24px 52px",
          sectionPadding: "16px",
          sectionGap: 16,
          itemPaddingY: 8,
          headerMarginBottom: 14,
        },
        typography: {
          dateFontSize: 18,
          sectionTitleFontSize: 22,
          exerciseNameFontSize: 16,
          statValueFontSize: 17,
          statLabelFontSize: 11,
          summaryValueFontSize: 24,
          summaryLabelFontSize: 12,
          footerFontSize: 19,
        },
      };
  }
}
