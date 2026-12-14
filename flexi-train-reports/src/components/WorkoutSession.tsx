import { useRef } from "react";
import { Timer } from "lucide-react";
import { INITIAL_HR_SUMMARY, type HeartRateSessionSummary } from "@/lib/heartRateBluetooth";
import SessionTimerCard from "./session/SessionTimerCard";
import HeartRateBluetoothCard from "./session/HeartRateBluetoothCard";
import SessionParserSection from "./session/SessionParserSection";

const WorkoutSession = () => {
  const elapsedSecondsRef = useRef<number>(0);
  const hrSummaryRef = useRef<HeartRateSessionSummary>(INITIAL_HR_SUMMARY);

  return (
    <div className="min-h-screen bg-subtle-gradient p-6">
      <div className="max-w-6xl mx-auto space-y-6 animate-fade-in">
        <div className="text-center space-y-3">
          <h1 className="text-3xl md:text-4xl font-bold text-gradient flex items-center justify-center gap-3">
            <Timer className="h-8 w-8 text-primary" />
            Sessão de Treino ao Vivo
          </h1>
          <p className="text-base md:text-lg text-muted-foreground">
            Controle o tempo da aula, intervalos de descanso, frequência cardíaca e registre o
            treino diretamente para o aluno
          </p>
        </div>

        {/* Painéis ao vivo (isolados para não interferir na digitação do Parser) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          <SessionTimerCard elapsedSecondsRef={elapsedSecondsRef} />
          <HeartRateBluetoothCard hrSummaryRef={hrSummaryRef} />
        </div>

        {/* Parser Inteligente de Treinos + Quantificação + Salvamento por Aluno */}
        <SessionParserSection
          elapsedSecondsRef={elapsedSecondsRef}
          hrSummaryRef={hrSummaryRef}
        />
      </div>
    </div>
  );
};

export default WorkoutSession;
