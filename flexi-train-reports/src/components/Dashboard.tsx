import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid
} from "recharts";
import {
  Users,
  Dumbbell,
  TrendingUp,
  Calendar,
  Plus,
  Activity,
  Target,
  Award,
  BarChart3,
  Timer,
  Sparkles,
  ArrowUpRight
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { getWorkouts } from "@/services/apiWorkouts";
import { useNavigate } from "react-router-dom";
import { formatDateDisplay, safeAvatarSrc } from "@/lib/utils";
import { buildWeeklyVolumeSeries } from "@/lib/weeklyVolume";
import { useMetrics } from "@/hooks/useMetrics";
import { useChartTheme } from "@/hooks/useChartTheme";
import { ModernChartTooltip } from "@/components/charts/ChartTheme";

interface RecentActivity {
  id: string;
  studentName: string;
  studentPhoto?: string | null;
  workoutType: string;
  date: string;
  volume: number;
  exercises: number;
}

const Dashboard = () => {
  const navigate = useNavigate();
  const { tokens: chartTokens } = useChartTheme();

  // Use unified metrics hook
  const { 
    totalStudents, 
    activeStudents, 
    weeklyWorkouts, 
    monthlyGrowth, 
    totalVolume,
    totalVolumeThisWeek,
    totalExercises,
    avgWorkoutDuration,
    loading 
  } = useMetrics();

  // Fetch workouts separately just for the list and chart (could be optimized further)
  const { data: workouts = [] } = useQuery({
    queryKey: ['workouts'],
    queryFn: getWorkouts,
  });

  const weeklyVolumeData = useMemo(() => buildWeeklyVolumeSeries(workouts), [workouts]);

  const recentActivities: RecentActivity[] = workouts
    .slice(0, 5)
    .map(workout => ({
      id: workout.id,
      studentName: workout.aluno?.nome || 'Aluno desconhecido',
      studentPhoto: workout.aluno?.foto_url,
      workoutType: workout.tipo_treino || 'Treino personalizado',
      date: formatDateDisplay(workout.data_treino),
      volume: Math.round(workout.volume_total || 0),
      exercises: workout.total_exercicios || 0
    }));

  const motivationalQuotes = [
    "A disciplina é a ponte entre objetivos e conquistas!",
    "Cada repetição é um passo mais próximo do seu melhor!",
    "O sucesso é a soma de pequenos esforços repetidos dia após dia!",
    "Transforme seus limites em conquistas!",
    "A única pessoa que você deve tentar ser melhor é quem você era ontem!"
  ];

  const [dailyQuote] = useState(
    motivationalQuotes[Math.floor(Math.random() * motivationalQuotes.length)]
  );

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  };

  const handleQuickAction = (action: string, route: string) => {
    toast({
      title: "Redirecionando",
      description: `Abrindo ${action}...`,
    });
    navigate(route);
  };

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-subtle-gradient p-4 sm:p-6 animate-fade-in">
      <div className="max-w-7xl mx-auto space-y-6 sm:space-y-8">
        {/* Hero / Header */}
        <div className="flex flex-col gap-4 rounded-2xl border border-border/75 bg-card/85 p-5 sm:p-6 shadow-card lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Painel do Personal Trainer</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Bem-vindo ao <span className="text-gradient">FitTracker Pro</span>
            </h1>
            <p className="text-sm text-muted-foreground italic max-w-2xl">
              &ldquo;{dailyQuote}&rdquo;
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="outline"
              onClick={() => handleQuickAction('sessão ao vivo', '/session')}
              className="rounded-xl border-border/80 bg-background/60 hover:bg-muted"
            >
              <Timer className="mr-2 h-4 w-4 text-primary" />
              Sessão ao Vivo
            </Button>
            <Button
              onClick={() => handleQuickAction('parser de treino', '/parser')}
              className="btn-fitness px-5 py-2.5"
            >
              <Plus className="mr-2 h-4 w-4" />
              Novo Treino
            </Button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          <Card className="card-fitness hover-glow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Alunos Ativos
              </CardTitle>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/12 text-primary">
                <Users className="h-4 w-4" />
              </span>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-foreground metric-number">
                {loading ? "..." : activeStudents}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Total de {totalStudents} cadastrados
              </p>
            </CardContent>
          </Card>

          <Card className="card-fitness hover-glow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Volume Esta Semana (kg)
              </CardTitle>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/12 text-sky-600 dark:text-sky-400">
                <Target className="h-4 w-4" />
              </span>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-foreground metric-number">
                {loading ? "..." : totalVolumeThisWeek.toLocaleString('pt-BR')}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {weeklyWorkouts} treinos realizados
              </p>
            </CardContent>
          </Card>

          <Card className="card-fitness hover-glow sm:col-span-2 lg:col-span-1">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Progresso Mensal
              </CardTitle>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                <TrendingUp className="h-4 w-4" />
              </span>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-foreground metric-number">
                {loading ? "..." : (monthlyGrowth > 0 ? `+${monthlyGrowth}%` : `${monthlyGrowth}%`)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Em relação à semana anterior
              </p>
            </CardContent>
          </Card>
        </div>
        
        {/* Performance Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="card-fitness lg:col-span-2">
            <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <BarChart3 className="h-5 w-5 text-primary" />
                  Performance Semanal
                </CardTitle>
                <CardDescription>
                  Volume total movimentado (kg) ao longo dos últimos dias
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="pt-2">
              <div className="h-[260px] w-full mb-6">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyVolumeData} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
                    <defs>
                      <linearGradient id="dashboardVolumeGradient" x1="0" y1="0" x2="0" y2="1">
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
                      dataKey="name"
                      stroke={chartTokens.axisTickColor}
                      tick={{ fill: chartTokens.axisTickColor, fontSize: 12 }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      stroke={chartTokens.axisTickColor}
                      tick={{ fill: chartTokens.axisTickColor, fontSize: 12 }}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(value) => value >= 1000 ? `${(value / 1000).toFixed(0)}k` : String(value)}
                    />
                    <Tooltip
                      cursor={{ fill: chartTokens.cursorFill }}
                      content={
                        <ModernChartTooltip
                          valueFormatter={(value) =>
                            `${Number(value).toLocaleString('pt-BR')} kg`
                          }
                        />
                      }
                    />
                    <Bar
                      dataKey="volume"
                      name="Volume"
                      fill="url(#dashboardVolumeGradient)"
                      radius={[8, 8, 0, 0]}
                      maxBarSize={46}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="text-center p-3.5 bg-muted/45 border border-border/60 rounded-xl">
                  <div className="text-2xl font-bold text-primary metric-number">{totalStudents}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">Alunos</div>
                </div>
                <div className="text-center p-3.5 bg-muted/45 border border-border/60 rounded-xl">
                  <div className="text-2xl font-bold text-primary metric-number">{workouts.length}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">Treinos</div>
                </div>
                <div className="text-center p-3.5 bg-muted/45 border border-border/60 rounded-xl">
                  <div className="text-2xl font-bold text-primary metric-number">{totalExercises}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">Exercícios</div>
                </div>
                <div className="text-center p-3.5 bg-muted/45 border border-border/60 rounded-xl">
                  <div className="text-2xl font-bold text-primary metric-number">
                    {Math.round(totalVolume / 1000)}k
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">Total (kg)</div>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="card-fitness">
            <CardHeader>
              <CardTitle className="text-center">Status dos Alunos</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Ativos</span>
                  <span className="font-bold text-success">{activeStudents}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Inativos</span>
                  <span className="font-bold text-muted-foreground">
                    {totalStudents - activeStudents}
                  </span>
                </div>
                <div className="w-full bg-secondary h-2 rounded-full">
                  <div 
                    className="bg-primary h-2 rounded-full transition-all"
                    style={{ 
                      width: `${totalStudents > 0 ? (activeStudents / totalStudents) * 100 : 0}%` 
                    }}
                  />
                </div>
                <p className="text-xs text-center text-muted-foreground">
                  {totalStudents > 0 
                    ? Math.round((activeStudents / totalStudents) * 100)
                    : 0}% de taxa de atividade
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card className="card-fitness">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Activity className="h-5 w-5 text-primary" />
              Ações Rápidas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                type="button"
                onClick={() => handleQuickAction('cadastro de aluno', '/students')}
                className="group flex items-center justify-between rounded-xl border border-border/75 bg-muted/35 p-4 text-left transition-all hover:border-primary/40 hover:bg-primary/5"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
                    <Plus className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="font-semibold text-foreground">Novo Aluno</div>
                    <div className="text-xs text-muted-foreground">Cadastrar e gerenciar</div>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary" />
              </button>

              <button
                type="button"
                onClick={() => handleQuickAction('parser de treino', '/parser')}
                className="group flex items-center justify-between rounded-xl border border-border/75 bg-muted/35 p-4 text-left transition-all hover:border-primary/40 hover:bg-primary/5"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400">
                    <Dumbbell className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="font-semibold text-foreground">Parser de Treino</div>
                    <div className="text-xs text-muted-foreground">Estruturar e calcular carga</div>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary" />
              </button>

              <button
                type="button"
                onClick={() => handleQuickAction('histórico de treinos', '/workouts')}
                className="group flex items-center justify-between rounded-xl border border-border/75 bg-muted/35 p-4 text-left transition-all hover:border-primary/40 hover:bg-primary/5"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                    <Award className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="font-semibold text-foreground">Ver Histórico</div>
                    <div className="text-xs text-muted-foreground">Sessões e edições salvas</div>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary" />
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Recent Activities */}
        <Card className="card-fitness">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" />
              Atividades Recentes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {loading ? (
                <div className="text-center py-8 text-muted-foreground">
                  Carregando atividades...
                </div>
              ) : recentActivities.length > 0 ? (
                recentActivities.map((activity) => (
                  <div 
                    key={activity.id}
                    className="flex items-center justify-between p-4 bg-secondary/20 rounded-lg hover:bg-secondary/30 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10 border border-primary/20">
                        <AvatarImage src={safeAvatarSrc(activity.studentPhoto)} />
                        <AvatarFallback className="bg-primary/10 text-primary text-xs">
                          {getInitials(activity.studentName)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="space-y-1">
                        <h4 className="font-medium text-foreground truncate w-[140px] md:w-auto" title={activity.studentName}>
                          {activity.studentName}
                        </h4>
                        <p className="text-sm text-muted-foreground">{activity.workoutType}</p>
                        <p className="text-xs text-muted-foreground md:hidden">{activity.date}</p>
                        <p className="text-xs text-primary md:hidden">{activity.exercises} exercícios</p>
                      </div>
                    </div>
                    
                    <div className="text-right hidden md:block">
                      <p className="text-xs text-muted-foreground mb-1">{activity.date}</p>
                      <p className="font-bold text-primary">{activity.volume} kg</p>
                      <p className="text-xs text-muted-foreground">{activity.exercises} exercícios</p>
                    </div>

                    <div className="text-right md:hidden">
                       <p className="font-bold text-primary">{activity.volume} kg</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Dumbbell className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Nenhum treino registrado ainda</p>
                  <Button 
                    variant="outline" 
                    className="mt-4"
                    onClick={() => navigate('/parser')}
                  >
                    Adicionar primeiro treino
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
