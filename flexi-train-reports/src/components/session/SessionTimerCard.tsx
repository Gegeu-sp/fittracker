import { useEffect, useState, type MutableRefObject } from "react";
import {
  Bell,
  BellOff,
  Hourglass,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sun,
  Timer,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/hooks/use-toast";
import { useScreenWakeLock } from "@/hooks/useScreenWakeLock";
import { useSessionTimers, type SessionTimerSnapshot } from "@/hooks/useSessionTimers";
import { parseRestDurationInput, REST_PRESETS_SECONDS } from "@/lib/sessionTimers";

interface SessionTimerCardProps {
  elapsedSecondsRef: MutableRefObject<number>;
  timerSnapshotRef: MutableRefObject<SessionTimerSnapshot>;
  initialSnapshot?: Partial<SessionTimerSnapshot> | null;
  onSnapshotChange?: (snapshot: SessionTimerSnapshot) => void;
  autoRestSignal?: number;
  resetSignal?: number;
}

const SessionTimerCard = ({
  elapsedSecondsRef,
  timerSnapshotRef,
  initialSnapshot,
  onSnapshotChange,
  autoRestSignal = 0,
  resetSignal = 0,
}: SessionTimerCardProps) => {
  const { session, rest, getTimerSnapshot } = useSessionTimers(60, initialSnapshot);
  const [restInputValue, setRestInputValue] = useState(() =>
    String(initialSnapshot?.configuredRestSeconds ?? 60),
  );
  const [wakeLockEnabled, setWakeLockEnabled] = useState(false);
  const wakeLock = useScreenWakeLock(wakeLockEnabled);

  useEffect(() => {
    elapsedSecondsRef.current = session.elapsedSeconds;
  }, [session.elapsedSeconds, elapsedSecondsRef]);

  useEffect(() => {
    const snapshot = getTimerSnapshot();
    timerSnapshotRef.current = snapshot;
    onSnapshotChange?.(snapshot);
  }, [
    session.isRunning,
    session.elapsedSeconds,
    rest.configuredSeconds,
    rest.remainingSeconds,
    rest.status,
    getTimerSnapshot,
    timerSnapshotRef,
    onSnapshotChange,
  ]);

  useEffect(() => {
    if (resetSignal > 0) {
      session.reset();
      rest.reset();
      elapsedSecondsRef.current = 0;
      setRestInputValue(String(rest.configuredSeconds));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetSignal]);

  useEffect(() => {
    if (autoRestSignal > 0) {
      rest.start(rest.configuredSeconds);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRestSignal]);

  const progressPercentage =
    rest.configuredSeconds > 0
      ? Math.max(0, Math.min(100, (rest.remainingSeconds / rest.configuredSeconds) * 100))
      : 0;

  const handleApplyRestDuration = (shouldStart = false, silentWhenUnchanged = false) => {
    const trimmed = restInputValue.trim();
    if (silentWhenUnchanged && trimmed === String(rest.configuredSeconds)) {
      return;
    }

    const parsed = parseRestDurationInput(restInputValue, -1);
    if (parsed === -1) {
      setRestInputValue(String(rest.configuredSeconds));
      toast({
        title: "Tempo de descanso inválido",
        description: "Informe segundos (ex.: 90) ou MM:SS (ex.: 1:30). Mantido valor anterior.",
        variant: "destructive",
      });
      return;
    }

    const applied = rest.applyRestInput(restInputValue);
    setRestInputValue(String(applied));
    if (shouldStart) {
      rest.start(applied);
    }
  };

  const handlePresetClick = (seconds: number) => {
    rest.selectPreset(seconds);
    setRestInputValue(String(seconds));
  };

  return (
    <Card className="card-fitness">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 text-lg">
          <span className="flex items-center gap-2">
            <Timer className="h-5 w-5 text-primary" />
            Controle de Tempo
          </span>
          <Badge variant={session.isRunning ? "default" : "outline"} className="tabular-nums">
            {session.isRunning ? "Sessão em andamento" : "Cronômetro parado"}
          </Badge>
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Cronômetro geral da sessão */}
        <div className="rounded-lg border border-primary/20 bg-primary/5 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Cronômetro da Sessão
            </span>

            {wakeLock.isSupported && (
              <div className="flex items-center gap-1.5">
                <Sun
                  className={`h-3.5 w-3.5 ${
                    wakeLock.isActive ? "text-amber-500" : "text-muted-foreground"
                  }`}
                />
                <Label htmlFor="wake-lock-toggle" className="text-xs text-muted-foreground">
                  Manter tela acesa
                </Label>
                <Switch
                  id="wake-lock-toggle"
                  checked={wakeLockEnabled}
                  onCheckedChange={setWakeLockEnabled}
                />
              </div>
            )}
          </div>

          <div className="text-4xl font-bold tracking-tight text-foreground tabular-nums text-center py-1">
            {session.formattedElapsed}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              onClick={session.toggle}
              className="btn-fitness flex-1 min-w-[140px]"
            >
              {session.isRunning ? (
                <>
                  <Pause className="h-4 w-4 mr-2" />
                  Pausar Sessão
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 mr-2" />
                  {session.elapsedSeconds > 0 ? "Retomar Sessão" : "Iniciar Sessão"}
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={session.reset}
              disabled={session.elapsedSeconds === 0 && !session.isRunning}
              className="border-primary/30 hover:bg-primary/10"
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              Zerar
            </Button>
          </div>
        </div>

        {/* Temporizador de descanso editável */}
        <div className="rounded-lg border border-border bg-secondary/10 p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Hourglass className="h-3.5 w-3.5 text-primary" />
              Descanso Entre Séries
            </span>

            <div className="flex items-center gap-2">
              {rest.soundEnabled ? (
                <Bell className="h-3.5 w-3.5 text-primary" />
              ) : (
                <BellOff className="h-3.5 w-3.5 text-muted-foreground" />
              )}
              <Label htmlFor="rest-sound-toggle" className="text-xs text-muted-foreground">
                Som
              </Label>
              <Switch
                id="rest-sound-toggle"
                checked={rest.soundEnabled}
                onCheckedChange={rest.setSoundEnabled}
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => rest.adjust(-15)}
                aria-label="Reduzir descanso em 15 segundos"
                className="h-8 px-2.5 text-xs tabular-nums border-primary/30 hover:bg-primary/10"
              >
                <Minus className="h-3.5 w-3.5 mr-1" />
                15s
              </Button>

              <div
                className={`text-4xl font-bold tracking-tight tabular-nums text-center min-w-[116px] ${
                  rest.status === "finished" ? "text-success animate-pulse" : "text-primary"
                }`}
              >
                {rest.formattedRemaining}
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => rest.adjust(15)}
                aria-label="Aumentar descanso em 15 segundos"
                className="h-8 px-2.5 text-xs tabular-nums border-primary/30 hover:bg-primary/10"
              >
                <Plus className="h-3.5 w-3.5 mr-1" />
                15s
              </Button>
            </div>

            <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
              <div
                className={`h-full transition-all duration-200 ${
                  rest.status === "finished" ? "bg-success" : "bg-primary"
                }`}
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
          </div>

          {/* Edição manual de tempo de descanso */}
          <div className="space-y-2">
            <Label htmlFor="rest-duration-input" className="text-xs text-muted-foreground">
              Editar descanso (segundos ou MM:SS)
            </Label>
            <div className="flex gap-2">
              <Input
                id="rest-duration-input"
                value={restInputValue}
                onChange={(e) => setRestInputValue(e.target.value)}
                onBlur={() => handleApplyRestDuration(false, true)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleApplyRestDuration(false);
                  }
                }}
                placeholder="Ex: 60 ou 1:30"
                className="tabular-nums"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => handleApplyRestDuration(false)}
                className="border-primary/30 hover:bg-primary/10 shrink-0"
              >
                Aplicar
              </Button>
            </div>
          </div>

          {/* Atalhos rápidos */}
          <div className="flex flex-wrap gap-1.5">
            {REST_PRESETS_SECONDS.map((preset) => (
              <Button
                key={preset}
                type="button"
                size="sm"
                variant={rest.configuredSeconds === preset ? "default" : "outline"}
                onClick={() => handlePresetClick(preset)}
                className="h-7 px-2.5 text-xs tabular-nums"
              >
                {preset}s
              </Button>
            ))}
          </div>

          {/* Controles do descanso */}
          <div className="flex flex-wrap gap-2">
            {rest.status === "running" ? (
              <Button
                type="button"
                variant="secondary"
                onClick={rest.pause}
                className="flex-1 min-w-[140px]"
              >
                <Pause className="h-4 w-4 mr-2" />
                Pausar Descanso
              </Button>
            ) : rest.status === "paused" ? (
              <Button
                type="button"
                onClick={rest.resume}
                className="btn-fitness flex-1 min-w-[140px]"
              >
                <Play className="h-4 w-4 mr-2" />
                Retomar Descanso
              </Button>
            ) : (
              <Button
                type="button"
                onClick={() => handleApplyRestDuration(true)}
                className="btn-fitness flex-1 min-w-[140px]"
              >
                <Play className="h-4 w-4 mr-2" />
                Iniciar Descanso
              </Button>
            )}

            <Button
              type="button"
              variant="outline"
              onClick={rest.reset}
              className="border-primary/30 hover:bg-primary/10"
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              Reiniciar
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default SessionTimerCard;
