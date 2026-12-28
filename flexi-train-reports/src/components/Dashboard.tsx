import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { formatDecimalPtBr, formatKg } from "@/lib/numberFormat";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Calendar,
  CheckCircle2,
  Clock,
  Dumbbell,
  Plus,
  ShieldAlert,
  Sparkles,
  Timer,
  TrendingUp,
  UserCheck,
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ModernChartTooltip } from "@/components/charts/ChartTheme";
import TodayScheduleCard from "@/components/schedule/TodayScheduleCard";
import { useAuth } from "@/hooks/useAuth";
import { useChartTheme } from "@/hooks/useChartTheme";
import { useMetrics } from "@/hooks/useMetrics";
import { extractSessionDurationMinutes } from "@/lib/dashboardMetrics";
import { isStudentCheckinWorkout } from "@/lib/studentCheckin";
import { formatDateDisplay, safeAvatarSrc } from "@/lib/utils";
import { getWorkouts } from "@/services/apiWorkouts";

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .substring(0, 2);
}

function getAcwrBadgeClass(key: string): string {
  switch (key) {
    case "low":
      return "border-sky-500/40 bg-sky-500/15 text-sky-700 dark:text-sky-300";
    case "ideal":
      return "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
    case "warn":
      return "border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300";
    case "risk":
      return "border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-300";
    default:
      return "border-border bg-muted text-muted-foreground";
  }
}

function getStatusBadgeClass(status: string): string {
  switch (status) {
    case "ativo":
      return "border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
    case "pausado":
      return "border-amber-500/35 bg-amber-500/15 text-amber-700 dark:text-amber-300";
    default:
      return "border-rose-500/35 bg-rose-500/15 text-rose-700 dark:text-rose-300";
  }
}

