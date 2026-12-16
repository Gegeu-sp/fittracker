import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Timer } from "lucide-react";
import { INITIAL_HR_SUMMARY, type HeartRateSessionSummary } from "@/lib/heartRateBluetooth";
import SessionTimerCard from "./session/SessionTimerCard";
import HeartRateBluetoothCard from "./session/HeartRateBluetoothCard";
import SessionParserSection from "./session/SessionParserSection";

const WorkoutSession = () => {
  const location = useLocation();
  const elapsedSecondsRef = useRef<number>(0);
  const hrSummaryRef = useRef<HeartRateSessionSummary>(INITIAL_HR_SUMMARY);
  const [resetSignal, setResetSignal] = useState(0);
  const [preselectedAlunoId, setPreselectedAlunoId] = useState<string>("");

  useEffect(() => {
    const state = location.state as { preselectedAlunoId?: string } | null;
    if (state?.preselectedAlunoId) {
      setPreselectedAlunoId(state.preselectedAlunoId);
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-subtle-gradient p-4 sm:p-6">
      <div className="max-w-6xl mx-auto space-y-6 animate-fade-in">
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <Timer className="h-5 w-5" />
            </span>
            Sessão de Treino ao Vivo
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Controle o tempo da aula, intervalos de descanso, frequência cardíaca e registre o
            treino diretamente para o aluno
          </p>
        </div>

        {/* Painéis ao vivo (isolados para não interferir na digitação do Parser) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          <SessionTimerCard
            elapsedSecondsRef={elapsedSecondsRef}
            resetSignal={resetSignal}
          />
          <HeartRateBluetoothCard
            hrSummaryRef={hrSummaryRef}
            resetSignal={resetSignal}
          />
        </div>

        {/* Parser Inteligente de Treinos + Quantificação + Salvamento por Aluno */}
        <SessionParserSection
          elapsedSecondsRef={elapsedSecondsRef}
          hrSummaryRef={hrSummaryRef}
          initialAlunoId={preselectedAlunoId}
          onWorkoutSaved={() => setResetSignal((prev) => prev + 1)}
        />
      </div>
    </div>
  );
};

export default WorkoutSession;
