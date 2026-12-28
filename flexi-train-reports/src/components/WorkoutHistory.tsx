import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  Calendar,
  Copy,
  Dumbbell,
  Edit,
  Eye,
  Filter,
  Gauge,
  Search,
  Timer,
  Trash2,
  X,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import {
  DEFAULT_HISTORY_FILTERS,
  extractWorkoutTypes,
  filterWorkouts,
  hasActiveHistoryFilters,
  isHistoryDateRangeInvalid,
  toNormalizedSessionFromWorkout,
  type HistoryFilterState,
  type HistoryPeriodPreset,
} from "@/lib/historyFiltering";
import { invalidateTrainingQueries } from "@/lib/queryInvalidation";
import { parseSessionTelemetry } from "@/lib/studentAnalytics";
import { isStudentCheckinWorkout } from "@/lib/studentCheckin";
import { formatLocalIsoDate } from "@/lib/weeklyVolume";
import { formatDateDisplay } from "@/lib/utils";
import { formatKg } from "@/lib/numberFormat";
import SessionDetailDrawer from "./student-analytics/SessionDetailDrawer";
import ConfirmDialog from "./ConfirmDialog";

const WorkoutHistory = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState<HistoryFilterState>(DEFAULT_HISTORY_FILTERS);
  const [selectedWorkout, setSelectedWorkout] = useState<WorkoutWithDetails | null>(null);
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

  const workoutTypes = useMemo(() => extractWorkoutTypes(workouts), [workouts]);
  const isInvalidDateRange = isHistoryDateRangeInvalid(filters);
  const hasFilters = hasActiveHistoryFilters(filters);

  const alunosById = useMemo(
    () => new Map(alunos.map((aluno) => [aluno.id, aluno])),
    [alunos],
  );

  const filteredWorkouts = useMemo(
    () => filterWorkouts(workouts, filters),
    [workouts, filters],
  );

  const historyStats = useMemo(
    () => computeHistoryStats(filteredWorkouts),
    [filteredWorkouts],
  );

  const selectedSession = useMemo(
    () => (selectedWorkout ? toNormalizedSessionFromWorkout(selectedWorkout) : null),
    [selectedWorkout],
  );

  const selectedStudent = selectedWorkout
    ? alunosById.get(selectedWorkout.aluno_id) ?? null
    : null;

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

  const handleLoadInLiveSession = (workout: WorkoutWithDetails) => {
    navigate("/session", {
      state: { loadWorkout: workout },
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
            Pesquise, filtre, inspecione detalhes ou carregue sessões diretamente na Sessão ao Vivo.
          </p>
        </div>

        {/* Stats Cards (refletem exatamente o filtro atual) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          <Card className="card-fitness">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total de Treinos {hasFilters ? "(Filtrado)" : ""}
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
                {formatKg(historyStats.totalVolume, { suffix: false })}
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
          <CardContent className="pt-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Filter className="h-4 w-4 text-primary" />
                Filtros de Busca
              </div>
              {hasFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setFilters(DEFAULT_HISTORY_FILTERS)}
                  className="text-xs h-8"
                >
                  <X className="h-3.5 w-3.5 mr-1" />
                  Limpar filtros
                </Button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="relative">
                <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={filters.searchQuery}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, searchQuery: e.target.value }))
                  }
                  placeholder="Buscar exercício, aluno, tipo..."
                  className="pl-9"
                />
              </div>

              <Select
                value={filters.alunoId}
                onValueChange={(value) =>
                  setFilters((prev) => ({ ...prev, alunoId: value }))
                }
              >
                <SelectTrigger>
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

              <Select
                value={filters.periodPreset}
                onValueChange={(value) =>
                  setFilters((prev) => ({
                    ...prev,
                    periodPreset: value as HistoryPeriodPreset,
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Período" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todo o histórico</SelectItem>
                  <SelectItem value="7d">Últimos 7 dias</SelectItem>
                  <SelectItem value="30d">Últimos 30 dias</SelectItem>
                  <SelectItem value="90d">Últimos 90 dias</SelectItem>
                  <SelectItem value="custom">Período personalizado</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={filters.tipoTreino}
                onValueChange={(value) =>
                  setFilters((prev) => ({ ...prev, tipoTreino: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Tipo de treino" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os tipos</SelectItem>
                  {workoutTypes.map((tipo) => (
                    <SelectItem key={tipo} value={tipo}>
                      {tipo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {filters.periodPreset === "custom" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="space-y-1">
                  <Label htmlFor="history-start-date" className="text-xs text-muted-foreground">
                    Data inicial
                  </Label>
                  <Input
                    id="history-start-date"
                    type="date"
                    value={filters.customStartDate}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, customStartDate: e.target.value }))
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="history-end-date" className="text-xs text-muted-foreground">
                    Data final
                  </Label>
                  <Input
                    id="history-end-date"
                    type="date"
                    value={filters.customEndDate}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, customEndDate: e.target.value }))
                    }
                  />
                </div>
              </div>
            )}

            {isInvalidDateRange && (
              <Alert variant="destructive" className="py-2.5">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription className="text-xs">
                  A data inicial não pode ser maior que a data final. Ajuste o intervalo personalizado.
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* Workouts List */}
        <div className="space-y-4">
          {filteredWorkouts.length > 0 ? (
            filteredWorkouts.map((workout) => {
              const telemetry = parseSessionTelemetry(workout.observacoes);
              return (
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
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm text-muted-foreground">
                                {workout.tipo_treino || "Treino sem categoria"}
                              </p>
                              {isStudentCheckinWorkout(workout.observacoes) && (
                                <Badge
                                  variant="outline"
                                  className="text-[11px] border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                                >
                                  Check-in do Aluno
                                </Badge>
                              )}
                              {telemetry.hasRpe && telemetry.rpe !== null && (
                                <Badge
                                  variant="outline"
                                  className="text-[11px] border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                                >
                                  <Gauge className="h-3 w-3 mr-1" />
                                  PSE {telemetry.rpe}/10
                                </Badge>
                              )}
                            </div>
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
                            {formatKg(Number(workout.volume_total), { suffix: false })}
                          </div>
                          <div className="text-xs text-muted-foreground">Volume (kg)</div>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          title="Ver detalhes da sessão"
                          onClick={() => setSelectedWorkout(workout)}
                          className="border-border hover:bg-muted"
                        >
                          <Eye className="h-4 w-4 mr-1.5" />
                          Detalhes
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          title="Carregar na Sessão ao Vivo"
                          onClick={() => handleLoadInLiveSession(workout)}
                          className="border-primary/30 text-primary hover:bg-primary/10"
                        >
                          <Timer className="h-4 w-4 mr-1.5" />
                          Ao Vivo
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          title="Repetir este treino no Parser"
                          onClick={() => handleRepeatClick(workout)}
                          className="border-border hover:bg-muted"
                        >
                          <Copy className="h-4 w-4" />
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
              );
            })
          ) : (
            <Card className="card-fitness">
              <CardContent className="text-center py-12 space-y-3">
                <Calendar className="h-12 w-12 mx-auto text-muted-foreground opacity-50" />
                <h3 className="text-lg font-medium text-foreground">
                  Nenhum treino encontrado
                </h3>
                <p className="text-muted-foreground text-sm">
                  {isInvalidDateRange
                    ? "Corrija o intervalo de datas selecionado."
                    : hasFilters
                      ? "Nenhum treino corresponde aos filtros aplicados."
                      : "Ainda não há treinos registrados no sistema."}
                </p>
                {hasFilters && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setFilters(DEFAULT_HISTORY_FILTERS)}
                  >
                    Limpar filtros
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Detail Drawer */}
        <SessionDetailDrawer
          session={selectedSession}
          originalWorkout={selectedWorkout}
          student={selectedStudent}
          open={Boolean(selectedWorkout)}
          onClose={() => setSelectedWorkout(null)}
          onRepeatWorkout={handleRepeatClick}
          onLoadInLiveSession={handleLoadInLiveSession}
        />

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
