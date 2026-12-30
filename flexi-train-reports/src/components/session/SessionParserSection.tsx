import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Brain,
  CheckCircle,
  Copy,
  Gauge,
  History,
  Hourglass,
  Loader2,
  Minus,
  Plus,
  Save,
  Target,
  TrendingUp,
  Zap,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import ConfirmDialog from "@/components/ConfirmDialog";
import ExerciseAutocompleteBar from "@/components/parser/ExerciseAutocompleteBar";
import LoadPlanOrTemplatePopover, {
  type LoadPlanOrTemplatePayload,
} from "@/components/parser/LoadPlanOrTemplatePopover";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useExerciseCatalog } from "@/hooks/useExerciseCatalog";
import { useSessionTimerActions } from "@/hooks/useSessionTimerContext";
import { getAlunos } from "@/services/apiAlunos";
import { createWorkout, getWorkoutsByAluno } from "@/services/apiWorkouts";
import { formatLocalIsoDate } from "@/lib/weeklyVolume";
import { invalidateTrainingQueries } from "@/lib/queryInvalidation";
import {
  WEIGHT_STEP_OPTIONS,
  loadWeightStepKg,
  saveWeightStepKg,
  type WeightStepKg,
} from "@/lib/parserDraft";
import { buildSessionNotes } from "@/lib/sessionTimers";
import { parseStudentObjectives } from "@/lib/studentObjectives";
import { formatIntegerPtBr, formatKg } from "@/lib/numberFormat";
import {
  PSE_SCALE,
  adjustWorkoutSetInText,
  findLastExerciseExecutionMap,
  getPseEntry,
  normalizeExerciseKey,
} from "@/lib/sessionLiveHelpers";
import { formatDateDisplay } from "@/lib/utils";
import {
  findUnrecognizedWorkoutLines,
  getExerciseTotalReps,
  parseWorkoutTextModel,
  serializeWorkoutToText,
} from "@/lib/workoutParserModel";
import type { HeartRateSessionSummary } from "@/lib/heartRateBluetooth";

export interface SessionParserFormState {
  selectedAlunoId: string;
  dataTreino: string;
  tipoTreino: string;
  workoutText: string;
  manualNotes: string;
  includeAutoSummary: boolean;
  autoRestOnComplete: boolean;
  completedSetKeys: string[];
  sessionRpe: number | null;
}

interface SessionParserSectionProps {
  elapsedSecondsRef: MutableRefObject<number>;
  hrSummaryRef: MutableRefObject<HeartRateSessionSummary>;
  initialAlunoId?: string;
  initialTipoTreino?: string;
  initialState?: Partial<SessionParserFormState> | null;
  onStateChange?: (state: SessionParserFormState) => void;
  onTriggerAutoRest?: () => void;
  onWorkoutSaved?: () => void;
}

const SESSION_EXAMPLE_TEXT = `Agachamento livre
1x12x40kg
1x10x50kg
1x8x60kg

Supino inclinado
3x12x20kg
1x10x20kg

Rosca direta unil.
2x10/10x8kg`;

const STATUS_PRIORITY: Record<string, number> = {
  ativo: 0,
  pausado: 1,
  inativo: 2,
};

const UNRECOGNIZED_REASON_LABEL = {
  invalid_format: "formato não reconhecido",
  missing_exercise: "série sem nome de exercício acima",
  missing_sets: "exercício sem séries válidas",
} as const;

