import { BarChart3, Calendar, CheckCircle2, Dumbbell, Flame } from "lucide-react";
import { getExerciseTotalReps, type ParsedWorkout } from "@/lib/workoutParserModel";
import { formatIntegerPtBr, formatKg } from "@/lib/numberFormat";
import { computeWorkoutCardLayout } from "@/lib/workoutCardLayout";
import {
  DEFAULT_WORKOUT_CARD_PREFS,
  getWorkoutCardTheme,
  type WorkoutCardPreferences,
} from "@/lib/workoutCardTheme";

interface WorkoutCardPreviewProps {
  id: string;
  parsedWorkout: ParsedWorkout | null;
  studentName: string;
  date: string;
  workoutType?: string;
  preferences?: WorkoutCardPreferences;
  trainerSignatureLine?: string;
  previewMode?: "hidden" | "inline";
}

const WorkoutCardPreview = ({
  id,
  parsedWorkout,
  studentName,
  date,
  workoutType,
  preferences = DEFAULT_WORKOUT_CARD_PREFS,
  trainerSignatureLine,
  previewMode = "hidden",
}: WorkoutCardPreviewProps) => {
  if (!parsedWorkout) return null;

  const displayName = studentName.trim() || "ALUNO";
  const theme = getWorkoutCardTheme(preferences.themeId);
  const isDetailed = preferences.displayMode === "detailed";
  const cleanWorkoutType = workoutType?.trim() ?? "";
  const cleanBrandHandle = preferences.brandHandle.trim();
  const cleanQuote = preferences.motivationalQuote.trim();
  const cleanSignature = trainerSignatureLine?.trim() ?? "";

  const layout = computeWorkoutCardLayout(parsedWorkout.exercises.length, displayName);
  const { columns: cols, spacing, typography } = layout;

  const checkIconSize = Math.max(16, typography.exerciseNameFontSize - 1);
  const checkTextOffset = checkIconSize + 10;
  const borderRadiusCard =
    layout.tier === "compact" || layout.tier === "extended" ? "18px" : "24px";

  const wrapperStyle =
    previewMode === "inline"
      ? ({
          position: "relative",
          width: `${layout.cardWidth}px`,
          minHeight: `${layout.minHeight}px`,
          height: "auto",
          margin: 0,
          padding: 0,
          boxSizing: "border-box",
          background: theme.backgroundGradient,
          color: theme.textPrimary,
          fontFamily: "'Montserrat', 'Inter', system-ui, -apple-system, sans-serif",
          borderRadius: "20px",
          overflow: "hidden",
        } as const)
      : ({
          position: "fixed",
          top: 0,
          left: "-9999px",
          width: `${layout.cardWidth}px`,
          minHeight: `${layout.minHeight}px`,
          height: "auto",
          margin: 0,
          padding: 0,
          boxSizing: "border-box",
          pointerEvents: "none",
          background: theme.backgroundGradient,
          color: theme.textPrimary,
          fontFamily: "'Montserrat', 'Inter', system-ui, -apple-system, sans-serif",
        } as const);

  const summaryRows = [
    [
      { label: "Exercícios", value: formatIntegerPtBr(parsedWorkout.exercises.length) },
      { label: "Séries Totais", value: formatIntegerPtBr(parsedWorkout.totalSets) },
    ],
    [
      { label: "Repetições", value: formatIntegerPtBr(parsedWorkout.totalReps) },
      { label: "Volume Total", value: formatKg(parsedWorkout.totalVolume) },
    ],
  ];

  const colBoxBase = {
    textAlign: "center" as const,
    backgroundColor: theme.statBg,
    padding: "7px 4px",
    borderRadius: "10px",
    border: `1px solid ${theme.statBorder}`,
    fontVariantNumeric: "tabular-nums" as const,
    boxSizing: "border-box" as const,
    flexShrink: 0,
    marginLeft: `${cols.gap}px`,
  };

  return (
    <div id={id} style={wrapperStyle}>
      {/* Camada decorativa isolada para nunca recortar o conteúdo */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          overflow: "hidden",
          pointerEvents: "none",
          zIndex: 0,
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage: `radial-gradient(${theme.dotColor} 1px, transparent 1px)`,
            backgroundSize: "24px 24px",
            opacity: 0.7,
          }}
        />
        <div
          style={{
            position: "absolute",
            width: "460px",
            height: "460px",
            top: "-180px",
            right: "-160px",
            borderRadius: "50%",
            background: theme.glowPrimary,
          }}
        />
        <div
          style={{
            position: "absolute",
            width: "420px",
            height: "420px",
            bottom: "-160px",
            left: "-150px",
            borderRadius: "50%",
            background: theme.glowSecondary,
          }}
        />
      </div>

      {/* Conteúdo principal com Flexbox explícito compatível com html2canvas */}
      <div
        style={{
          position: "relative",
          zIndex: 1,
          minHeight: `${layout.minHeight}px`,
          padding: spacing.contentPadding,
          display: "flex",
          flexDirection: "column",
          boxSizing: "border-box",
        }}
      >
        {/* Cabeçalho */}
        <header
          style={{
            textAlign: "center",
            marginBottom: `${spacing.sectionGap + spacing.headerMarginBottom}px`,
            flexShrink: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "7px 15px",
              borderRadius: "999px",
              fontSize: "13px",
              fontWeight: 700,
              letterSpacing: "1.4px",
              lineHeight: 1.2,
              textTransform: "uppercase",
              color: theme.accentText,
              backgroundColor: theme.accentSoft,
              border: `1px solid ${theme.statBorder}`,
              marginBottom: "14px",
              boxSizing: "border-box",
            }}
          >
            <Dumbbell
              size={14}
              color={theme.accent}
              strokeWidth={2.5}
              style={{ display: "block", flexShrink: 0, marginRight: "7px" }}
            />
            <span style={{ lineHeight: 1.2 }}>Relatório de Treino</span>
          </div>

          <h1
            style={{
              margin: "0 0 12px 0",
              width: "100%",
              fontSize: `${layout.titleFontSize}px`,
              fontWeight: 900,
              color: theme.textPrimary,
              textTransform: "uppercase",
              letterSpacing: "0.8px",
              lineHeight: 1.18,
              textAlign: "center",
              overflowWrap: "break-word",
              wordBreak: "normal",
            }}
          >
            {displayName}
          </h1>

          {cleanWorkoutType && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "7px 18px",
                borderRadius: "999px",
                fontSize: `${Math.max(14, typography.dateFontSize - 3)}px`,
                fontWeight: 700,
                lineHeight: 1.25,
                color: theme.badgeText,
                backgroundColor: theme.badgeBg,
                border: `1px solid ${theme.badgeBorder}`,
                maxWidth: "100%",
                textAlign: "center",
                overflowWrap: "break-word",
                wordBreak: "normal",
                marginBottom: "12px",
                boxSizing: "border-box",
              }}
            >
              <span>{cleanWorkoutType}</span>
            </div>
          )}

          <div
            style={{
              fontSize: `${typography.dateFontSize - 2}px`,
              fontWeight: 600,
              lineHeight: 1.25,
              color: theme.textSecondary,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Calendar
              size={Math.max(16, typography.dateFontSize - 2)}
              color={theme.accent}
              strokeWidth={2.3}
              style={{ display: "block", flexShrink: 0, marginRight: "8px" }}
            />
            <span style={{ lineHeight: 1.25, whiteSpace: "nowrap" }}>{date}</span>
          </div>
        </header>

        {/* Seção Exercícios */}
        <section
          style={{
            backgroundColor: theme.surfaceBg,
            borderRadius: borderRadiusCard,
            padding: spacing.sectionPadding,
            marginBottom: `${spacing.sectionGap}px`,
            boxShadow: theme.isLight
              ? "0 8px 28px rgba(15, 23, 42, 0.08)"
              : "0 12px 32px rgba(0, 0, 0, 0.28)",
            border: `1px solid ${theme.surfaceBorder}`,
            boxSizing: "border-box",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "14px",
            }}
          >
            <h2
              style={{
                margin: 0,
                fontSize: `${typography.sectionTitleFontSize - 2}px`,
                fontWeight: 800,
                lineHeight: 1.2,
                display: "flex",
                alignItems: "center",
                color: theme.textPrimary,
                textTransform: "uppercase",
                letterSpacing: "0.8px",
              }}
            >
              <Dumbbell
                size={typography.sectionTitleFontSize - 2}
                color={theme.accent}
                strokeWidth={2.4}
                style={{ display: "block", flexShrink: 0, marginRight: "10px" }}
              />
              <span style={{ lineHeight: 1.2 }}>Exercícios</span>
            </h2>
            <span
              style={{
                fontSize: "13px",
                fontWeight: 700,
                lineHeight: 1.2,
                color: theme.textMuted,
                fontVariantNumeric: "tabular-nums",
                whiteSpace: "nowrap",
              }}
            >
              {parsedWorkout.exercises.length}{" "}
              {parsedWorkout.exercises.length === 1 ? "item" : "itens"}
            </span>
          </div>

          {/* Cabeçalho explícito das colunas alinhado ao mesmo Flex das linhas */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              paddingBottom: "8px",
              marginBottom: "4px",
              borderBottom: `1px solid ${theme.surfaceBorder}`,
              fontSize: "11px",
              fontWeight: 700,
              lineHeight: 1.2,
              textTransform: "uppercase",
              letterSpacing: "0.8px",
              color: theme.textMuted,
              boxSizing: "border-box",
            }}
          >
            <span
              style={{
                flex: "1 1 0",
                minWidth: 0,
                paddingLeft: `${checkTextOffset}px`,
                textAlign: "left",
                boxSizing: "border-box",
              }}
            >
              Exercício
            </span>
            <span
              style={{
                width: `${cols.setsWidth}px`,
                flexShrink: 0,
                marginLeft: `${cols.gap}px`,
                textAlign: "center",
                whiteSpace: "nowrap",
              }}
            >
              Séries
            </span>
            <span
              style={{
                width: `${cols.repsWidth}px`,
                flexShrink: 0,
                marginLeft: `${cols.gap}px`,
                textAlign: "center",
                whiteSpace: "nowrap",
              }}
            >
              Reps
            </span>
            <span
              style={{
                width: `${cols.volumeWidth}px`,
                flexShrink: 0,
                marginLeft: `${cols.gap}px`,
                textAlign: "center",
                whiteSpace: "nowrap",
              }}
            >
              Volume
            </span>
          </div>

          <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {parsedWorkout.exercises.map((exercise, index) => {
              const totalRepsExercise = getExerciseTotalReps(exercise);
              const totalVolumeExercise = formatKg(exercise.totalVolume, { suffix: false });
              const isLast = index === parsedWorkout.exercises.length - 1;

              return (
                <li
                  key={`${exercise.name}-${index}`}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    padding: `${spacing.itemPaddingY}px 0`,
                    borderBottom: isLast ? "none" : `1px solid ${theme.surfaceBorder}`,
                    boxSizing: "border-box",
                  }}
                >
                  <div style={{ flex: "1 1 0", minWidth: 0, textAlign: "left" }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                      }}
                    >
                      <CheckCircle2
                        size={checkIconSize}
                        color={theme.checkColor}
                        strokeWidth={2.5}
                        style={{
                          display: "block",
                          flexShrink: 0,
                          marginRight: "10px",
                          marginTop: "3px",
                        }}
                      />
                      <span
                        style={{
                          fontSize: `${typography.exerciseNameFontSize}px`,
                          fontWeight: 700,
                          lineHeight: 1.3,
                          color: theme.textPrimary,
                          textAlign: "left",
                          overflowWrap: "break-word",
                          wordBreak: "normal",
                        }}
                      >
                        {exercise.name}
                      </span>
                    </div>

                    {isDetailed && exercise.details.length > 0 && (
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          marginTop: "6px",
                          paddingLeft: `${checkTextOffset}px`,
                        }}
                      >
                        {exercise.details.map((detail, detailIdx) => (
                          <span
                            key={detailIdx}
                            style={{
                              fontSize: `${Math.max(11, typography.statLabelFontSize)}px`,
                              fontWeight: 600,
                              lineHeight: 1.3,
                              color: theme.textSecondary,
                              backgroundColor: theme.statBg,
                              border: `1px solid ${theme.surfaceBorder}`,
                              borderRadius: "6px",
                              padding: "2px 7px",
                              marginRight: "6px",
                              marginBottom: "4px",
                              whiteSpace: "nowrap",
                              fontVariantNumeric: "tabular-nums",
                            }}
                          >
                            {detail.sets}×{detail.reps} • {formatKg(detail.weight)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div style={{ ...colBoxBase, width: `${cols.setsWidth}px` }}>
                    <div
                      style={{
                        fontSize: `${typography.statValueFontSize}px`,
                        fontWeight: 800,
                        color: theme.accentText,
                        lineHeight: 1.2,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {formatIntegerPtBr(exercise.totalSets)}
                    </div>
                    <div
                      style={{
                        fontSize: `${typography.statLabelFontSize}px`,
                        color: theme.textMuted,
                        textTransform: "uppercase",
                        fontWeight: 600,
                        lineHeight: 1.2,
                        marginTop: "1px",
                        whiteSpace: "nowrap",
                      }}
                    >
                      sér
                    </div>
                  </div>

                  <div style={{ ...colBoxBase, width: `${cols.repsWidth}px` }}>
                    <div
                      style={{
                        fontSize: `${typography.statValueFontSize}px`,
                        fontWeight: 800,
                        color: theme.accentText,
                        lineHeight: 1.2,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {formatIntegerPtBr(totalRepsExercise)}
                    </div>
                    <div
                      style={{
                        fontSize: `${typography.statLabelFontSize}px`,
                        color: theme.textMuted,
                        textTransform: "uppercase",
                        fontWeight: 600,
                        lineHeight: 1.2,
                        marginTop: "1px",
                        whiteSpace: "nowrap",
                      }}
                    >
                      reps
                    </div>
                  </div>

                  <div style={{ ...colBoxBase, width: `${cols.volumeWidth}px` }}>
                    <div
                      style={{
                        fontSize: `${typography.statValueFontSize}px`,
                        fontWeight: 800,
                        color: theme.accentText,
                        lineHeight: 1.2,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {totalVolumeExercise}
                    </div>
                    <div
                      style={{
                        fontSize: `${typography.statLabelFontSize}px`,
                        color: theme.textMuted,
                        textTransform: "uppercase",
                        fontWeight: 600,
                        lineHeight: 1.2,
                        marginTop: "1px",
                        whiteSpace: "nowrap",
                      }}
                    >
                      kg
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Seção Resumo (2x2 em Flexbox explícito) */}
        <section
          style={{
            backgroundColor: theme.surfaceBg,
            borderRadius: borderRadiusCard,
            padding: spacing.sectionPadding,
            marginBottom: `${spacing.sectionGap}px`,
            boxShadow: theme.isLight
              ? "0 8px 28px rgba(15, 23, 42, 0.08)"
              : "0 12px 32px rgba(0, 0, 0, 0.28)",
            border: `1px solid ${theme.surfaceBorder}`,
            boxSizing: "border-box",
          }}
        >
          <h2
            style={{
              margin: "0 0 14px 0",
              fontSize: `${typography.sectionTitleFontSize - 2}px`,
              fontWeight: 800,
              lineHeight: 1.2,
              display: "flex",
              alignItems: "center",
              color: theme.textPrimary,
              textTransform: "uppercase",
              letterSpacing: "0.8px",
            }}
          >
            <BarChart3
              size={typography.sectionTitleFontSize - 2}
              color={theme.accent}
              strokeWidth={2.4}
              style={{ display: "block", flexShrink: 0, marginRight: "10px" }}
            />
            <span style={{ lineHeight: 1.2 }}>Resumo da Sessão</span>
          </h2>

          <div style={{ display: "flex", flexDirection: "column" }}>
            {summaryRows.map((row, rowIndex) => (
              <div
                key={rowIndex}
                style={{
                  display: "flex",
                  marginTop: rowIndex === 0 ? "0px" : "12px",
                }}
              >
                {row.map((stat, colIndex) => (
                  <div
                    key={stat.label}
                    style={{
                      flex: "1 1 0",
                      minWidth: 0,
                      marginLeft: colIndex === 0 ? "0px" : "12px",
                      backgroundColor: theme.statBg,
                      borderRadius: "14px",
                      padding: "14px 12px",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      textAlign: "center",
                      border: `1px solid ${theme.statBorder}`,
                      fontVariantNumeric: "tabular-nums",
                      boxSizing: "border-box",
                    }}
                  >
                    <span
                      style={{
                        fontSize: `${Math.max(11, typography.summaryLabelFontSize - 1)}px`,
                        color: theme.textMuted,
                        marginBottom: "6px",
                        lineHeight: 1.2,
                        textTransform: "uppercase",
                        fontWeight: 700,
                        letterSpacing: "0.6px",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {stat.label}
                    </span>
                    <span
                      style={{
                        fontSize: `${typography.summaryValueFontSize}px`,
                        fontWeight: 900,
                        color: theme.accentText,
                        lineHeight: 1.15,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {stat.value}
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </section>

        {/* Rodapé totalmente personalizável e sem marca fixa de terceiros */}
        {(cleanQuote || cleanBrandHandle || cleanSignature) && (
          <footer
            style={{
              marginTop: "auto",
              paddingTop: "6px",
              flexShrink: 0,
              width: "100%",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            {cleanQuote && (
              <div
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  textAlign: "center",
                  padding: "15px 20px",
                  fontSize: `${Math.max(16, typography.footerFontSize - 4)}px`,
                  fontWeight: 800,
                  lineHeight: 1.28,
                  color: theme.isLight ? "#f8fafc" : theme.accentText,
                  textTransform: "uppercase",
                  letterSpacing: "0.8px",
                  backgroundColor: theme.footerBg,
                  borderRadius: "18px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  border: `1px solid ${theme.footerBorder}`,
                  marginBottom: cleanSignature || cleanBrandHandle ? "10px" : "0px",
                }}
              >
                <Flame
                  size={Math.max(18, typography.footerFontSize - 4)}
                  color={theme.isLight ? "#34d399" : theme.accent}
                  strokeWidth={2.4}
                  style={{ display: "block", flexShrink: 0, marginRight: "10px" }}
                />
                <span
                  style={{
                    lineHeight: 1.28,
                    overflowWrap: "break-word",
                    wordBreak: "normal",
                    textAlign: "center",
                  }}
                >
                  {cleanQuote}
                </span>
              </div>
            )}

            {(cleanSignature || cleanBrandHandle) && (
              <div
                style={{
                  fontSize: "15px",
                  fontWeight: 700,
                  lineHeight: 1.3,
                  color: theme.textSecondary,
                  textAlign: "center",
                  letterSpacing: "0.4px",
                  overflowWrap: "break-word",
                  wordBreak: "normal",
                  maxWidth: "100%",
                }}
              >
                {cleanSignature || cleanBrandHandle}
              </div>
            )}
          </footer>
        )}
      </div>
    </div>
  );
};

export default WorkoutCardPreview;
