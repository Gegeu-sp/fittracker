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

  const gridTemplateColumns = `minmax(0, 1fr) ${cols.setsWidth}px ${cols.repsWidth}px ${cols.volumeWidth}px`;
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

      {/* Conteúdo principal com fluxo vertical livre e alinhado */}
      <div
        style={{
          position: "relative",
          zIndex: 1,
          minHeight: `${layout.minHeight}px`,
          padding: spacing.contentPadding,
          display: "flex",
          flexDirection: "column",
          gap: `${spacing.sectionGap}px`,
          boxSizing: "border-box",
        }}
      >
        {/* Cabeçalho */}
        <header
          style={{
            textAlign: "center",
            marginBottom: `${spacing.headerMarginBottom}px`,
            flexShrink: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "12px",
          }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "6px 14px",
              borderRadius: "999px",
              fontSize: "13px",
              fontWeight: 700,
              letterSpacing: "1.4px",
              textTransform: "uppercase",
              color: theme.accentText,
              backgroundColor: theme.accentSoft,
              border: `1px solid ${theme.statBorder}`,
            }}
          >
            <Dumbbell size={14} color={theme.accent} strokeWidth={2.5} />
            <span>Relatório de Treino</span>
          </span>

          <h1
            style={{
              margin: 0,
              fontSize: `${layout.titleFontSize}px`,
              fontWeight: 900,
              color: theme.textPrimary,
              textTransform: "uppercase",
              letterSpacing: "0.8px",
              lineHeight: 1.18,
              wordBreak: "break-word",
            }}
          >
            {displayName}
          </h1>

          {cleanWorkoutType && (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                padding: "7px 16px",
                borderRadius: "999px",
                fontSize: `${Math.max(14, typography.dateFontSize - 3)}px`,
                fontWeight: 700,
                color: theme.badgeText,
                backgroundColor: theme.badgeBg,
                border: `1px solid ${theme.badgeBorder}`,
                maxWidth: "100%",
                wordBreak: "break-word",
              }}
            >
              {cleanWorkoutType}
            </span>
          )}

          <div
            style={{
              fontSize: `${typography.dateFontSize - 2}px`,
              fontWeight: 600,
              color: theme.textSecondary,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
            }}
          >
            <Calendar
              size={Math.max(16, typography.dateFontSize - 2)}
              color={theme.accent}
              strokeWidth={2.3}
            />
            <span>{date}</span>
          </div>
        </header>

        {/* Seção Exercícios */}
        <section
          style={{
            backgroundColor: theme.surfaceBg,
            borderRadius: borderRadiusCard,
            padding: spacing.sectionPadding,
            boxShadow: theme.isLight
              ? "0 8px 28px rgba(15, 23, 42, 0.08)"
              : "0 12px 32px rgba(0, 0, 0, 0.28)",
            border: `1px solid ${theme.surfaceBorder}`,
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
                display: "flex",
                alignItems: "center",
                gap: "10px",
                color: theme.textPrimary,
                textTransform: "uppercase",
                letterSpacing: "0.8px",
              }}
            >
              <Dumbbell
                size={typography.sectionTitleFontSize - 2}
                color={theme.accent}
                strokeWidth={2.4}
              />
              <span>Exercícios</span>
            </h2>
            <span
              style={{
                fontSize: "13px",
                fontWeight: 700,
                color: theme.textMuted,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {parsedWorkout.exercises.length}{" "}
              {parsedWorkout.exercises.length === 1 ? "item" : "itens"}
            </span>
          </div>

          {/* Cabeçalho explícito das colunas */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns,
              columnGap: `${cols.gap}px`,
              alignItems: "center",
              paddingBottom: "8px",
              marginBottom: "4px",
              borderBottom: `1px solid ${theme.surfaceBorder}`,
              fontSize: "11px",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.8px",
              color: theme.textMuted,
            }}
          >
            <span>Exercício</span>
            <span style={{ textAlign: "center" }}>Séries</span>
            <span style={{ textAlign: "center" }}>Reps</span>
            <span style={{ textAlign: "center" }}>Volume</span>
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
                    display: "grid",
                    gridTemplateColumns,
                    columnGap: `${cols.gap}px`,
                    alignItems: "center",
                    padding: `${spacing.itemPaddingY}px 0`,
                    borderBottom: isLast ? "none" : `1px solid ${theme.surfaceBorder}`,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                      }}
                    >
                      <CheckCircle2
                        size={Math.max(16, typography.exerciseNameFontSize - 1)}
                        color={theme.checkColor}
                        strokeWidth={2.5}
                        style={{ flexShrink: 0 }}
                      />
                      <span
                        style={{
                          fontSize: `${typography.exerciseNameFontSize}px`,
                          fontWeight: 700,
                          lineHeight: 1.28,
                          color: theme.textPrimary,
                          overflowWrap: "anywhere",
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
                          gap: "6px",
                          marginTop: "6px",
                          paddingLeft: `${Math.max(16, typography.exerciseNameFontSize - 1) + 10}px`,
                        }}
                      >
                        {exercise.details.map((detail, detailIdx) => (
                          <span
                            key={detailIdx}
                            style={{
                              fontSize: `${Math.max(11, typography.statLabelFontSize)}px`,
                              fontWeight: 600,
                              color: theme.textSecondary,
                              backgroundColor: theme.statBg,
                              border: `1px solid ${theme.surfaceBorder}`,
                              borderRadius: "6px",
                              padding: "2px 7px",
                              fontVariantNumeric: "tabular-nums",
                            }}
                          >
                            {detail.sets}×{detail.reps} • {formatKg(detail.weight)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div
                    style={{
                      textAlign: "center",
                      backgroundColor: theme.statBg,
                      padding: "6px 4px",
                      borderRadius: "10px",
                      border: `1px solid ${theme.statBorder}`,
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    <div
                      style={{
                        fontSize: `${typography.statValueFontSize}px`,
                        fontWeight: 800,
                        color: theme.accentText,
                        lineHeight: 1.15,
                      }}
                    >
                      {exercise.totalSets}
                    </div>
                    <div
                      style={{
                        fontSize: `${typography.statLabelFontSize}px`,
                        color: theme.textMuted,
                        textTransform: "uppercase",
                        fontWeight: 600,
                      }}
                    >
                      sér
                    </div>
                  </div>

                  <div
                    style={{
                      textAlign: "center",
                      backgroundColor: theme.statBg,
                      padding: "6px 4px",
                      borderRadius: "10px",
                      border: `1px solid ${theme.statBorder}`,
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    <div
                      style={{
                        fontSize: `${typography.statValueFontSize}px`,
                        fontWeight: 800,
                        color: theme.accentText,
                        lineHeight: 1.15,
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
                      }}
                    >
                      reps
                    </div>
                  </div>

                  <div
                    style={{
                      textAlign: "center",
                      backgroundColor: theme.statBg,
                      padding: "6px 4px",
                      borderRadius: "10px",
                      border: `1px solid ${theme.statBorder}`,
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    <div
                      style={{
                        fontSize: `${typography.statValueFontSize}px`,
                        fontWeight: 800,
                        color: theme.accentText,
                        lineHeight: 1.15,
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

        {/* Seção Resumo */}
        <section
          style={{
            backgroundColor: theme.surfaceBg,
            borderRadius: borderRadiusCard,
            padding: spacing.sectionPadding,
            boxShadow: theme.isLight
              ? "0 8px 28px rgba(15, 23, 42, 0.08)"
              : "0 12px 32px rgba(0, 0, 0, 0.28)",
            border: `1px solid ${theme.surfaceBorder}`,
          }}
        >
          <h2
            style={{
              margin: "0 0 14px 0",
              fontSize: `${typography.sectionTitleFontSize - 2}px`,
              fontWeight: 800,
              display: "flex",
              alignItems: "center",
              gap: "10px",
              color: theme.textPrimary,
              textTransform: "uppercase",
              letterSpacing: "0.8px",
            }}
          >
            <BarChart3
              size={typography.sectionTitleFontSize - 2}
              color={theme.accent}
              strokeWidth={2.4}
            />
            <span>Resumo da Sessão</span>
          </h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
              gap: "12px",
            }}
          >
            {[
              { label: "Exercícios", value: formatIntegerPtBr(parsedWorkout.exercises.length) },
              { label: "Séries Totais", value: formatIntegerPtBr(parsedWorkout.totalSets) },
              {
                label: "Repetições",
                value: formatIntegerPtBr(parsedWorkout.totalReps),
              },
              {
                label: "Volume Total",
                value: formatKg(parsedWorkout.totalVolume),
              },
            ].map((stat) => (
              <div
                key={stat.label}
                style={{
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
                }}
              >
                <span
                  style={{
                    fontSize: `${Math.max(11, typography.summaryLabelFontSize - 1)}px`,
                    color: theme.textMuted,
                    marginBottom: "6px",
                    textTransform: "uppercase",
                    fontWeight: 700,
                    letterSpacing: "0.6px",
                  }}
                >
                  {stat.label}
                </span>
                <span
                  style={{
                    fontSize: `${typography.summaryValueFontSize}px`,
                    fontWeight: 900,
                    color: theme.accentText,
                    lineHeight: 1.1,
                  }}
                >
                  {stat.value}
                </span>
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
              gap: "10px",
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
                  color: theme.isLight ? "#f8fafc" : theme.accentText,
                  textTransform: "uppercase",
                  letterSpacing: "0.9px",
                  backgroundColor: theme.footerBg,
                  borderRadius: "18px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "10px",
                  border: `1px solid ${theme.footerBorder}`,
                }}
              >
                <Flame
                  size={Math.max(18, typography.footerFontSize - 4)}
                  color={theme.isLight ? "#34d399" : theme.accent}
                  strokeWidth={2.4}
                  style={{ flexShrink: 0 }}
                />
                <span style={{ overflowWrap: "anywhere" }}>{cleanQuote}</span>
              </div>
            )}

            {(cleanSignature || cleanBrandHandle) && (
              <div
                style={{
                  fontSize: "15px",
                  fontWeight: 700,
                  color: theme.textSecondary,
                  textAlign: "center",
                  letterSpacing: "0.4px",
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