const SessionParserSection = ({
  elapsedSecondsRef,
  hrSummaryRef,
  initialAlunoId,
  initialTipoTreino,
  initialState,
  onStateChange,
  onTriggerAutoRest,
  onWorkoutSaved,
}: SessionParserSectionProps) => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { catalog } = useExerciseCatalog();
  const { triggerAutoRest } = useSessionTimerActions();
  const fireQuickRest = onTriggerAutoRest ?? triggerAutoRest;
  const workoutTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [cursorPos, setCursorPos] = useState(0);
  const [weightStepKg, setWeightStepKg] = useState<WeightStepKg>(() =>
    loadWeightStepKg(user?.id),
  );

  useEffect(() => {
    setWeightStepKg(loadWeightStepKg(user?.id));
  }, [user?.id]);

  const handleSelectWeightStep = (step: WeightStepKg) => {
    setWeightStepKg(step);
    saveWeightStepKg(user?.id, step);
  };

  const [selectedAlunoId, setSelectedAlunoId] = useState(
    () => initialState?.selectedAlunoId || initialAlunoId || "",
  );
  const [dataTreino, setDataTreino] = useState(
    () => initialState?.dataTreino || formatLocalIsoDate(new Date()),
  );
  const [tipoTreino, setTipoTreino] = useState(() => initialState?.tipoTreino || "");
  const [workoutText, setWorkoutText] = useState(() => initialState?.workoutText || "");
  const [manualNotes, setManualNotes] = useState(() => initialState?.manualNotes || "");
  const [includeAutoSummary, setIncludeAutoSummary] = useState(
    () => initialState?.includeAutoSummary ?? true,
  );
  const [autoRestOnComplete, setAutoRestOnComplete] = useState(
    () => initialState?.autoRestOnComplete ?? true,
  );
  const [completedSetKeys, setCompletedSetKeys] = useState<string[]>(
    () => initialState?.completedSetKeys ?? [],
  );
  const [sessionRpe, setSessionRpe] = useState<number | null>(
    () => initialState?.sessionRpe ?? null,
  );
  const [isSaving, setIsSaving] = useState(false);
  const [isCopyingLast, setIsCopyingLast] = useState(false);
  const [pendingCopyText, setPendingCopyText] = useState<{
    text: string;
    tipoTreino?: string;
    sourceLabel?: string;
  } | null>(null);

  useEffect(() => {
    if (initialAlunoId) {
      setSelectedAlunoId(initialAlunoId);
    }
  }, [initialAlunoId]);

  useEffect(() => {
    if (initialTipoTreino) {
      setTipoTreino(initialTipoTreino);
    }
  }, [initialTipoTreino]);

  useEffect(() => {
    onStateChange?.({
      selectedAlunoId,
      dataTreino,
      tipoTreino,
      workoutText,
      manualNotes,
      includeAutoSummary,
      autoRestOnComplete,
      completedSetKeys,
      sessionRpe,
    });
  }, [
    selectedAlunoId,
    dataTreino,
    tipoTreino,
    workoutText,
    manualNotes,
    includeAutoSummary,
    autoRestOnComplete,
    completedSetKeys,
    sessionRpe,
    onStateChange,
  ]);

  const { data: alunos = [], isError: isStudentsError } = useQuery({
    queryKey: ["students"],
    queryFn: getAlunos,
  });

  const { data: studentWorkouts = [] } = useQuery({
    queryKey: ["student-workouts", selectedAlunoId],
    queryFn: () => getWorkoutsByAluno(selectedAlunoId),
    enabled: Boolean(selectedAlunoId),
  });

  const lastExecutionMap = useMemo(
    () => findLastExerciseExecutionMap(studentWorkouts, undefined, catalog),
    [studentWorkouts, catalog],
  );

  const selectedPseEntry = useMemo(() => getPseEntry(sessionRpe), [sessionRpe]);

  useEffect(() => {
    if (isStudentsError) {
      toast({
        title: "Erro",
        description: "Não foi possível carregar a lista de alunos cadastrados.",
        variant: "destructive",
      });
    }
  }, [isStudentsError]);

  const sortedAlunos = useMemo(() => {
    return [...alunos].sort((a, b) => {
      const rankA = STATUS_PRIORITY[a.status] ?? 3;
      const rankB = STATUS_PRIORITY[b.status] ?? 3;
      if (rankA !== rankB) return rankA - rankB;
      return a.nome.localeCompare(b.nome, "pt-BR");
    });
  }, [alunos]);

  const parsedWorkout = useMemo(() => parseWorkoutTextModel(workoutText), [workoutText]);
  const unrecognizedLines = useMemo(
    () => findUnrecognizedWorkoutLines(workoutText),
    [workoutText],
  );
  const hasParsedExercises = parsedWorkout.exercises.length > 0;
  const selectedAluno = alunos.find((a) => a.id === selectedAlunoId);
  const selectedObjectiveItems = useMemo(
    () => parseStudentObjectives(selectedAluno?.objetivo).allItems,
    [selectedAluno?.objetivo],
  );

  const checklistStats = useMemo(() => {
    let total = 0;
    let done = 0;
    const completedSet = new Set(completedSetKeys);

    parsedWorkout.exercises.forEach((exercise, exIdx) => {
      exercise.details.forEach((detail, detailIdx) => {
        const key = `${exIdx}:${detailIdx}:${detail.sets}x${detail.reps}x${detail.weight}`;
        total += 1;
        if (completedSet.has(key)) done += 1;
      });
    });

    return { total, done };
  }, [parsedWorkout.exercises, completedSetKeys]);

  const toggleSetCompleted = (key: string, checked: boolean) => {
    setCompletedSetKeys((prev) => {
      const exists = prev.includes(key);
      if (checked && !exists) {
        return [...prev, key];
      }
      if (!checked && exists) {
        return prev.filter((item) => item !== key);
      }
      return prev;
    });

    if (checked && autoRestOnComplete) {
      fireQuickRest();
    }
  };

  const applyCopiedWorkout = (text: string, nextTipo?: string, sourceLabel?: string) => {
    setWorkoutText(text);
    setCompletedSetKeys([]);
    if (nextTipo && (!tipoTreino.trim() || sourceLabel)) {
      setTipoTreino(nextTipo);
    }
    toast({
      title: sourceLabel ? `${sourceLabel} carregado` : "Último treino carregado",
      description: sourceLabel
        ? "O modelo original não será alterado — ajuste livremente durante a sessão."
        : "Os exercícios da última sessão foram preenchidos no Parser.",
    });
  };

  const handleLoadPlanOrTemplate = (payload: LoadPlanOrTemplatePayload) => {
    if (workoutText.trim().length > 0 && workoutText.trim() !== payload.workoutText.trim()) {
      setPendingCopyText({
        text: payload.workoutText,
        tipoTreino: payload.tipoTreino,
        sourceLabel: payload.sourceLabel,
      });
      return;
    }
    applyCopiedWorkout(payload.workoutText, payload.tipoTreino, payload.sourceLabel);
  };

  const handleCopyLastWorkout = async () => {
    if (!selectedAlunoId) {
      toast({
        title: "Selecione um aluno",
        description: "Escolha um aluno cadastrado para copiar o último treino.",
        variant: "destructive",
      });
      return;
    }

    setIsCopyingLast(true);
    try {
      const history = await getWorkoutsByAluno(selectedAlunoId);
      if (!history || history.length === 0) {
        toast({
          title: "Sem treinos anteriores",
          description: "Este aluno ainda não possui treinos salvos para copiar.",
        });
        return;
      }

      const latest = history[0];
      const serialized = serializeWorkoutToText(
        latest.exercises.map((ex) => ({
          nome: ex.nome,
          exercise_sets: ex.exercise_sets.map((s) => ({
            series: s.series,
            repeticoes: s.repeticoes,
            peso: s.peso,
          })),
        })),
      );

      if (!serialized.trim()) {
        toast({
          title: "Treino sem exercícios",
          description: "O último treino registrado não contém séries válidas.",
        });
        return;
      }

      if (workoutText.trim().length > 0 && workoutText.trim() !== serialized.trim()) {
        setPendingCopyText({
          text: serialized,
          tipoTreino: latest.tipo_treino || undefined,
        });
        return;
      }

      applyCopiedWorkout(serialized, latest.tipo_treino || undefined);
    } catch (error) {
      console.error("Erro ao copiar último treino:", error);
      toast({
        title: "Erro ao buscar histórico",
        description: "Não foi possível carregar o último treino do aluno agora.",
        variant: "destructive",
      });
    } finally {
      setIsCopyingLast(false);
    }
  };

  const handleSaveSessionWorkout = async () => {
    if (!selectedAlunoId) {
      toast({
        title: "Selecione um aluno",
        description: "Escolha um aluno cadastrado antes de salvar o treino da sessão.",
        variant: "destructive",
      });
      return;
    }

    if (!hasParsedExercises) {
      toast({
        title: "Nenhum exercício identificado",
        description: "Digite os exercícios no formato do Parser antes de salvar.",
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);
    const savedStudentName = selectedAluno?.nome ?? "aluno";

    try {
      const exercisesData = parsedWorkout.exercises.map((exercise, index) => ({
        nome: exercise.name,
        ordem: index + 1,
        sets: exercise.details.map((detail, setIndex) => ({
          series: detail.sets,
          repeticoes: detail.reps.toString(),
          peso: detail.weight,
          volume: detail.volume,
          ordem: setIndex + 1,
        })),
      }));

      const observacoes = buildSessionNotes({
        elapsedSeconds: elapsedSecondsRef.current,
        hrSummary: hrSummaryRef.current,
        manualNotes,
        includeAutoSummary,
        sessionRpe,
        sessionRpeLabel: selectedPseEntry?.label ?? null,
      });

      await createWorkout({
        alunoId: selectedAlunoId,
        dataTreino,
        tipoTreino: tipoTreino.trim() || undefined,
        observacoes,
        exercises: exercisesData,
      });

      await invalidateTrainingQueries(queryClient, selectedAlunoId);
      onWorkoutSaved?.();

      toast({
        title: "Treino da sessão salvo!",
        description: `Treino vinculado a ${savedStudentName} registrado. Campos, aluno, cronômetro e BPM limpos para o próximo atendimento.`,
      });

      setSelectedAlunoId("");
      setWorkoutText("");
      setTipoTreino("");
      setManualNotes("");
      setCompletedSetKeys([]);
      setSessionRpe(null);
      setManualNotes("");
      setCompletedSetKeys([]);
      setDataTreino(formatLocalIsoDate(new Date()));
    } catch (error) {
      console.error("Erro ao salvar treino da sessão:", error);
      toast({
        title: "Erro ao salvar treino",
        description:
          "Não foi possível salvar agora. Seus dados foram preservados para tentar novamente.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const getStatusLabel = (status: string) => {
    if (status === "ativo") return "Ativo";
    if (status === "pausado") return "Pausado";
    return "Inativo";
  };

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Coluna de entrada da sessão e Parser integrado */}
        <Card className="card-fitness">
          <CardHeader>
            <CardTitle className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <Brain className="h-5 w-5 text-primary" />
                Parser Inteligente de Treinos (Sessão)
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={fireQuickRest}
                className="h-7 px-2.5 text-xs border-primary/35 text-primary hover:bg-primary/10 shrink-0"
                title="Iniciar ou reiniciar descanso agora"
              >
                <Hourglass className="h-3.5 w-3.5 mr-1" />
                Descanso
              </Button>
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="session-student-select">Aluno Cadastrado *</Label>
                <Select value={selectedAlunoId} onValueChange={setSelectedAlunoId}>
                  <SelectTrigger id="session-student-select">
                    <SelectValue placeholder="Selecione um aluno" />
                  </SelectTrigger>
                  <SelectContent>
                    {sortedAlunos.map((aluno) => (
                      <SelectItem key={aluno.id} value={aluno.id}>
                        <span className="flex items-center justify-between gap-2 w-full">
                          <span>{aluno.nome}</span>
                          {aluno.status !== "ativo" && (
                            <span className="text-[11px] text-muted-foreground">
                              ({getStatusLabel(aluno.status)})
                            </span>
                          )}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="session-date">Data do Treino</Label>
                <Input
                  id="session-date"
                  type="date"
                  value={dataTreino}
                  onChange={(e) => setDataTreino(e.target.value)}
                />
              </div>
            </div>

            {selectedAluno && (
              <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-border/60 bg-secondary/10 px-3 py-2 text-xs">
                <Badge
                  variant={selectedAluno.status === "ativo" ? "default" : "outline"}
                  className="text-[11px] capitalize"
                >
                  {getStatusLabel(selectedAluno.status)}
                </Badge>
                {selectedObjectiveItems.length > 0 ? (
                  selectedObjectiveItems.map((obj) => (
                    <Badge key={obj} variant="secondary" className="text-[11px] font-medium">
                      {obj}
                    </Badge>
                  ))
                ) : (
                  <span className="text-muted-foreground">Sem objetivos cadastrados</span>
                )}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="session-workout-type">Tipo de Treino (opcional)</Label>
              <Input
                id="session-workout-type"
                placeholder="Ex: Treino A - Peito/Tríceps"
                value={tipoTreino}
                onChange={(e) => setTipoTreino(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label htmlFor="session-workout-text">Exercícios executados na sessão:</Label>
                <div className="flex flex-wrap gap-1.5">
                  <LoadPlanOrTemplatePopover
                    alunoId={selectedAlunoId || undefined}
                    onSelect={handleLoadPlanOrTemplate}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleCopyLastWorkout}
                    disabled={!selectedAlunoId || isCopyingLast}
                    className="h-7 text-xs border-primary/30 hover:bg-primary/10"
                  >
                    {isCopyingLast ? (
                      <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                    ) : (
                      <Copy className="h-3 w-3 mr-1" />
                    )}
                    Copiar último treino
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setWorkoutText(SESSION_EXAMPLE_TEXT)}
                    className="h-7 text-xs border-primary/30 hover:bg-primary/10"
                  >
                    Usar Exemplo
                  </Button>
                </div>
              </div>
              <Textarea
                ref={workoutTextareaRef}
                id="session-workout-text"
                placeholder={
                  "Exemplo:\nSupino reto\n3x12x80kg\n\nRosca direta unil.\n2x10/10x8kg"
                }
                className="min-h-[200px] bg-input border-border focus:border-primary resize-y"
                value={workoutText}
                onChange={(e) => {
                  setWorkoutText(e.target.value);
                  setCursorPos(e.target.selectionStart ?? e.target.value.length);
                }}
                onClick={(e) => setCursorPos(e.currentTarget.selectionStart ?? 0)}
                onKeyUp={(e) => setCursorPos(e.currentTarget.selectionStart ?? 0)}
              />
              <ExerciseAutocompleteBar
                value={workoutText}
                cursorPosition={cursorPos}
                catalog={catalog}
                onSelectSuggestion={(nextText, nextCursor) => {
                  setWorkoutText(nextText);
                  setCursorPos(nextCursor);
                  requestAnimationFrame(() => {
                    workoutTextareaRef.current?.focus();
                    workoutTextareaRef.current?.setSelectionRange(nextCursor, nextCursor);
                  });
                }}
              />
            </div>

            {unrecognizedLines.length > 0 && (
              <Alert variant="destructive" className="py-3">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle className="text-xs font-semibold">
                  {unrecognizedLines.length} linha(s) não reconhecida(s) pelo Parser
                </AlertTitle>
                <AlertDescription className="text-xs space-y-1 mt-1">
                  {unrecognizedLines.slice(0, 5).map((issue) => (
                    <div key={`${issue.lineNumber}-${issue.text}`} className="truncate">
                      <span className="font-semibold tabular-nums">Linha {issue.lineNumber}:</span>{" "}
                      &ldquo;{issue.text}&rdquo; ({UNRECOGNIZED_REASON_LABEL[issue.reason]})
                    </div>
                  ))}
                  {unrecognizedLines.length > 5 && (
                    <div className="opacity-80">
                      + {unrecognizedLines.length - 5} outra(s) linha(s) pendente(s) de revisão.
                    </div>
                  )}
                </AlertDescription>
              </Alert>
            )}

            {/* Percepção Subjetiva de Esforço (PSE 1–10) */}
            <div className="space-y-2 rounded-xl border border-border/70 bg-muted/25 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label className="text-xs font-semibold flex items-center gap-1.5">
                  <Gauge className="h-3.5 w-3.5 text-amber-500" />
                  Percepção Subjetiva de Esforço (PSE 1–10, opcional)
                </Label>
                {sessionRpe !== null && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setSessionRpe(null)}
                    className="h-6 px-2 text-xs text-muted-foreground"
                  >
                    Limpar
                  </Button>
                )}
              </div>
              <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                {PSE_SCALE.map((entry) => {
                  const active = sessionRpe === entry.value;
                  return (
                    <Button
                      key={entry.value}
                      type="button"
                      variant={active ? "default" : "outline"}
                      size="sm"
                      title={`${entry.value}/10 — ${entry.label}: ${entry.description}`}
                      onClick={() => setSessionRpe(active ? null : entry.value)}
                      className={`h-8 px-0 text-xs font-bold tabular-nums ${
                        active
                          ? entry.value >= 8
                            ? "bg-rose-600 hover:bg-rose-700 text-white border-rose-600"
                            : entry.value >= 5
                              ? "bg-amber-500 hover:bg-amber-600 text-black border-amber-500"
                              : "bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600"
                          : ""
                      }`}
                    >
                      {entry.value}
                    </Button>
                  );
                })}
              </div>
              <p className="text-[11px] text-muted-foreground">
                {selectedPseEntry
                  ? `PSE ${selectedPseEntry.value}/10 — ${selectedPseEntry.label}: ${selectedPseEntry.description}`
                  : "Selecione um nível de 1 a 10 para registrar automaticamente nas observações da sessão."}
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label htmlFor="session-notes">Observações da Sessão (opcional)</Label>
                <div className="flex items-center gap-2">
                  <Label
                    htmlFor="include-session-summary"
                    className="text-xs text-muted-foreground font-normal"
                  >
                    Incluir tempo e BPM
                  </Label>
                  <Switch
                    id="include-session-summary"
                    checked={includeAutoSummary}
                    onCheckedChange={setIncludeAutoSummary}
                  />
                </div>
              </div>
              <Textarea
                id="session-notes"
                placeholder="Anotações de execução, percepção de esforço, ajustes de carga..."
                className="min-h-[80px] bg-input border-border focus:border-primary resize-y"
                value={manualNotes}
                onChange={(e) => setManualNotes(e.target.value)}
              />
            </div>

            <Button
              type="button"
              onClick={handleSaveSessionWorkout}
              disabled={isSaving}
              className="btn-fitness w-full"
            >
              {isSaving ? (
                <>
                  <Zap className="h-4 w-4 mr-2 animate-spin" />
                  Salvando Treino da Sessão...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Salvar Treino da Sessão
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Coluna de quantificação em tempo real + checklist */}
        <Card className="card-fitness">
          <CardHeader className="space-y-2">
            <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
              <span className="flex items-center gap-2">
                <CheckCircle
                  className={`h-5 w-5 ${hasParsedExercises ? "text-success" : "text-muted-foreground"}`}
                />
                Quantificação &amp; Checklist
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={fireQuickRest}
                  className="h-7 px-2.5 text-xs border-primary/35 text-primary hover:bg-primary/10 shrink-0"
                  title="Iniciar ou reiniciar descanso agora"
                >
                  <Hourglass className="h-3.5 w-3.5 mr-1" />
                  Descanso
                </Button>
                {checklistStats.total > 0 && (
                  <Badge variant="outline" className="tabular-nums text-xs">
                    {checklistStats.done}/{checklistStats.total} bloco(s) concluído(s)
                  </Badge>
                )}
              </div>
            </CardTitle>

            {hasParsedExercises && (
              <div className="flex items-center justify-between gap-2 pt-1">
                <Label
                  htmlFor="auto-rest-toggle"
                  className="text-xs text-muted-foreground font-normal"
                >
                  Iniciar descanso automático ao concluir série
                </Label>
                <Switch
                  id="auto-rest-toggle"
                  checked={autoRestOnComplete}
                  onCheckedChange={setAutoRestOnComplete}
                />
              </div>
            )}
          </CardHeader>

          <CardContent>
            {hasParsedExercises ? (
              <div className="space-y-5">
                <div className="grid grid-cols-3 gap-3 tabular-nums">
                  <div className="bg-primary/10 p-3 rounded-lg text-center">
                    <div className="text-2xl font-bold text-primary">
                      {parsedWorkout.exercises.length}
                    </div>
                    <div className="text-xs text-muted-foreground">Exercícios</div>
                  </div>
                  <div className="bg-primary/10 p-3 rounded-lg text-center">
                    <div className="text-2xl font-bold text-primary">{parsedWorkout.totalSets}</div>
                    <div className="text-xs text-muted-foreground">Séries</div>
                  </div>
                  <div className="bg-primary/10 p-3 rounded-lg text-center">
                    <div className="text-2xl font-bold text-primary">
                      {formatIntegerPtBr(parsedWorkout.totalReps)}
                    </div>
                    <div className="text-xs text-muted-foreground">Repetições</div>
                  </div>
                </div>

                <div className="bg-fitness-gradient p-4 rounded-lg text-center tabular-nums">
                  <div className="text-3xl font-bold text-black">
                    {formatKg(parsedWorkout.totalVolume)}
                  </div>
                  <div className="text-sm text-black/80">Volume Total Quantificado</div>
                </div>

                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-medium text-primary flex items-center gap-2">
                      <Target className="h-4 w-4" />
                      Detalhamento por Exercício
                    </h4>
                    <div className="flex items-center gap-1" role="group" aria-label="Passo de ajuste de carga">
                      <span className="text-[11px] text-muted-foreground mr-0.5">Passo:</span>
                      {WEIGHT_STEP_OPTIONS.map((step) => (
                        <button
                          key={step}
                          type="button"
                          onClick={() => handleSelectWeightStep(step)}
                          className={`h-6 px-2 rounded-md border text-[11px] font-medium tabular-nums transition-colors ${
                            weightStepKg === step
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-card text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {String(step).replace(".", ",")} kg
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="max-h-[420px] overflow-y-auto pr-1 space-y-2.5">
                    {parsedWorkout.exercises.map((exercise, index) => {
                      const totalRepsExercise = getExerciseTotalReps(exercise);
                      const lastRef = selectedAlunoId
                        ? lastExecutionMap.get(normalizeExerciseKey(exercise.name))
                        : undefined;
                      return (
                        <div
                          key={`${exercise.name}-${index}`}
                          className="bg-secondary/10 p-3 rounded-lg border border-secondary/20"
                        >
                          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 mb-1.5">
                            <h5 className="font-medium text-foreground break-words">
                              <span className="text-primary/80 mr-1.5 tabular-nums">
                                {index + 1}.
                              </span>
                              {exercise.name}
                            </h5>
                            <Badge
                              variant="outline"
                              className="border-primary/30 text-primary shrink-0 tabular-nums"
                            >
                              {formatIntegerPtBr(exercise.totalSets)}s • {formatIntegerPtBr(totalRepsExercise)}r •{" "}
                              {formatKg(exercise.totalVolume)}
                            </Badge>
                          </div>

                          {selectedAlunoId && (
                            <div className="mb-2 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                              <History className="h-3 w-3 text-primary/75 shrink-0" />
                              {lastRef ? (
                                <span className="truncate" title={lastRef.setsSummary}>
                                  Última vez ({formatDateDisplay(lastRef.date).slice(0, 5)}):{" "}
                                  <strong className="text-foreground/90 font-medium">
                                    {lastRef.setsSummary}
                                  </strong>
                                </span>
                              ) : (
                                <span>Sem registro anterior para este exercício</span>
                              )}
                            </div>
                          )}

                          <div className="space-y-1.5">
                            {exercise.details.map((detail, detailIndex) => {
                              const setKey = `${index}:${detailIndex}:${detail.sets}x${detail.reps}x${detail.weight}`;
                              const isDone = completedSetKeys.includes(setKey);
                              const checkboxId = `session-set-${index}-${detailIndex}`;

                              return (
                                <div
                                  key={setKey}
                                  className={`space-y-1.5 rounded-md px-2 py-1.5 transition-colors text-xs tabular-nums ${
                                    isDone
                                      ? "bg-success/10 text-muted-foreground"
                                      : "bg-background/40 text-muted-foreground"
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 min-w-0">
                                      <Checkbox
                                        id={checkboxId}
                                        checked={isDone}
                                        onCheckedChange={(checked) =>
                                          toggleSetCompleted(setKey, checked === true)
                                        }
                                      />
                                      <label
                                        htmlFor={checkboxId}
                                        className={`cursor-pointer select-none truncate ${isDone ? "line-through" : ""}`}
                                      >
                                        {detail.sets}×{detail.reps}×{formatKg(detail.weight)}
                                      </label>
                                    </div>
                                    <span className="font-medium text-foreground/80 shrink-0">
                                      = {formatKg(detail.volume)}
                                    </span>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-1.5 pl-6">
                                    <div className="inline-flex items-center gap-0.5 rounded border border-border/70 bg-card/80 px-1 py-0.5">
                                      <button
                                        type="button"
                                        aria-label={`Diminuir carga de ${exercise.name} série ${detailIndex + 1}`}
                                        onClick={() =>
                                          setWorkoutText((prev) =>
                                            adjustWorkoutSetInText(prev, {
                                              exerciseIndex: index,
                                              setIndex: detailIndex,
                                              field: "weight",
                                              delta: -weightStepKg,
                                            }),
                                          )
                                        }
                                        className="rounded p-0.5 hover:bg-muted text-foreground"
                                      >
                                        <Minus className="h-3 w-3" />
                                      </button>
                                      <span className="px-1 text-[10px] font-medium text-foreground/80">
                                        {String(weightStepKg).replace(".", ",")} kg
                                      </span>
                                      <button
                                        type="button"
                                        aria-label={`Aumentar carga de ${exercise.name} série ${detailIndex + 1}`}
                                        onClick={() =>
                                          setWorkoutText((prev) =>
                                            adjustWorkoutSetInText(prev, {
                                              exerciseIndex: index,
                                              setIndex: detailIndex,
                                              field: "weight",
                                              delta: weightStepKg,
                                            }),
                                          )
                                        }
                                        className="rounded p-0.5 hover:bg-muted text-foreground"
                                      >
                                        <Plus className="h-3 w-3" />
                                      </button>
                                    </div>

                                    <div className="inline-flex items-center gap-0.5 rounded border border-border/70 bg-card/80 px-1 py-0.5">
                                      <button
                                        type="button"
                                        aria-label={`Diminuir repetições de ${exercise.name} série ${detailIndex + 1}`}
                                        onClick={() =>
                                          setWorkoutText((prev) =>
                                            adjustWorkoutSetInText(prev, {
                                              exerciseIndex: index,
                                              setIndex: detailIndex,
                                              field: "reps",
                                              delta: -1,
                                            }),
                                          )
                                        }
                                        className="rounded p-0.5 hover:bg-muted text-foreground"
                                      >
                                        <Minus className="h-3 w-3" />
                                      </button>
                                      <span className="px-1 text-[10px] font-medium text-foreground/80">
                                        rep
                                      </span>
                                      <button
                                        type="button"
                                        aria-label={`Aumentar repetições de ${exercise.name} série ${detailIndex + 1}`}
                                        onClick={() =>
                                          setWorkoutText((prev) =>
                                            adjustWorkoutSetInText(prev, {
                                              exerciseIndex: index,
                                              setIndex: detailIndex,
                                              field: "reps",
                                              delta: 1,
                                            }),
                                          )
                                        }
                                        className="rounded p-0.5 hover:bg-muted text-foreground"
                                      >
                                        <Plus className="h-3 w-3" />
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-success/10 p-3.5 rounded-lg border border-success/20">
                  <div className="flex items-center gap-2 mb-1">
                    <TrendingUp className="h-4 w-4 text-success" />
                    <span className="text-sm font-medium text-success">Resumo Calculado</span>
                  </div>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {parsedWorkout.summary}
                  </p>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground space-y-2">
                <Brain className="h-12 w-12 mx-auto opacity-50" />
                <p className="text-sm">
                  Digite ou cole os exercícios ao lado para quantificar séries, repetições e volume em
                  tempo real.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={Boolean(pendingCopyText)}
        onClose={() => setPendingCopyText(null)}
        onConfirm={() => {
          if (pendingCopyText) {
            applyCopiedWorkout(
              pendingCopyText.text,
              pendingCopyText.tipoTreino,
              pendingCopyText.sourceLabel,
            );
          }
          setPendingCopyText(null);
        }}
        title="Substituir exercícios atuais?"
        description={
          pendingCopyText?.sourceLabel
            ? `Já existem exercícios digitados nesta sessão. Deseja substituí-los por "${pendingCopyText.sourceLabel}"?`
            : "Já existem exercícios digitados nesta sessão. Deseja substituí-los pelo último treino registrado deste aluno?"
        }
        confirmText="Substituir"
        cancelText="Manter atual"
      />
    </>
  );
};

export default SessionParserSection;
