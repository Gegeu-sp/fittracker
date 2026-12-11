import { BarChart3, Calendar, CheckCircle2, Dumbbell, Flame } from "lucide-react";
import { getExerciseTotalReps, type ParsedWorkout } from "@/lib/workoutParserModel";
import { computeWorkoutCardLayout } from "@/lib/workoutCardLayout";

interface WorkoutCardPreviewProps {
  id: string;
  parsedWorkout: ParsedWorkout | null;
  studentName: string;
  date: string;
}

const WorkoutCardPreview = ({
  id,
  parsedWorkout,
  studentName,
  date,
}: WorkoutCardPreviewProps) => {
  if (!parsedWorkout) return null;

  const displayName = studentName.trim() || "ALUNO";
  const layout = computeWorkoutCardLayout(parsedWorkout.exercises.length, displayName);
  const { columns: cols, spacing, typography } = layout;

  const gridTemplateColumns = `minmax(0, 1fr) ${cols.setsWidth}px ${cols.repsWidth}px ${cols.volumeWidth}px`;

  return (
    <div
      id={id}
      style={{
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
        background: "linear-gradient(135deg, #0a2d5c 0%, #1565c0 100%)",
        color: "#ffffff",
        fontFamily: "'Montserrat', 'Inter', system-ui, -apple-system, sans-serif",
      }}
    >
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
            backgroundImage:
              "radial-gradient(rgba(255, 255, 255, 0.06) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
            opacity: 0.35,
          }}
        />
        <div
          style={{
            position: "absolute",
            width: "400px",
            height: "400px",
            top: "-150px",
            right: "-150px",
            borderRadius: "50%",
            background:
              "radial-gradient(circle, rgba(144, 202, 249, 0.18) 0%, rgba(144, 202, 249, 0) 70%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            width: "400px",
            height: "400px",
            bottom: "-150px",
            left: "-150px",
            borderRadius: "50%",
            background:
              "radial-gradient(circle, rgba(144, 202, 249, 0.16) 0%, rgba(144, 202, 249, 0) 70%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            width: "300px",
            height: "300px",
            top: "40%",
            left: "-100px",
            borderRadius: "50%",
            background:
              "radial-gradient(circle, rgba(144, 202, 249, 0.14) 0%, rgba(144, 202, 249, 0) 70%)",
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
          }}
        >
          <h1
            style={{
              margin: 0,
              fontSize: `${layout.titleFontSize}px`,
              fontWeight: 900,
              color: "#ffffff",
              textTransform: "uppercase",
              letterSpacing: "1px",
              lineHeight: 1.25,
              textShadow: "0px 2px 4px rgba(0, 0, 0, 0.3)",
              wordBreak: "break-word",
            }}
          >
            Relatório de Treino
            <br />
            {displayName}
          </h1>
          <div
            style={{
              marginTop: "10px",
              fontSize: `${typography.dateFontSize}px`,
              fontWeight: 600,
              color: "#90caf9",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
            }}
          >
            <Calendar size={typography.dateFontSize} color="#90caf9" strokeWidth={2.4} />
            <span>Data do Treino: {date}</span>
          </div>
        </header>

        {/* Seção Exercícios */}
        <section
          style={{
            backgroundColor: "rgba(255, 255, 255, 0.14)",
            borderRadius: layout.tier === "compact" || layout.tier === "extended" ? "16px" : "24px",
            padding: spacing.sectionPadding,
            boxShadow: "0 8px 25px rgba(0, 0, 0, 0.2)",
            border: "1px solid rgba(255, 255, 255, 0.14)",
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
                fontSize: `${typography.sectionTitleFontSize}px`,
                fontWeight: 800,
                display: "flex",
                alignItems: "center",
                gap: "10px",
                color: "#ffffff",
                textTransform: "uppercase",
                letterSpacing: "1px",
                textShadow: "0px 2px 4px rgba(0, 0, 0, 0.3)",
              }}
            >
              <Dumbbell size={typography.sectionTitleFontSize} color="#ffeb3b" strokeWidth={2.4} />
              <span>Exercícios</span>
            </h2>
            <span
              style={{
                fontSize: "13px",
                fontWeight: 700,
                color: "#bbdefb",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {parsedWorkout.exercises.length}{" "}
              {parsedWorkout.exercises.length === 1 ? "item" : "itens"}
            </span>
          </div>

          <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {parsedWorkout.exercises.map((exercise, index) => {
              const totalRepsExercise = getExerciseTotalReps(exercise);
              const totalVolumeExercise = Math.round(exercise.totalVolume).toLocaleString("pt-BR");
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
                    borderBottom: isLast ? "none" : "1px solid rgba(255, 255, 255, 0.16)",
                  }}
                >
                  <div
                    style={{
                      minWidth: 0,
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                    }}
                  >
                    <CheckCircle2
                      size={Math.max(16, typography.exerciseNameFontSize)}
                      color="#4caf50"
                      strokeWidth={2.5}
                      style={{ flexShrink: 0 }}
                    />
                    <span
                      style={{
                        fontSize: `${typography.exerciseNameFontSize}px`,
                        fontWeight: 700,
                        lineHeight: 1.3,
                        color: "#ffffff",
                        overflowWrap: "anywhere",
                      }}
                    >
                      {exercise.name}
                    </span>
                  </div>

                  <div
                    style={{
                      textAlign: "center",
                      backgroundColor: "rgba(255, 255, 255, 0.15)",
                      padding: "6px 4px",
                      borderRadius: "10px",
                      border: "1px solid rgba(255, 255, 255, 0.12)",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    <div
                      style={{
                        fontSize: `${typography.statValueFontSize}px`,
                        fontWeight: 800,
                        color: "#ffeb3b",
                        lineHeight: 1.15,
                      }}
                    >
                      {exercise.totalSets}
                    </div>
                    <div
                      style={{
                        fontSize: `${typography.statLabelFontSize}px`,
                        opacity: 0.9,
                        textTransform: "uppercase",
                        fontWeight: 600,
                      }}
                    >
                      séries
                    </div>
                  </div>

                  <div
                    style={{
                      textAlign: "center",
                      backgroundColor: "rgba(255, 255, 255, 0.15)",
                      padding: "6px 4px",
                      borderRadius: "10px",
                      border: "1px solid rgba(255, 255, 255, 0.12)",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    <div
                      style={{
                        fontSize: `${typography.statValueFontSize}px`,
                        fontWeight: 800,
                        color: "#ffeb3b",
                        lineHeight: 1.15,
                      }}
                    >
                      {totalRepsExercise}
                    </div>
                    <div
                      style={{
                        fontSize: `${typography.statLabelFontSize}px`,
                        opacity: 0.9,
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
                      backgroundColor: "rgba(255, 255, 255, 0.15)",
                      padding: "6px 4px",
                      borderRadius: "10px",
                      border: "1px solid rgba(255, 255, 255, 0.12)",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    <div
                      style={{
                        fontSize: `${typography.statValueFontSize}px`,
                        fontWeight: 800,
                        color: "#ffeb3b",
                        lineHeight: 1.15,
                      }}
                    >
                      {totalVolumeExercise}
                    </div>
                    <div
                      style={{
                        fontSize: `${typography.statLabelFontSize}px`,
                        opacity: 0.9,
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
            backgroundColor: "rgba(255, 255, 255, 0.14)",
            borderRadius: layout.tier === "compact" || layout.tier === "extended" ? "16px" : "24px",
            padding: spacing.sectionPadding,
            boxShadow: "0 8px 25px rgba(0, 0, 0, 0.2)",
            border: "1px solid rgba(255, 255, 255, 0.14)",
          }}
        >
          <h2
            style={{
              margin: "0 0 14px 0",
              fontSize: `${typography.sectionTitleFontSize}px`,
              fontWeight: 800,
              display: "flex",
              alignItems: "center",
              gap: "10px",
              color: "#ffffff",
              textTransform: "uppercase",
              letterSpacing: "1px",
              textShadow: "0px 2px 4px rgba(0, 0, 0, 0.3)",
            }}
          >
            <BarChart3 size={typography.sectionTitleFontSize} color="#ffeb3b" strokeWidth={2.4} />
            <span>Resumo</span>
          </h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
              gap: "12px",
            }}
          >
            {[
              { label: "Total de Exercícios", value: String(parsedWorkout.exercises.length) },
              { label: "Total de Séries", value: String(parsedWorkout.totalSets) },
              {
                label: "Total de Repetições",
                value: parsedWorkout.totalReps.toLocaleString("pt-BR"),
              },
              {
                label: "Volume Total",
                value: `${Math.round(parsedWorkout.totalVolume).toLocaleString("pt-BR")} kg`,
              },
            ].map((stat) => (
              <div
                key={stat.label}
                style={{
                  backgroundColor: "rgba(255, 255, 255, 0.15)",
                  borderRadius: "14px",
                  padding: "12px",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  textAlign: "center",
                  border: "1px solid rgba(255, 255, 255, 0.12)",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                <span
                  style={{
                    fontSize: `${typography.summaryLabelFontSize}px`,
                    opacity: 0.9,
                    marginBottom: "6px",
                    textTransform: "uppercase",
                    fontWeight: 600,
                  }}
                >
                  {stat.label}
                </span>
                <span
                  style={{
                    fontSize: `${typography.summaryValueFontSize}px`,
                    fontWeight: 800,
                    color: "#ffeb3b",
                    textShadow: "0px 1px 2px rgba(0, 0, 0, 0.3)",
                  }}
                >
                  {stat.value}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Rodapé */}
        <footer
          style={{
            marginTop: "auto",
            paddingTop: "6px",
            flexShrink: 0,
            width: "100%",
          }}
        >
          <div
            style={{
              textAlign: "center",
              padding: "16px 20px",
              fontSize: `${typography.footerFontSize}px`,
              fontWeight: 800,
              color: "#ffeb3b",
              textTransform: "uppercase",
              letterSpacing: "1px",
              background: "rgba(0, 0, 0, 0.3)",
              borderRadius: "20px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "12px",
              border: "1px solid rgba(255, 255, 255, 0.12)",
            }}
          >
            <Flame size={typography.footerFontSize} color="#ffeb3b" strokeWidth={2.4} />
            <span>Sem desculpas, só resultados!</span>
          </div>
          <div
            style={{
              fontSize: "16px",
              fontWeight: 600,
              color: "#90caf9",
              marginTop: "10px",
              textAlign: "center",
            }}
          >
            @argeurodrigueslpo
          </div>
        </footer>
      </div>
    </div>
  );
};

export default WorkoutCardPreview;