const Dashboard = () => {
  const navigate = useNavigate();
  const { identity } = useAuth();
  const { tokens: chartTokens } = useChartTheme();
  const {
    overview,
    totalStudents,
    activeStudents,
    pausedStudents,
    inactiveStudents,
    sessionsLast7Days,
    sessionsDelta7d,
    engagedActiveStudents7d,
    adherenceRate7d,
    attentionStudentCount,
    loading,
  } = useMetrics();

  const { data: workouts = [] } = useQuery({
    queryKey: ["workouts"],
    queryFn: getWorkouts,
  });

  const recentSessions = useMemo(
    () =>
      workouts.slice(0, 6).map((workout) => ({
        id: workout.id,
        alunoId: workout.aluno_id,
        studentName: workout.aluno?.nome || "Aluno",
        studentPhoto: workout.aluno?.foto_url,
        workoutType: workout.tipo_treino || "Treino personalizado",
        date: formatDateDisplay(workout.data_treino),
        volume: Math.round(workout.volume_total || 0),
        exercises: workout.total_exercicios || 0,
        durationMin: extractSessionDurationMinutes(workout.observacoes),
        isStudentCheckin: isStudentCheckinWorkout(workout.observacoes),
      })),
    [workouts],
  );

  const todayFormatted = useMemo(
    () =>
      new Date().toLocaleDateString("pt-BR", {
        weekday: "long",
        day: "2-digit",
        month: "long",
      }),
    [],
  );

  const firstName = identity?.displayName?.split(" ")[0] || "Professor";
  const sessionsDeltaLabel =
    sessionsDelta7d > 0
      ? `+${sessionsDelta7d} vs 7d anteriores`
      : sessionsDelta7d < 0
        ? `${sessionsDelta7d} vs 7d anteriores`
        : "Igual aos 7d anteriores";

  const activePct = totalStudents > 0 ? (activeStudents / totalStudents) * 100 : 0;
  const pausedPct = totalStudents > 0 ? (pausedStudents / totalStudents) * 100 : 0;
  const inactivePct = totalStudents > 0 ? (inactiveStudents / totalStudents) * 100 : 0;

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-subtle-gradient p-4 sm:p-6 animate-fade-in">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Hero Operacional */}
        <div className="flex flex-col gap-4 rounded-2xl border border-border/75 bg-card/85 p-5 sm:p-6 shadow-card lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary capitalize">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{todayFormatted}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Olá, <span className="text-gradient">{firstName}</span>
            </h1>
            <p className="text-sm text-muted-foreground">
              Acompanhe adesão da carteira, ritmo de atendimentos e alertas individuais de retenção e carga.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="outline"
              onClick={() => navigate("/students", { state: { openNewStudent: true } })}
              className="rounded-xl border-border/80 bg-background/60 hover:bg-muted"
            >
              <Plus className="mr-2 h-4 w-4 text-primary" />
              Novo Aluno
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate("/session")}
              className="rounded-xl border-border/80 bg-background/60 hover:bg-muted"
            >
              <Timer className="mr-2 h-4 w-4 text-primary" />
              Sessão ao Vivo
            </Button>
            <Button
              onClick={() => navigate("/parser")}
              className="btn-fitness px-5 py-2.5"
            >
              <Dumbbell className="mr-2 h-4 w-4" />
              Registrar Treino
            </Button>
          </div>
        </div>

        {/* Quem Treina Hoje (Agenda) */}
        <TodayScheduleCard />

        {/* 4 KPIs Operacionais */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="card-fitness hover-glow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Carteira Ativa
              </CardTitle>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/12 text-primary">
                <Users className="h-4 w-4" />
              </span>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-foreground metric-number">
                {loading ? "..." : activeStudents}
              </div>
              <p className="text-xs text-muted-foreground mt-1 metric-number">
                {pausedStudents} pausado(s) • {inactiveStudents} inativo(s)
              </p>
            </CardContent>
          </Card>

          <Card className="card-fitness hover-glow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Aulas (Últimos 7 dias)
              </CardTitle>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/12 text-sky-600 dark:text-sky-400">
                <Calendar className="h-4 w-4" />
              </span>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-foreground metric-number">
                {loading ? "..." : sessionsLast7Days}
              </div>
              <p className="text-xs text-muted-foreground mt-1 metric-number">
                {sessionsDeltaLabel}
              </p>
            </CardContent>
          </Card>

          <Card className="card-fitness hover-glow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Adesão da Carteira (7d)
              </CardTitle>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                <UserCheck className="h-4 w-4" />
              </span>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-foreground metric-number">
                {loading ? "..." : `${adherenceRate7d}%`}
              </div>
              <p className="text-xs text-muted-foreground mt-1 metric-number">
                {engagedActiveStudents7d} de {activeStudents} ativo(s) treinaram
              </p>
            </CardContent>
          </Card>

          <Card className="card-fitness hover-glow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Radar de Atenção
              </CardTitle>
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                  attentionStudentCount > 0
                    ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                    : "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
                }`}
              >
                <ShieldAlert className="h-4 w-4" />
              </span>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-foreground metric-number">
                {loading ? "..." : attentionStudentCount}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {attentionStudentCount > 0
                  ? "Aluno(s) ativo(s) exigindo ação"
                  : "Toda carteira ativa em dia"}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Gráfico Ritmo de Aulas (14d) + Radar de Atenção */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="card-fitness lg:col-span-2">
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <BarChart3 className="h-5 w-5 text-primary" />
                    Ritmo de Aulas (Últimos 14 dias)
                  </CardTitle>
                  <CardDescription>
                    Sessões realizadas por dia • os 7 dias finais fecham exatamente com o cartão acima ({sessionsLast7Days} aulas).
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-2">
              <div className="h-[270px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={overview.dailySessionsSeries}
                    margin={{ top: 10, right: 8, left: -16, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="dashboardSessionsGrad" x1="0" y1="0" x2="0" y2="1">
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
                      dataKey="shortDate"
                      stroke={chartTokens.axisTickColor}
                      tick={{ fill: chartTokens.axisTickColor, fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      stroke={chartTokens.axisTickColor}
                      tick={{ fill: chartTokens.axisTickColor, fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: chartTokens.cursorFill }}
                      content={
                        <ModernChartTooltip
                          labelFormatter={(label, payload) => {
                            const row = payload[0]?.payload;
                            if (!row) return String(label);
                            const names = Array.isArray(row.studentNames)
                              ? (row.studentNames as string[])
                              : [];
                            const studentsLabel =
                              names.length > 0 ? ` • ${names.join(", ")}` : "";
                            return `${String(row.weekday ?? "")}, ${String(row.shortDate ?? label)}${studentsLabel}`;
                          }}
                          valueFormatter={(value) => {
                            const count = Number(value);
                            return `${count} ${count === 1 ? "sessão" : "sessões"}`;
                          }}
                        />
                      }
                    />
                    <Bar
                      dataKey="sessionsCount"
                      name="Aulas"
                      fill="url(#dashboardSessionsGrad)"
                      radius={[8, 8, 0, 0]}
                      maxBarSize={38}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="card-fitness">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-lg">
                <AlertTriangle className="h-5 w-5 text-amber-500" />
                Radar de Atenção
              </CardTitle>
              <CardDescription>
                Retenção (7+ dias sem treino) e carga individual (ACWR).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {overview.attentionAlerts.length > 0 ? (
                <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
                  {overview.attentionAlerts.slice(0, 6).map((alert) => {
                    const toneBorder =
                      alert.severity === "danger"
                        ? "border-l-rose-500"
                        : alert.severity === "warn"
                          ? "border-l-amber-500"
                          : "border-l-sky-500";
                    return (
                      <div
                        key={alert.id}
                        className={`rounded-xl border border-border/75 border-l-4 ${toneBorder} bg-muted/35 p-3 space-y-2`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-foreground truncate">
                              {alert.alunoNome}
                            </p>
                            <p className="text-xs font-medium text-primary">
                              {alert.title}
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => navigate(`/students/${alert.alunoId}`)}
                            className="h-7 px-2 text-xs shrink-0"
                          >
                            Ficha
                            <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
                          </Button>
                        </div>
                        <p className="text-xs text-muted-foreground leading-snug">
                          {alert.detail}
                        </p>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/80 bg-muted/20 p-6 text-center min-h-[220px]">
                  <CheckCircle2 className="h-10 w-10 text-emerald-500 mb-2" />
                  <p className="text-sm font-medium text-foreground">
                    Carteira em dia
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Nenhum aluno ativo com ausência prolongada ou pico de carga.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Acompanhamento Individual + Distribuição da Carteira */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="card-fitness lg:col-span-2">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <TrendingUp className="h-5 w-5 text-primary" />
                    Acompanhamento Individual da Carteira
                  </CardTitle>
                  <CardDescription>
                    Frequência e zona de carga calculadas separadamente para cada aluno.
                  </CardDescription>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate("/students")}
                  className="text-xs"
                >
                  Ver todos ({totalStudents})
                  <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {overview.studentRows.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Aluno</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Último Treino</TableHead>
                        <TableHead className="text-right">Freq. (28d)</TableHead>
                        <TableHead>Carga (ACWR)</TableHead>
                        <TableHead className="text-right">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {overview.studentRows.slice(0, 8).map((row) => (
                        <TableRow
                          key={row.id}
                          className="cursor-pointer hover:bg-muted/45"
                          onClick={() => navigate(`/students/${row.id}`)}
                        >
                          <TableCell className="font-medium">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Avatar className="h-8 w-8 border border-primary/20 shrink-0">
                                <AvatarImage src={safeAvatarSrc(row.fotoUrl)} />
                                <AvatarFallback className="bg-primary/10 text-primary text-xs">
                                  {getInitials(row.nome)}
                                </AvatarFallback>
                              </Avatar>
                              <span className="truncate max-w-[160px]">{row.nome}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className={`capitalize text-xs ${getStatusBadgeClass(row.status)}`}>
                              {row.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground metric-number">
                            {row.lastWorkoutDate
                              ? `${formatDateDisplay(row.lastWorkoutDate)} (${row.daysSinceLastWorkout === 0 ? "hoje" : `há ${row.daysSinceLastWorkout}d`})`
                              : "Sem registro"}
                          </TableCell>
                          <TableCell className="text-right text-xs font-medium metric-number">
                            {formatDecimalPtBr(row.weeklyFrequency28d, 1)}x/sem
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={`text-xs metric-number ${getAcwrBadgeClass(row.acwrStatus.key)}`}
                            >
                              {row.acwrStatus.value !== null
                                ? `${formatDecimalPtBr(row.acwrStatus.value, 2)} • ${row.acwrStatus.label}`
                                : row.acwrStatus.label}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate("/session", {
                                  state: { preselectedAlunoId: row.id },
                                });
                              }}
                              className="h-7 px-2 text-xs text-primary"
                            >
                              <Timer className="mr-1 h-3.5 w-3.5" />
                              Sessão
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="h-10 w-10 mx-auto mb-3 opacity-50" />
                  <p className="text-sm">Nenhum aluno cadastrado ainda.</p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3"
                    onClick={() =>
                      navigate("/students", { state: { openNewStudent: true } })
                    }
                  >
                    Cadastrar primeiro aluno
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="card-fitness">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Activity className="h-5 w-5 text-primary" />
                Status da Carteira
              </CardTitle>
              <CardDescription>
                Distribuição real sem misturar pausados com inativos.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Ativos</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 metric-number">
                    {activeStudents}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Pausados</span>
                  <span className="font-bold text-amber-600 dark:text-amber-400 metric-number">
                    {pausedStudents}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Inativos</span>
                  <span className="font-bold text-rose-600 dark:text-rose-400 metric-number">
                    {inactiveStudents}
                  </span>
                </div>
              </div>

              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-secondary">
                <div
                  className="bg-emerald-500 transition-all"
                  style={{ width: `${activePct}%` }}
                  title={`Ativos: ${activeStudents}`}
                />
                <div
                  className="bg-amber-500 transition-all"
                  style={{ width: `${pausedPct}%` }}
                  title={`Pausados: ${pausedStudents}`}
                />
                <div
                  className="bg-rose-500 transition-all"
                  style={{ width: `${inactivePct}%` }}
                  title={`Inativos: ${inactiveStudents}`}
                />
              </div>

              <div className="rounded-xl border border-border/70 bg-muted/40 p-3 text-xs text-muted-foreground metric-number">
                Taxa ativa da carteira:{" "}
                <strong className="text-foreground">
                  {totalStudents > 0 ? Math.round(activePct) : 0}%
                </strong>{" "}
                ({activeStudents} de {totalStudents})
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Últimas Sessões (clicáveis) */}
        <Card className="card-fitness">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Dumbbell className="h-5 w-5 text-primary" />
                  Últimas Sessões Realizadas
                </CardTitle>
                <CardDescription>
                  Clique em uma sessão para abrir a ficha analítica do aluno.
                </CardDescription>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate("/workouts")}
                className="text-xs"
              >
                Histórico completo
                <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {loading ? (
                <div className="text-center py-8 text-muted-foreground">
                  Carregando atividades...
                </div>
              ) : recentSessions.length > 0 ? (
                recentSessions.map((activity) => (
                  <button
                    key={activity.id}
                    type="button"
                    onClick={() => navigate(`/students/${activity.alunoId}`)}
                    className="w-full text-left flex items-center justify-between gap-3 p-4 bg-muted/35 border border-border/65 rounded-xl hover:border-primary/40 hover:bg-muted/60 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar className="h-10 w-10 border border-primary/20 shrink-0">
                        <AvatarImage src={safeAvatarSrc(activity.studentPhoto)} />
                        <AvatarFallback className="bg-primary/10 text-primary text-xs">
                          {getInitials(activity.studentName)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="space-y-0.5 min-w-0">
                        <h4
                          className="font-semibold text-foreground truncate"
                          title={activity.studentName}
                        >
                          {activity.studentName}
                        </h4>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <span>{activity.workoutType}</span>
                          {activity.isStudentCheckin && (
                            <Badge
                              variant="outline"
                              className="text-[10px] border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                            >
                              Check-in do Aluno
                            </Badge>
                          )}
                          {activity.durationMin !== null && (
                            <span className="inline-flex items-center gap-1 text-primary metric-number">
                              <Clock className="h-3 w-3" />
                              {activity.durationMin} min
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0 metric-number">
                      <p className="text-xs text-muted-foreground">{activity.date}</p>
                      <p className="font-bold text-primary">
                        {formatKg(activity.volume)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {activity.exercises} exercícios
                      </p>
                    </div>
                  </button>
                ))
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Dumbbell className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Nenhum treino registrado ainda</p>
                  <Button
                    variant="outline"
                    className="mt-4"
                    onClick={() => navigate("/parser")}
                  >
                    Registrar primeiro treino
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
