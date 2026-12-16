import { useEffect, useMemo, useState, type MutableRefObject } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Brain, CheckCircle, Save, Target, TrendingUp, Zap } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { getAlunos } from "@/services/apiAlunos";
import { createWorkout } from "@/services/apiWorkouts";
import { formatLocalIsoDate } from "@/lib/weeklyVolume";
import { invalidateTrainingQueries } from "@/lib/queryInvalidation";
import { buildSessionNotes } from "@/lib/sessionTimers";
import { getExerciseTotalReps, parseWorkoutTextModel } from "@/lib/workoutParserModel";
import type { HeartRateSessionSummary } from "@/lib/heartRateBluetooth";

interface SessionParserSectionProps {
  elapsedSecondsRef: MutableRefObject<number>;
  hrSummaryRef: MutableRefObject<HeartRateSessionSummary>;
  initialAlunoId?: string;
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

const SessionParserSection = ({
  elapsedSecondsRef,
  hrSummaryRef,
  initialAlunoId,
  onWorkoutSaved,
}: SessionParserSectionProps) => {
  const queryClient = useQueryClient();

  const [selectedAlunoId, setSelectedAlunoId] = useState("");
  const [dataTreino, setDataTreino] = useState(() => formatLocalIsoDate(new Date()));

  useEffect(() => {
    if (initialAlunoId) {
      setSelectedAlunoId(initialAlunoId);
    }
  }, [initialAlunoId]);
  const [tipoTreino, setTipoTreino] = useState("");
  const [workoutText, setWorkoutText] = useState("");
  const [manualNotes, setManualNotes] = useState("");
  const [includeAutoSummary, setIncludeAutoSummary] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const { data: alunos = [], isError: isStudentsError } = useQuery({
    queryKey: ["students"],
    queryFn: getAlunos,
  });

  useEffect(() => {
    if (isStudentsError) {
      toast({
        title: "Erro",
        description: "Não foi possível carregar a lista de alunos cadastrados.",
        variant: "destructive",
      });
    }
  }, [isStudentsError]);

  const parsedWorkout = useMemo(() => parseWorkoutTextModel(workoutText), [workoutText]);
  const hasParsedExercises = parsedWorkout.exercises.length > 0;
  const selectedAluno = alunos.find((a) => a.id === selectedAlunoId);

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
        description: `Treino vinculado a ${selectedAluno?.nome ?? "aluno"} registrado no histórico. Cronômetro e BPM zerados para o próximo atendimento.`,
      });

      setWorkoutText("");
      setTipoTreino("");
      setManualNotes("");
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

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
      {/* Coluna de entrada da sessão e Parser integrado */}
      <Card className="card-fitness">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-primary" />
            Parser Inteligente de Treinos (Sessão)
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Aluno Cadastrado *</Label>
              <Select value={selectedAlunoId} onValueChange={setSelectedAlunoId}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione um aluno" />
                </SelectTrigger>
                <SelectContent>
                  {alunos.map((aluno) => (
                    <SelectItem key={aluno.id} value={aluno.id}>
                      {aluno.nome}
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
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="session-workout-text">Exercícios executados na sessão:</Label>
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
            <Textarea
              id="session-workout-text"
              placeholder={
                "Exemplo:\nSupino reto\n3x12x80kg\n\nRosca direta unil.\n2x10/10x8kg"
              }
              className="min-h-[200px] bg-input border-border focus:border-primary resize-y"
              value={workoutText}
              onChange={(e) => setWorkoutText(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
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

      {/* Coluna de quantificação em tempo real */}
      <Card className="card-fitness">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle
              className={`h-5 w-5 ${hasParsedExercises ? "text-success" : "text-muted-foreground"}`}
            />
            Quantificação de Volume (Parâmetros do Parser)
          </CardTitle>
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
                    {parsedWorkout.totalReps.toLocaleString("pt-BR")}
                  </div>
                  <div className="text-xs text-muted-foreground">Repetições</div>
                </div>
              </div>

              <div className="bg-fitness-gradient p-4 rounded-lg text-center tabular-nums">
                <div className="text-3xl font-bold text-black">
                  {parsedWorkout.totalVolume.toFixed(1)} kg
                </div>
                <div className="text-sm text-black/80">Volume Total Quantificado</div>
              </div>

              <div className="space-y-3">
                <h4 className="font-medium text-primary flex items-center gap-2">
                  <Target className="h-4 w-4" />
                  Detalhamento por Exercício
                </h4>

                <div className="max-h-[420px] overflow-y-auto pr-1 space-y-2.5">
                  {parsedWorkout.exercises.map((exercise, index) => {
                    const totalRepsExercise = getExerciseTotalReps(exercise);
                    return (
                      <div
                        key={`${exercise.name}-${index}`}
                        className="bg-secondary/10 p-3 rounded-lg border border-secondary/20"
                      >
                        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 mb-1.5">
                          <h5 className="font-medium text-foreground break-words">
                            <span className="text-primary/80 mr-1.5 tabular-nums">{index + 1}.</span>
                            {exercise.name}
                          </h5>
                          <Badge
                            variant="outline"
                            className="border-primary/30 text-primary shrink-0 tabular-nums"
                          >
                            {exercise.totalSets}s • {totalRepsExercise}r •{" "}
                            {exercise.totalVolume.toFixed(1)} kg
                          </Badge>
                        </div>

                        <div className="space-y-1">
                          {exercise.details.map((detail, detailIndex) => (
                            <div
                              key={detailIndex}
                              className="flex items-center justify-between gap-2 text-xs text-muted-foreground tabular-nums"
                            >
                              <span>
                                {detail.sets} série{detail.sets > 1 ? "s" : ""} × {detail.reps} rep ×{" "}
                                {detail.weight} kg
                              </span>
                              <span className="font-medium text-foreground/80 shrink-0">
                                = {detail.volume.toFixed(1)} kg
                              </span>
                            </div>
                          ))}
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
  );
};

export default SessionParserSection;
