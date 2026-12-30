import { History, Minus, Plus, Trash2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { formatKg } from "@/lib/numberFormat";
import {
  computeCheckinSetVolume,
  isValidRepsFormat,
  type EditableCheckinExercise,
  type EditableCheckinSet,
} from "@/lib/studentCheckin";
import { formatDateDisplay } from "@/lib/utils";

interface StudentCheckinExerciseCardProps {
  index: number;
  exercise: EditableCheckinExercise;
  onUpdateSet: (exerciseId: string, setId: string, patch: Partial<EditableCheckinSet>) => void;
  onToggleSetCompleted: (exerciseId: string, setId: string, completed: boolean) => void;
  onAddSet: (exerciseId: string) => void;
  onRemoveSet: (exerciseId: string, setId: string) => void;
  onRemoveExercise?: (exerciseId: string) => void;
}

const StudentCheckinExerciseCard = ({
  index,
  exercise,
  onUpdateSet,
  onToggleSetCompleted,
  onAddSet,
  onRemoveSet,
  onRemoveExercise,
}: StudentCheckinExerciseCardProps) => {
  const totalVolume = exercise.sets.reduce(
    (sum, s) => sum + computeCheckinSetVolume(s),
    0,
  );
  const totalSeries = exercise.sets.reduce(
    (sum, s) => sum + (Number.isFinite(s.series) && s.series > 0 ? Math.round(s.series) : 0),
    0,
  );

  return (
    <Card className="card-fitness">
      <CardContent className="p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-foreground text-base leading-snug flex flex-wrap items-center gap-1.5">
              <span className="text-primary tabular-nums">{index + 1}.</span>
              <span>{exercise.name}</span>
              {exercise.isExtra && (
                <Badge
                  variant="secondary"
                  className="text-[10px] font-semibold px-1.5 py-0 border border-primary/30 text-primary"
                >
                  Extra
                </Badge>
              )}
            </h3>
            {exercise.lastReferenceSummary && (
              <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                <History className="h-3 w-3 text-primary/80 shrink-0" />
                <span className="truncate">
                  Última vez
                  {exercise.lastReferenceDate
                    ? ` (${formatDateDisplay(exercise.lastReferenceDate).slice(0, 5)})`
                    : ""}
                  : <strong className="text-foreground/85">{exercise.lastReferenceSummary}</strong>
                </span>
              </p>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Badge variant="outline" className="text-xs border-primary/30 text-primary metric-number">
              {totalSeries}s • {formatKg(totalVolume)}
            </Badge>
            {exercise.isExtra && onRemoveExercise && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-destructive"
                onClick={() => onRemoveExercise(exercise.id)}
                aria-label={`Remover exercício extra ${exercise.name}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>

        <div className="space-y-2">
          {exercise.sets.map((set, sIdx) => {
            const setVolume = computeCheckinSetVolume(set);
            const repsInvalid = set.repeticoes.trim().length > 0 && !isValidRepsFormat(set.repeticoes);
            const checkboxId = `checkin-set-${exercise.id}-${set.id}`;

            return (
              <div
                key={set.id}
                className={`rounded-xl border p-2.5 space-y-2 transition-colors ${
                  set.completed
                    ? "border-emerald-500/40 bg-emerald-500/8"
                    : "border-border/70 bg-muted/25"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Checkbox
                      id={checkboxId}
                      checked={set.completed}
                      onCheckedChange={(checked) =>
                        onToggleSetCompleted(exercise.id, set.id, checked === true)
                      }
                    />
                    <label
                      htmlFor={checkboxId}
                      className={`text-xs font-semibold cursor-pointer select-none ${
                        set.completed ? "text-emerald-700 dark:text-emerald-300 line-through" : "text-foreground"
                      }`}
                    >
                      Bloco {sIdx + 1}
                    </label>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-primary metric-number">
                      = {formatKg(setVolume)}
                    </span>
                    {exercise.sets.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-muted-foreground hover:text-destructive"
                        onClick={() => onRemoveSet(exercise.id, set.id)}
                        aria-label={`Remover bloco ${sIdx + 1} de ${exercise.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {/* Séries */}
                  <div className="space-y-1">
                    <span className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold">
                      Séries
                    </span>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-8 w-7 shrink-0"
                        onClick={() =>
                          onUpdateSet(exercise.id, set.id, {
                            series: Math.max(1, (set.series || 1) - 1),
                          })
                        }
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <Input
                        type="number"
                        min={1}
                        max={100}
                        value={set.series}
                        onChange={(e) => {
                          const v = Number.parseInt(e.target.value, 10);
                          onUpdateSet(exercise.id, set.id, {
                            series: Number.isFinite(v) ? Math.max(1, Math.min(100, v)) : 1,
                          });
                        }}
                        className="h-8 px-1 text-center text-xs tabular-nums"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-8 w-7 shrink-0"
                        onClick={() =>
                          onUpdateSet(exercise.id, set.id, {
                            series: Math.min(100, (set.series || 1) + 1),
                          })
                        }
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>

                  {/* Repetições (ex: 12 ou 10/10) */}
                  <div className="space-y-1">
                    <span className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold">
                      Reps
                    </span>
                    <Input
                      type="text"
                      placeholder="12 ou 10/10"
                      value={set.repeticoes}
                      onChange={(e) =>
                        onUpdateSet(exercise.id, set.id, { repeticoes: e.target.value })
                      }
                      className={`h-8 px-2 text-center text-xs tabular-nums ${
                        repsInvalid ? "border-destructive" : ""
                      }`}
                    />
                  </div>

                  {/* Carga (kg) */}
                  <div className="space-y-1">
                    <span className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold">
                      Carga (kg)
                    </span>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-8 w-7 shrink-0"
                        onClick={() =>
                          onUpdateSet(exercise.id, set.id, {
                            peso: Math.max(0, Math.round((set.peso - 2) * 100) / 100),
                          })
                        }
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <Input
                        type="number"
                        min={0}
                        max={2000}
                        step="0.5"
                        value={set.peso}
                        onChange={(e) => {
                          const raw = e.target.value.replace(",", ".");
                          const v = raw === "" ? 0 : Number.parseFloat(raw);
                          onUpdateSet(exercise.id, set.id, {
                            peso: Number.isFinite(v) ? Math.max(0, Math.min(2000, v)) : 0,
                          });
                        }}
                        className="h-8 px-1 text-center text-xs tabular-nums"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-8 w-7 shrink-0"
                        onClick={() =>
                          onUpdateSet(exercise.id, set.id, {
                            peso: Math.min(2000, Math.round((set.peso + 2) * 100) / 100),
                          })
                        }
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </div>
                {repsInvalid && (
                  <p className="text-[11px] text-destructive">
                    Use número (ex.: 12) ou unilateral (ex.: 10/10).
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onAddSet(exercise.id)}
          className="h-7 text-xs text-primary px-2"
        >
          <Plus className="mr-1 h-3.5 w-3.5" />
          Adicionar série
        </Button>
      </CardContent>
    </Card>
  );
};

export default StudentCheckinExerciseCard;
