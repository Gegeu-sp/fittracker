import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  Calendar,
  Copy,
  Dumbbell,
  Edit,
  Filter,
  Trash2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { getWorkouts, deleteWorkout, type WorkoutWithDetails } from "@/services/apiWorkouts";
import { getAlunos } from "@/services/apiAlunos";
import { computeHistoryStats } from "@/lib/dashboardMetrics";
import { invalidateTrainingQueries } from "@/lib/queryInvalidation";
import { formatLocalIsoDate } from "@/lib/weeklyVolume";
import { formatDateDisplay } from "@/lib/utils";
import ConfirmDialog from "./ConfirmDialog";

const WorkoutHistory = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [selectedAluno, setSelectedAluno] = useState("all");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [workoutToDelete, setWorkoutToDelete] = useState<WorkoutWithDetails | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const {
    data: workouts = [],
    isLoading: isLoadingWorkouts,
    isError: isWorkoutsError,
  } = useQuery({
    queryKey: ["workouts"],
    queryFn: getWorkouts,
  });

  const { data: alunos = [] } = useQuery({
    queryKey: ["students"],
    queryFn: getAlunos,
  });

  useEffect(() => {
    if (isWorkoutsError) {
      toast({
        title: "Erro",
        description: "Não foi possível carregar os treinos.",
        variant: "destructive",
      });
    }
  }, [isWorkoutsError]);

  const filteredWorkouts = useMemo(
    () =>
      selectedAluno && selectedAluno !== "all"
        ? workouts.filter((workout) => workout.aluno_id === selectedAluno)
        : workouts,
    [workouts, selectedAluno],
  );

  const historyStats = useMemo(
    () => computeHistoryStats(filteredWorkouts),
    [filteredWorkouts],
  );

  const handleEditClick = (workout: WorkoutWithDetails) => {
    navigate("/parser", { state: { editWorkout: workout } });
  };

  const handleRepeatClick = (workout: WorkoutWithDetails) => {
    navigate("/parser", {
      state: {
        editWorkout: {
          ...workout,
          id: null,
          data_treino: formatLocalIsoDate(new Date()),
        },
      },
    });
    toast({
      title: "Cópia de Treino Iniciada",
      description: "Os exercícios foram carregados no Parser para a data de hoje.",
    });
  };

  const handleDeleteClick = (workout: WorkoutWithDetails) => {
    setWorkoutToDelete(workout);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!workoutToDelete) return;

    setIsDeleting(true);
    try {
      await deleteWorkout(workoutToDelete.id);
      await invalidateTrainingQueries(queryClient, workoutToDelete.aluno_id);
      toast({
        title: "Treino excluído",
        description: "O treino foi removido com sucesso.",
      });
    } catch (error) {
      console.error("Erro ao deletar treino:", error);
      toast({
        title: "Erro",
        description: "Não foi possível excluir o treino.",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
      setDeleteDialogOpen(false);
      setWorkoutToDelete(null);
    }
  };

  if (isLoadingWorkouts) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] bg-subtle-gradient p-4 sm:p-6">
        <div className="max-w-7xl mx-auto text-center py-12">
          <Activity className="h-12 w-12 mx-auto animate-spin mb-4 text-primary" />
          <p className="text-muted-foreground">Carregando histórico de treinos...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-subtle-gradient p-4 sm:p-6">
      <div className="max-w-7xl mx-auto space-y-6 animate-fade-in">
        {/* Header */}
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <Calendar className="h-5 w-5" />
            </span>
            Histórico de Treinos
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Consulte, edite ou repita rapidamente as sessões registradas no sistema.
          </p>
        </div>

        {/* Stats Cards (refletem exatamente o filtro atual) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          <Card className="card-fitness">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total de Treinos {selectedAluno !== "all" ? "(Filtrado)" : ""}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary metric-number">
                {historyStats.totalWorkouts}
              </div>
            </CardContent>
          </Card>

          <Card className="card-fitness">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Volume do Filtro (kg)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary metric-number">
                {historyStats.totalVolume.toLocaleString("pt-BR", {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 1,
                })}
              </div>
            </CardContent>
          </Card>

          <Card className="card-fitness">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Exercícios Distintos
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary metric-number">
                {historyStats.uniqueExercisesCount}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="card-fitness">
          <CardContent className="pt-6">
            <div className="flex flex-wrap items-center gap-4">
              <Filter className="h-5 w-5 text-primary shrink-0" />
              <div className="flex-1 min-w-[200px]">
                <Select value={selectedAluno} onValueChange={setSelectedAluno}>
                  <SelectTrigger className="w-full md:w-72">
                    <SelectValue placeholder="Filtrar por aluno" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os alunos</SelectItem>
                    {alunos.map((aluno) => (
                      <SelectItem key={aluno.id} value={aluno.id}>
                        {aluno.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {selectedAluno !== "all" && (
                <Button
                  variant="outline"
                  onClick={() => setSelectedAluno("all")}
                  className="border-primary/30 hover:bg-primary/10"
                >
                  Limpar Filtro
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Workouts List */}
        <div className="space-y-4">
          {filteredWorkouts.length > 0 ? (
            filteredWorkouts.map((workout) => (
              <Card key={workout.id} className="card-fitness hover-glow">
                <CardContent className="p-5 sm:p-6">
                  <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 items-center">
                    {/* Workout Info */}
                    <div className="lg:col-span-2 space-y-2">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-primary/15 rounded-xl shrink-0">
                          <Dumbbell className="h-5 w-5 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <button
                            type="button"
                            onClick={() => navigate(`/students/${workout.aluno_id}`)}
                            className="font-bold text-foreground hover:text-primary transition-colors text-left truncate block max-w-full"
                          >
                            {workout.aluno?.nome || "Aluno não encontrado"}
                          </button>
                          <p className="text-sm text-muted-foreground">
                            {workout.tipo_treino || "Treino sem categoria"}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-semibold text-primary metric-number">
                            {formatDateDisplay(workout.data_treino)}
                          </p>
                        </div>
                      </div>

                      {workout.observacoes && (
                        <p className="text-xs text-muted-foreground italic line-clamp-2">
                          &ldquo;{workout.observacoes}&rdquo;
                        </p>
                      )}
                    </div>

                    {/* Stats */}
                    <div className="grid grid-cols-3 gap-4 text-center metric-number">
                      <div>
                        <div className="text-lg font-bold text-primary">
                          {workout.total_exercicios}
                        </div>
                        <div className="text-xs text-muted-foreground">Exercícios</div>
                      </div>
                      <div>
                        <div className="text-lg font-bold text-primary">
                          {workout.total_series}
                        </div>
                        <div className="text-xs text-muted-foreground">Séries</div>
                      </div>
                      <div>
                        <div className="text-lg font-bold text-primary">
                          {Number(workout.volume_total).toFixed(1)}
                        </div>
                        <div className="text-xs text-muted-foreground">Volume (kg)</div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        title="Repetir este treino para hoje"
                        onClick={() => handleRepeatClick(workout)}
                        className="border-border hover:bg-muted"
                      >
                        <Copy className="h-4 w-4 mr-1.5" />
                        Repetir
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        title="Editar treino no Parser"
                        onClick={() => handleEditClick(workout)}
                        className="text-primary border-primary/30 hover:bg-primary/10"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        title="Excluir treino"
                        onClick={() => handleDeleteClick(workout)}
                        className="text-destructive border-destructive/30 hover:bg-destructive hover:text-destructive-foreground"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Exercises Preview */}
                  {workout.exercises && workout.exercises.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-border/70">
                      <div className="flex flex-wrap gap-2">
                        {workout.exercises.slice(0, 4).map((exercise) => (
                          <Badge key={exercise.id} variant="outline" className="text-xs">
                            {exercise.nome}
                          </Badge>
                        ))}
                        {workout.exercises.length > 4 && (
                          <Badge variant="outline" className="text-xs">
                            +{workout.exercises.length - 4} mais
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          ) : (
            <Card className="card-fitness">
              <CardContent className="text-center py-12">
                <Calendar className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                <h3 className="text-lg font-medium text-foreground mb-2">
                  Nenhum treino encontrado
                </h3>
                <p className="text-muted-foreground">
                  {selectedAluno && selectedAluno !== "all"
                    ? "Este aluno ainda não possui treinos registrados."
                    : "Ainda não há treinos registrados no sistema."}
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Delete Confirmation Dialog */}
        <ConfirmDialog
          open={deleteDialogOpen}
          onClose={() => setDeleteDialogOpen(false)}
          onConfirm={handleDeleteConfirm}
          title="Excluir Treino"
          description={`Tem certeza que deseja excluir o treino de ${workoutToDelete?.aluno?.nome} do dia ${workoutToDelete ? formatDateDisplay(workoutToDelete.data_treino) : ""}?`}
          confirmText="Excluir"
          cancelText="Cancelar"
          isLoading={isDeleting}
          variant="destructive"
        />
      </div>
    </div>
  );
};

export default WorkoutHistory;
