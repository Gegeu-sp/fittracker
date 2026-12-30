import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Hourglass,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Timer,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSessionTimerState } from "@/hooks/useSessionTimerContext";

interface SessionFloatingTimerBarProps {
  visible: boolean;
}

const SessionFloatingTimerBar = ({ visible }: SessionFloatingTimerBarProps) => {
  const { session, rest } = useSessionTimerState();
  const [minimized, setMinimized] = useState(false);

  if (!visible) return null;

  const progressPercentage =
    rest.configuredSeconds > 0
      ? Math.max(0, Math.min(100, (rest.remainingSeconds / rest.configuredSeconds) * 100))
      : 0;

  if (minimized) {
    return (
      <div className="fixed bottom-[4.75rem] md:bottom-3 right-3 z-40">
        <Button
          type="button"
          onClick={() => setMinimized(false)}
          aria-label="Expandir cronômetro flutuante"
          className="h-11 rounded-full px-4 shadow-xl border border-primary/40 bg-card/95 backdrop-blur-md text-foreground hover:bg-card flex items-center gap-2.5 tabular-nums"
        >
          <Hourglass
            className={`h-4 w-4 ${
              rest.status === "finished"
                ? "text-success animate-pulse"
                : rest.status === "running"
                  ? "text-primary animate-pulse"
                  : "text-primary"
            }`}
          />
          <span className="font-bold text-sm">{rest.formattedRemaining}</span>
          <span className="text-[11px] text-muted-foreground border-l border-border pl-2">
            {session.formattedElapsed}
          </span>
          <ChevronUp className="h-4 w-4 text-muted-foreground" />
        </Button>
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label="Barra flutuante de cronômetro e descanso"
      className="fixed bottom-[4.75rem] md:bottom-3 inset-x-3 z-40 sm:left-auto sm:right-6 sm:w-[420px] rounded-2xl border border-primary/35 bg-card/95 backdrop-blur-md shadow-2xl overflow-hidden"
    >
      {/* Barra de progresso do descanso */}
      <div className="h-1 w-full bg-secondary">
        <div
          className={`h-full transition-all duration-200 ${
            rest.status === "finished" ? "bg-success" : "bg-primary"
          }`}
          style={{ width: `${progressPercentage}%` }}
        />
      </div>

      <div className="px-3 py-2.5 space-y-2">
        {/* Linha superior: tempo da sessão + descanso + recolher */}
        <div className="flex items-center justify-between gap-2 tabular-nums">
          <button
            type="button"
            onClick={session.toggle}
            title={session.isRunning ? "Pausar sessão" : "Iniciar/retomar sessão"}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary/10 px-2 py-1 text-xs font-medium text-foreground hover:bg-primary/20 transition-colors"
          >
            <Timer className="h-3.5 w-3.5 text-primary" />
            <span>{session.formattedElapsed}</span>
            {session.isRunning ? (
              <Pause className="h-3 w-3 text-primary" />
            ) : (
              <Play className="h-3 w-3 text-primary" />
            )}
          </button>

          <div
            className={`text-2xl font-bold tracking-tight leading-none ${
              rest.status === "finished" ? "text-success animate-pulse" : "text-primary"
            }`}
          >
            {rest.formattedRemaining}
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setMinimized(true)}
            aria-label="Recolher cronômetro flutuante"
            className="h-7 w-7 text-muted-foreground"
          >
            <ChevronDown className="h-4 w-4" />
          </Button>
        </div>

        {/* Controles rápidos de descanso */}
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => rest.adjust(-15)}
            aria-label="Reduzir descanso em 15 segundos"
            className="h-8 px-2 text-xs tabular-nums border-primary/30"
          >
            <Minus className="h-3 w-3 mr-0.5" />
            15s
          </Button>

          {rest.status === "running" ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={rest.pause}
              className="h-8 flex-1 text-xs font-semibold"
            >
              <Pause className="h-3.5 w-3.5 mr-1" />
              Pausar
            </Button>
          ) : rest.status === "paused" ? (
            <Button
              type="button"
              size="sm"
              onClick={rest.resume}
              className="h-8 flex-1 text-xs btn-fitness"
            >
              <Play className="h-3.5 w-3.5 mr-1" />
              Retomar
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              onClick={() => rest.start(rest.configuredSeconds)}
              className="h-8 flex-1 text-xs btn-fitness"
            >
              <Play className="h-3.5 w-3.5 mr-1" />
              Descanso
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => rest.adjust(15)}
            aria-label="Aumentar descanso em 15 segundos"
            className="h-8 px-2 text-xs tabular-nums border-primary/30"
          >
            <Plus className="h-3 w-3 mr-0.5" />
            15s
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={rest.reset}
            aria-label="Reiniciar descanso"
            title="Reiniciar descanso"
            className="h-8 w-8 text-muted-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default SessionFloatingTimerBar;
