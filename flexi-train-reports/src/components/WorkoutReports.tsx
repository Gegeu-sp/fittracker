import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowUpRight,
  Award,
  BarChart3,
  Calendar,
  Download,
  PieChart,
  Printer,
  Target,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ModernChartTooltip } from "@/components/charts/ChartTheme";
import { useChartTheme } from "@/hooks/useChartTheme";
import { useTrainerProfile } from "@/hooks/useTrainerProfile";
import { buildReportsCsv, triggerCsvDownload } from "@/lib/monthlyReportExport";
import { formatDecimalPtBr, formatKg } from "@/lib/numberFormat";
import { formatTrainerSignatureLine } from "@/lib/trainerProfile";
import { toast } from "@/hooks/use-toast";
import { computeReportsSummary } from "@/lib/dashboardMetrics";
import { formatDateDisplay } from "@/lib/utils";
import { getWorkouts } from "@/services/apiWorkouts";
import { getAlunos } from "@/services/apiAlunos";

const WorkoutReports = () => {
  const navigate = useNavigate();
  const { tokens: chartTokens } = useChartTheme();
  const { profile } = useTrainerProfile();
  const trainerSignature = useMemo(() => formatTrainerSignatureLine(profile), [profile]);
  const [selectedPeriod, setSelectedPeriod] = useState("30");
  const [selectedAluno, setSelectedAluno] = useState("all");

  const {
    data: workouts = [],
    isLoading: isLoadingWorkouts,
    isError: isWorkoutsError,
  } = useQuery({
    queryKey: ["workouts"],
    queryFn: getWorkouts,
  });

  const {
    data: alunos = [],
    isLoading: isLoadingAlunos,
    isError: isAlunosError,
  } = useQuery({
    queryKey: ["students"],
    queryFn: getAlunos,
  });

  useEffect(() => {
    if (isWorkoutsError || isAlunosError) {
      toast({
        title: "Erro",
        description: "Não foi possível carregar os dados dos relatórios.",
        variant: "destructive",
      });
    }
  }, [isWorkoutsError, isAlunosError]);

  const summary = useMemo(
    () =>
      computeReportsSummary(
        alunos,
        workouts,
        Number(selectedPeriod),
        undefined,
        selectedAluno,
      ),
    [alunos, workouts, selectedPeriod, selectedAluno],
  );

  const filteredPeriodWorkouts = useMemo(() => {
    return workouts.filter((w) => {
      if (selectedAluno !== "all" && w.aluno_id !== selectedAluno) return false;
      const d = (w.data_treino || "").split("T")[0];
      return d >= summary.startDate && d <= summary.endDate;
    });
  }, [workouts, selectedAluno, summary.startDate, summary.endDate]);

  const selectedAlunoName = useMemo(() => {
    if (selectedAluno === "all") return null;
    return alunos.find((a) => a.id === selectedAluno)?.nome ?? null;
  }, [alunos, selectedAluno]);

  const handleExportCsv = () => {
    if (filteredPeriodWorkouts.length === 0) {
      toast({
        title: "Sem dados para exportar",
        description: "Nenhum treino corresponde aos filtros selecionados.",
      });
      return;
    }

    const csv = buildReportsCsv(filteredPeriodWorkouts);
    const suffix = selectedAlunoName
      ? selectedAlunoName.replace(/\s+/g, "_")
      : "todos";
    triggerCsvDownload(
      csv,
      `relatorio_fittracker_${suffix}_${summary.startDate}_a_${summary.endDate}.csv`,
    );
    toast({
      title: "CSV exportado",
      description: `${filteredPeriodWorkouts.length} sessão(ões) exportada(s) em formato compatível com Excel.`,
    });
  };

  if (isLoadingWorkouts || isLoadingAlunos) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] bg-subtle-gradient p-4 sm:p-6">
        <div className="max-w-7xl mx-auto text-center py-12">
          <Activity className="h-12 w-12 mx-auto animate-spin mb-4 text-primary" />
          <p className="text-muted-foreground">Carregando relatórios...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-subtle-gradient p-4 sm:p-6 print-report-page">
      <div className="max-w-7xl mx-auto space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary no-print">
                <BarChart3 className="h-5 w-5" />
              </span>
              Relatórios de Performance
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground metric-number">
              Consolidação operacional no fuso local ({formatDateDisplay(summary.startDate)} até{" "}
              {formatDateDisplay(summary.endDate)})
              {selectedAlunoName ? ` • Aluno: ${selectedAlunoName}` : ""}.
            </p>
            {trainerSignature && (
              <p className="hidden print:block text-xs font-medium text-slate-600">
                {trainerSignature}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 no-print">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              disabled={filteredPeriodWorkouts.length === 0}
            >
              <Download className="mr-1.5 h-4 w-4 text-primary" />
              Exportar CSV
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => window.print()}
            >
              <Printer className="mr-1.5 h-4 w-4 text-primary" />
              Imprimir / PDF
            </Button>
          </div>
        </div>

        {/* Period & Student Filter */}
        <Card className="card-fitness no-print">
          <CardContent className="pt-6">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-primary shrink-0" />
                <span className="text-sm font-medium">Período:</span>
                <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                  <SelectTrigger className="w-44">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="7">Últimos 7 dias</SelectItem>
                    <SelectItem value="30">Últimos 30 dias</SelectItem>
                    <SelectItem value="90">Últimos 90 dias</SelectItem>
                    <SelectItem value="365">Último ano</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-primary shrink-0" />
                <span className="text-sm font-medium">Aluno:</span>
                <Select value={selectedAluno} onValueChange={setSelectedAluno}>
                  <SelectTrigger className="w-56">
                    <SelectValue placeholder="Todos os alunos" />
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
            </div>
          </CardContent>
        </Card>

        {/* Main Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <Card className="card-fitness">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Target className="h-4 w-4 text-primary" />
                Total de Sessões
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-primary metric-number">
                {summary.totalWorkouts}
              </div>
              <p className="text-xs text-muted-foreground mt-1 metric-number">
                Média de {formatDecimalPtBr(summary.avgSessionsPerWeek, 1)} aulas/sem
              </p>
            </CardContent>
          </Card>

          <Card className="card-fitness">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" />
                Alunos que Treinaram
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-primary metric-number">
                {summary.studentsTrainedCount}
              </div>
              <p className="text-xs text-muted-foreground mt-1 metric-number">
                de {summary.totalRegisteredStudents} cadastrados
              </p>
            </CardContent>
          </Card>

          <Card className="card-fitness">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Activity className="h-4 w-4 text-primary" />
                Exercícios Prescritos
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-primary metric-number">
                {summary.totalExercises}
              </div>
              <p className="text-xs text-muted-foreground mt-1 metric-number">
                {summary.totalSets} séries executadas
              </p>
            </CardContent>
          </Card>

          <Card className="card-fitness">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-primary" />
                Semanas com Registro
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-primary metric-number">
                {summary.weeklySessionsSeries.length}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                nos últimos {selectedPeriod} dias
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Weekly Trend Chart */}
        <Card className="card-fitness">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <TrendingUp className="h-5 w-5 text-primary" />
              Tendência Semanal de Aulas Realizadas
            </CardTitle>
            <CardDescription>
              Evolução real de sessões aplicadas por semana e alunos atendidos no período selecionado.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {summary.weeklySessionsSeries.length > 0 ? (
              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={summary.weeklySessionsSeries}
                    margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="reportsWeeklyGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={chartTokens.primary} stopOpacity={0.95} />
                        <stop offset="100%" stopColor={chartTokens.primary} stopOpacity={0.35} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={chartTokens.gridStroke}
                      vertical={false}
                    />
                    <XAxis
                      dataKey="weekLabel"
                      stroke={chartTokens.axisTickColor}
                      tick={{ fill: chartTokens.axisTickColor, fontSize: 12 }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      stroke={chartTokens.axisTickColor}
                      tick={{ fill: chartTokens.axisTickColor, fontSize: 12 }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: chartTokens.cursorFill }}
                      content={
                        <ModernChartTooltip
                          labelFormatter={(label, payload) => {
                            const row = payload[0]?.payload;
                            if (!row) return `Semana ${String(label)}`;
                            return `Semana de ${String(row.weekLabel ?? label)} (${Number(row.uniqueStudents ?? 0)} aluno(s))`;
                          }}
                          valueFormatter={(value) => {
                            const count = Number(value);
                            return `${count} ${count === 1 ? "aula" : "aulas"}`;
                          }}
                        />
                      }
                    />
                    <Bar
                      dataKey="sessions"
                      name="Sessões"
                      fill="url(#reportsWeeklyGrad)"
                      radius={[8, 8, 0, 0]}
                      maxBarSize={48}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="text-center py-10 text-muted-foreground">
                <BarChart3 className="h-10 w-10 mx-auto mb-3 opacity-50" />
                <p className="text-sm">
                  Nenhuma sessão registrada nos últimos {selectedPeriod} dias.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Rankings */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="card-fitness">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Award className="h-5 w-5 text-primary" />
                Alunos Mais Assíduos no Período
              </CardTitle>
              <CardDescription>
                Clique em um aluno para abrir sua análise individual completa.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {summary.topActiveStudents.length > 0 ? (
                summary.topActiveStudents.slice(0, 6).map((student, index) => (
                  <button
                    key={student.id}
                    type="button"
                    onClick={() => navigate(`/students/${student.id}`)}
                    className="w-full text-left flex items-center justify-between p-3 bg-muted/40 border border-border/60 rounded-xl hover:border-primary/40 hover:bg-muted/70 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/15 text-primary font-bold text-sm shrink-0 metric-number">
                        {index + 1}
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-foreground truncate">
                          {student.nome}
                        </p>
                        <p className="text-xs text-muted-foreground metric-number">
                          {student.workoutCount}{" "}
                          {student.workoutCount === 1 ? "treino" : "treinos"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right metric-number">
                        <p className="text-sm font-semibold text-primary">
                          {formatKg(student.totalVolume)}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          volume individual
                        </p>
                      </div>
                      <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </button>
                ))
              ) : (
                <p className="text-sm text-muted-foreground text-center py-8">
                  Nenhum aluno com treinos neste período.
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="card-fitness">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <PieChart className="h-5 w-5 text-primary" />
                Exercícios Mais Prescritos
              </CardTitle>
              <CardDescription>
                Consolidado ignorando diferenças de maiúsculas e espaços extras.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {summary.topExercises.length > 0 ? (
                summary.topExercises.map((exercise, index) => (
                  <div
                    key={exercise.name}
                    className="flex items-center justify-between p-3 bg-muted/40 border border-border/60 rounded-xl"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/15 text-primary font-bold text-sm shrink-0 metric-number">
                        {index + 1}
                      </div>
                      <p className="font-medium text-foreground truncate">
                        {exercise.name}
                      </p>
                    </div>
                    <Badge
                      variant="outline"
                      className="bg-primary/10 text-primary border-primary/30 metric-number shrink-0"
                    >
                      {exercise.count}x
                    </Badge>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground text-center py-8">
                  Nenhum exercício prescrito neste período.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default WorkoutReports;
