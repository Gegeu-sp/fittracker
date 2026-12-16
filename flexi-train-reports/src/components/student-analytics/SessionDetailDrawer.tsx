import { Copy, Clock, Dumbbell, HeartPulse } from "lucide-react";
import type { NormalizedSession } from "@/lib/studentAnalytics";
import { formatDateDisplay } from "@/lib/utils";
import type { WorkoutWithDetails } from "@/services/apiWorkouts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

interface SessionDetailDrawerProps {
  session: NormalizedSession | null;
  originalWorkout: WorkoutWithDetails | null;
  open: boolean;
  onClose: () => void;
  onRepeatWorkout: (workout: WorkoutWithDetails) => void;
}

export default function SessionDetailDrawer({
  session,
  originalWorkout,
  open,
  onClose,
  onRepeatWorkout,
}: SessionDetailDrawerProps) {
  if (!session) return null;

  return (
    <Sheet open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <SheetContent className="w-full sm:max-w-lg flex flex-col">
        <SheetHeader className="border-b border-border pb-4">
          <div className="flex items-center gap-2 flex-wrap">
            <SheetTitle>{session.tipoTreino || "Treino Registrado"}</SheetTitle>
            <Badge variant="outline">{formatDateDisplay(session.date)}</Badge>
          </div>
          <SheetDescription>
            {session.exercisesCount} exercício(s) • {session.setsCount} série(s)
            • {session.repsCount} repetições
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto py-4 space-y-4">
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-lg border border-border/60 bg-secondary/20 p-2.5 text-center">
              <div className="text-sm font-bold text-primary">
                {Math.round(session.tonnageKg).toLocaleString("pt-BR")} kg
              </div>
              <div className="text-[10px] uppercase text-muted-foreground">
                Volume
              </div>
            </div>
            <div className="rounded-lg border border-border/60 bg-secondary/20 p-2.5 text-center">
              <div className="text-sm font-bold">
                {session.acwrAtDate !== null
                  ? session.acwrAtDate.toFixed(2)
                  : "—"}
              </div>
              <div className="text-[10px] uppercase text-muted-foreground">
                ACWR do dia
              </div>
            </div>
            <div className="rounded-lg border border-border/60 bg-secondary/20 p-2.5 text-center">
              <div className="text-sm font-bold">
                {session.telemetry.avgHrBpm !== null
                  ? `${session.telemetry.avgHrBpm} bpm`
                  : session.telemetry.durationMinutes !== null
                    ? `${session.telemetry.durationMinutes} min`
                    : "—"}
              </div>
              <div className="text-[10px] uppercase text-muted-foreground">
                {session.telemetry.avgHrBpm !== null ? "FC média" : "Duração"}
              </div>
            </div>
          </div>

          {(session.telemetry.hasDuration || session.telemetry.hasHeartRate) && (
            <div className="flex flex-wrap gap-3 rounded-lg border border-border/60 bg-background/40 p-3 text-xs text-muted-foreground">
              {session.telemetry.durationMinutes !== null && (
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-primary" />
                  Duração: {session.telemetry.durationMinutes} min
                </span>
              )}
              {session.telemetry.avgHrBpm !== null && (
                <span className="flex items-center gap-1">
                  <HeartPulse className="h-3.5 w-3.5 text-rose-400" />
                  FC média {session.telemetry.avgHrBpm} bpm (máx{" "}
                  {session.telemetry.maxHrBpm ?? "—"} bpm)
                </span>
              )}
            </div>
          )}

          {session.observacoes && (
            <div className="rounded-lg border border-border/60 bg-background/40 p-3 text-xs text-muted-foreground">
              <strong className="text-foreground block mb-1">
                Observações:
              </strong>
              {session.observacoes}
            </div>
          )}

          <div className="space-y-3">
            {session.exercises.map((ex) => (
              <div
                key={ex.id}
                className="rounded-lg border border-border/60 bg-card/60 p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Dumbbell className="h-4 w-4 text-primary shrink-0" />
                    <span className="font-semibold text-sm truncate">
                      {ex.name}
                    </span>
                  </div>
                  <Badge variant="outline" className="text-[10px] shrink-0">
                    {ex.muscleGroup}
                  </Badge>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {ex.sets.map((s, idx) => (
                    <span
                      key={idx}
                      className="rounded bg-secondary/40 px-2 py-1 font-mono text-xs"
                    >
                      {s.series}×{s.repeticoesRaw}×{s.weightKg}kg
                    </span>
                  ))}
                </div>

                <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t border-border/40">
                  <span>
                    Volume: {Math.round(ex.tonnageKg).toLocaleString("pt-BR")}{" "}
                    kg
                  </span>
                  <span>
                    1RM est. sessão:{" "}
                    {ex.bestEstimated1RmKg > 0
                      ? `${ex.bestEstimated1RmKg.toFixed(1)} kg`
                      : "—"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <SheetFooter className="border-t border-border pt-3">
          {originalWorkout && (
            <Button
              type="button"
              className="btn-fitness w-full"
              onClick={() => {
                onClose();
                onRepeatWorkout(originalWorkout);
              }}
            >
              <Copy className="mr-2 h-4 w-4" />
              Repetir este treino
            </Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
