import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Award, BarChart2, Dumbbell, Info, Target } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  analyzePrilepinForExercise,
  PRILEPIN_TABLE,
  type AnalyticsConfig,
  type StudentAnalyticsResult,
} from "@/lib/studentAnalytics";
import { formatDateDisplay } from "@/lib/utils";
import {
  formatCompactThousandsPtBr,
  formatIntegerPtBr,
  formatKg,
  formatPercentPtBr,
} from "@/lib/numberFormat";
import {
  computePrilepinGaugeSegments,
  formatExerciseExecutionSummary,
  formatWeekShortLabel,
  getPrilepinZoneVerdict,
} from "@/lib/strengthChartFormatting";
import { useChartTheme } from "@/hooks/useChartTheme";
import { ModernChartTooltip } from "@/components/charts/ChartTheme";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface StrengthAndPrilepinSectionProps {
  analytics: StudentAnalyticsResult;
  config: AnalyticsConfig;
  onConfigChange: (next: AnalyticsConfig) => void;
}

const LINE_COLORS = ["#10b981", "#38bdf8", "#f59e0b"];

function formatMetricByConfig(value: number, metric: AnalyticsConfig["metric"]): string {
  if (metric === "tonnage") return formatKg(value);
  if (metric === "sets") return `${formatIntegerPtBr(value)} séries`;
  return `${formatIntegerPtBr(value)} reps`;
}

function getVerdictBadgeClass(tone: "ok" | "info" | "warn" | "danger"): string {
  switch (tone) {
    case "ok":
      return "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
    case "warn":
      return "border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300";
    case "danger":
      return "border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-300";
    case "info":
    default:
      return "border-sky-500/40 bg-sky-500/15 text-sky-700 dark:text-sky-300";
  }
}

export default function StrengthAndPrilepinSection({
  analytics,
  config,
  onConfigChange,
}: StrengthAndPrilepinSectionProps) {
  const { tokens: chartTokens } = useChartTheme();
  const availableSummaries = analytics.strengthSummaries;
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string>("");
  const [selectedExerciseKey, setSelectedExerciseKey] = useState<string>("");

  // G1: inicia focado em 1 exercício principal para evitar misturar escalas incompatíveis
  useEffect(() => {
    setSelectedKeys((prev) => {
      const valid = prev.filter((k) =>
        availableSummaries.some((s) => s.exerciseKey === k),
      );
      if (valid.length > 0) return valid.slice(0, 3);
      return availableSummaries.slice(0, 1).map((s) => s.exerciseKey);
    });
  }, [availableSummaries]);

  useEffect(() => {
    if (analytics.sessions.length === 0) {
      setSelectedSessionId("");
      setSelectedExerciseKey("");
      return;
    }
    const found = analytics.sessions.find((s) => s.id === selectedSessionId);
    const activeSession = found ?? analytics.sessions[0];
    if (!found) {
      setSelectedSessionId(activeSession.id);
    }
    const hasEx = activeSession.exercises.some(
      (ex) => ex.normalizedName === selectedExerciseKey,
    );
    if (!hasEx && activeSession.exercises.length > 0) {
      setSelectedExerciseKey(activeSession.exercises[0].normalizedName);
    }
  }, [analytics.sessions, selectedSessionId, selectedExerciseKey]);

  const toggleExerciseKey = (key: string) => {
    setSelectedKeys((prev) => {
      if (prev.includes(key)) {
        return prev.length > 1 ? prev.filter((k) => k !== key) : prev;
      }
      // Limite máximo de 3 exercícios para manter o gráfico legível
      return [...prev.slice(-2), key];
    });
  };

  const focusSingleExercise = (key: string) => {
    setSelectedKeys([key]);
  };

  const selectedSummaries = useMemo(
    () => availableSummaries.filter((s) => selectedKeys.includes(s.exerciseKey)),
    [availableSummaries, selectedKeys],
  );

  const colorByExerciseKey = useMemo(() => {
    const map = new Map<string, string>();
    selectedSummaries.forEach((summary, idx) => {
      map.set(summary.exerciseKey, LINE_COLORS[idx % LINE_COLORS.length]);
    });
    return map;
  }, [selectedSummaries]);

  const strengthChartData = useMemo(() => {
    if (analytics.weeklySeries.length === 0 || selectedSummaries.length === 0) {
      return [];
    }
    return analytics.weeklySeries.map((week, idx) => {
      const point: Record<string, string | number | null> = {
        weekDateLabel: formatWeekShortLabel(week.startDate),
        weekRange: `${formatDateDisplay(week.startDate)} a ${formatDateDisplay(week.endDate)}`,
      };
      for (const summary of selectedSummaries) {
        const val = summary.weekly1Rm[idx]?.estimated1Rm ?? null;
        point[summary.exerciseName] =
          val !== null ? Math.round(val * 10) / 10 : null;
      }
      return point;
    });
  }, [analytics.weeklySeries, selectedSummaries]);

  const paretoData = analytics.exerciseRanking.slice(0, 10).map((item) => ({
    name:
      item.exerciseName.length > 16
        ? `${item.exerciseName.slice(0, 15)}…`
        : item.exerciseName,
    fullName: item.exerciseName,
    value: Math.round(item.metricValue * 10) / 10,
    cumulativePercent: Math.round(item.cumulativePercent * 10) / 10,
  }));

  const rankingData = analytics.exerciseRanking.slice(0, 10).map((item) => ({
    name:
      item.exerciseName.length > 22
        ? `${item.exerciseName.slice(0, 21)}…`
        : item.exerciseName,
    fullName: item.exerciseName,
    value: Math.round(item.metricValue * 10) / 10,
  }));

  const activeSession =
    analytics.sessions.find((s) => s.id === selectedSessionId) ??
    analytics.sessions[0] ??
    null;

  const activeExercise =
    activeSession?.exercises.find(
      (ex) => ex.normalizedName === selectedExerciseKey,
    ) ??
    activeSession?.exercises[0] ??
    null;

  const prilepin = useMemo(() => {
    if (!activeSession || !activeExercise) return null;
    const ref1Rm =
      analytics.best1RmByExercise[activeExercise.normalizedName] ?? 0;
    return analyzePrilepinForExercise(
      activeSession,
      activeExercise,
      ref1Rm,
      config.prilepinHypertrophyAdapt,
    );
  }, [
    activeSession,
    activeExercise,
    analytics.best1RmByExercise,
    config.prilepinHypertrophyAdapt,
  ]);

  const prilepinVerdict = useMemo(
    () => (prilepin ? getPrilepinZoneVerdict(prilepin) : null),
    [prilepin],
  );

  const prilepinGauge = useMemo(() => {
    if (!prilepin?.recommendedRange) return null;
    return computePrilepinGaugeSegments(prilepin.recommendedRange, prilepin.totalReps);
  }, [prilepin]);

  const executionSummary = useMemo(
    () => formatExerciseExecutionSummary(activeExercise),
    [activeExercise],
  );

  const metricLabelShort =
    config.metric === "tonnage"
      ? "tonelagem (kg)"
      : config.metric === "sets"
        ? "séries"
        : "repetições";

  return (
    <div className="space-y-6">
      {/* Seção 1: Evolução de Força (1RM Estimado) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="card-fitness lg:col-span-2">
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
              <div className="space-y-1">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Dumbbell className="h-5 w-5 text-primary" />
                  Evolução de Força (1RM Estimado)
                </CardTitle>
                <CardDescription>
                  Estimativa da carga máxima para 1 repetição — linha subindo indica ganho de
                  força real. Fórmula: {config.oneRmFormula.toUpperCase()}.
                </CardDescription>
              </div>
              <Badge variant="outline" className="shrink-0">
                {selectedSummaries.length}/3 selecionado(s)
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {availableSummaries.length > 0 && (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  {availableSummaries.slice(0, 12).map((item) => {
                    const selected = selectedKeys.includes(item.exerciseKey);
                    const dotColor = colorByExerciseKey.get(item.exerciseKey);
                    return (
                      <Button
                        key={item.exerciseKey}
                        type="button"
                        size="sm"
                        variant={selected ? "default" : "outline"}
                        onClick={() => toggleExerciseKey(item.exerciseKey)}
                        className="h-7 text-xs gap-1.5"
                      >
                        {selected && dotColor && (
                          <span
                            aria-hidden="true"
                            className="h-2.5 w-2.5 rounded-full shrink-0 ring-1 ring-white/40"
                            style={{ backgroundColor: dotColor }}
                          />
                        )}
                        <span>{item.exerciseName}</span>
                      </Button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                  <Info className="h-3.5 w-3.5 shrink-0 text-primary" />
                  Começamos com 1 exercício para evitar misturar escalas (ex.: Leg Press vs. Rosca).
                  Você pode comparar até 3 clicando nos botões acima.
                </p>
              </div>
            )}

            <div className="h-[290px] w-full">
              {strengthChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={strengthChartData}
                    margin={{ top: 12, right: 18, left: 6, bottom: 4 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke={chartTokens.gridStroke}
                    />
                    <XAxis
                      dataKey="weekDateLabel"
                      stroke={chartTokens.axisTickColor}
                      tick={{ fill: chartTokens.axisTickColor, fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      stroke={chartTokens.axisTickColor}
                      tick={{ fill: chartTokens.axisTickColor, fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                      width={56}
                      domain={["auto", "auto"]}
                      tickFormatter={(v: number) => `${formatKg(v, { suffix: false })} kg`}
                    />
                    <RechartsTooltip
                      content={
                        <ModernChartTooltip
                          labelFormatter={(label, payload) => {
                            const row = payload[0]?.payload;
                            return row?.weekRange
                              ? `Semana de ${String(row.weekRange)}`
                              : `Semana ${String(label)}`;
                          }}
                          valueFormatter={(val) => formatKg(Number(val))}
                        />
                      }
                    />
                    <Legend
                      wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
                      iconType="circle"
                    />
                    {selectedSummaries.map((summary, idx) => (
                      <Line
                        key={summary.exerciseKey}
                        type="monotone"
                        dataKey={summary.exerciseName}
                        name={summary.exerciseName}
                        stroke={LINE_COLORS[idx % LINE_COLORS.length]}
                        strokeWidth={2.5}
                        dot={{ r: 4, strokeWidth: 2 }}
                        activeDot={{ r: 6 }}
                        connectNulls
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  Sem dados suficientes de 1RM no período selecionado.
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="card-fitness">
          <CardHeader>
            <CardTitle className="text-base">Progressão no Período</CardTitle>
            <CardDescription>
              Clique em um exercício para focá-lo no gráfico ao lado.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {availableSummaries.length > 0 ? (
              <div className="max-h-[340px] overflow-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Exercício</TableHead>
                      <TableHead className="text-right">Início</TableHead>
                      <TableHead className="text-right">Atual</TableHead>
                      <TableHead className="text-right">Evolução</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {availableSummaries.slice(0, 12).map((item) => {
                      const deltaKg = item.current1Rm - item.initial1Rm;
                      const isSelected = selectedKeys.includes(item.exerciseKey);
                      const deltaLabel =
                        deltaKg === 0
                          ? `0 kg (${formatPercentPtBr(0)})`
                          : `${deltaKg > 0 ? "+" : ""}${formatKg(deltaKg)} (${formatPercentPtBr(item.deltaPercent, { signed: true })})`;

                      return (
                        <TableRow
                          key={item.exerciseKey}
                          onClick={() => focusSingleExercise(item.exerciseKey)}
                          className={`cursor-pointer transition-colors ${
                            isSelected ? "bg-primary/10 hover:bg-primary/15" : "hover:bg-muted/50"
                          }`}
                        >
                          <TableCell className="text-xs">
                            <div className="font-medium flex items-center gap-1.5">
                              {isSelected && (
                                <span
                                  aria-hidden="true"
                                  className="h-2 w-2 rounded-full shrink-0"
                                  style={{
                                    backgroundColor:
                                      colorByExerciseKey.get(item.exerciseKey) ?? LINE_COLORS[0],
                                  }}
                                />
                              )}
                              <span>{item.exerciseName}</span>
                            </div>
                            {item.hasHighRepWarning && (
                              <div className="flex items-center gap-1 text-[10px] text-amber-500 mt-0.5">
                                <AlertTriangle className="h-3 w-3" />
                                &gt;12 reps (precisão reduzida)
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="text-right text-xs metric-number whitespace-nowrap">
                            {formatKg(item.initial1Rm)}
                          </TableCell>
                          <TableCell className="text-right text-xs font-semibold text-primary metric-number whitespace-nowrap">
                            {formatKg(item.current1Rm)}
                          </TableCell>
                          <TableCell
                            className={`text-right text-xs font-medium metric-number whitespace-nowrap ${
                              deltaKg > 0
                                ? "text-emerald-600 dark:text-emerald-400"
                                : deltaKg < 0
                                  ? "text-rose-600 dark:text-rose-400"
                                  : "text-muted-foreground"
                            }`}
                          >
                            {deltaLabel}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-8 text-center">
                Nenhum exercício com carga registrada no período.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Seção 2: Pareto & Ranking com tooltips completos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="card-fitness">
          <CardHeader>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Award className="h-5 w-5 text-primary" />
                  Pareto de Estímulo (80/20)
                </CardTitle>
                <CardDescription>
                  {analytics.exerciseRanking.length > 0
                    ? `${analytics.pareto80Count} de ${analytics.exerciseRanking.length} exercício(s) concentram 80% do estímulo. A linha rosa soma o % acumulado.`
                    : "Sem exercícios no período"}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-[280px] w-full">
              {paretoData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={paretoData}
                    margin={{ top: 10, right: 16, left: 4, bottom: 20 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke={chartTokens.gridStroke}
                    />
                    <XAxis
                      dataKey="name"
                      stroke={chartTokens.axisTickColor}
                      tick={{ fill: chartTokens.axisTickColor, fontSize: 10 }}
                      tickLine={false}
                      axisLine={false}
                      interval={0}
                      angle={-20}
                      textAnchor="end"
                    />
                    <YAxis
                      yAxisId="left"
                      stroke={chartTokens.axisTickColor}
                      tick={{ fill: chartTokens.axisTickColor, fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v: number) =>
                        config.metric === "tonnage" && v >= 1000
                          ? formatCompactThousandsPtBr(v)
                          : formatIntegerPtBr(v)
                      }
                    />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      domain={[0, 100]}
                      stroke="#ec4899"
                      tick={{ fill: "#ec4899", fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v: number) => `${v}%`}
                    />
                    <RechartsTooltip
                      cursor={{ fill: chartTokens.cursorFill }}
                      content={
                        <ModernChartTooltip
                          labelFormatter={(label, payload) =>
                            String(payload[0]?.payload?.fullName ?? label)
                          }
                          valueFormatter={(val, seriesName) =>
                            seriesName === "% acumulado"
                              ? formatPercentPtBr(Number(val))
                              : formatMetricByConfig(Number(val), config.metric)
                          }
                        />
                      }
                    />
                    <Bar
                      yAxisId="left"
                      dataKey="value"
                      name="Estímulo"
                      fill={chartTokens.primary}
                      radius={[5, 5, 0, 0]}
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="cumulativePercent"
                      name="% acumulado"
                      stroke="#ec4899"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  Sem dados para Pareto no período.
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="card-fitness">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <BarChart2 className="h-5 w-5 text-primary" />
              Ranking de Estímulo por Exercício
            </CardTitle>
            <CardDescription>
              Exercícios que mais contribuíram em {metricLabelShort} no período.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[280px] w-full">
              {rankingData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={rankingData}
                    layout="vertical"
                    margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      horizontal={false}
                      stroke={chartTokens.gridStroke}
                    />
                    <XAxis
                      type="number"
                      stroke={chartTokens.axisTickColor}
                      tick={{ fill: chartTokens.axisTickColor, fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v: number) =>
                        config.metric === "tonnage" && v >= 1000
                          ? formatCompactThousandsPtBr(v)
                          : formatIntegerPtBr(v)
                      }
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={130}
                      stroke={chartTokens.axisTickColor}
                      tick={{ fill: chartTokens.axisTickColor, fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <RechartsTooltip
                      cursor={{ fill: chartTokens.cursorFill }}
                      content={
                        <ModernChartTooltip
                          labelFormatter={(label, payload) =>
                            String(payload[0]?.payload?.fullName ?? label)
                          }
                          valueFormatter={(val) =>
                            formatMetricByConfig(Number(val), config.metric)
                          }
                        />
                      }
                    />
                    <Bar
                      dataKey="value"
                      name="Volume"
                      fill={chartTokens.primary}
                      radius={[0, 5, 5, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  Sem exercícios no período.
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Seção 3: Dose de Repetições por Intensidade (Guia de Prilepin) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="card-fitness lg:col-span-2">
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="space-y-1">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Target className="h-5 w-5 text-amber-400" />
                  Dose de Repetições por Intensidade (Guia de Prilepin)
                </CardTitle>
                <CardDescription>
                  Mostra se o total de repetições feitas na sessão ficou abaixo, dentro ou acima da
                  dose ideal para a carga usada.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Label htmlFor="prilepin-adapt" className="text-xs cursor-pointer">
                  Modo Hipertrofia (faixa ×2)
                </Label>
                <Switch
                  id="prilepin-adapt"
                  checked={config.prilepinHypertrophyAdapt}
                  onCheckedChange={(checked) =>
                    onConfigChange({
                      ...config,
                      prilepinHypertrophyAdapt: checked,
                    })
                  }
                />
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {analytics.sessions.length > 0 && activeSession ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label htmlFor="prilepin-session-select" className="text-xs">
                      Sessão
                    </Label>
                    <Select
                      value={activeSession.id}
                      onValueChange={(id) => {
                        setSelectedSessionId(id);
                        const nextSession = analytics.sessions.find(
                          (s) => s.id === id,
                        );
                        if (nextSession?.exercises[0]) {
                          setSelectedExerciseKey(
                            nextSession.exercises[0].normalizedName,
                          );
                        }
                      }}
                    >
                      <SelectTrigger id="prilepin-session-select">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {analytics.sessions.map((s) => (
                          <SelectItem key={s.id} value={s.id}>
                            {formatDateDisplay(s.date)} •{" "}
                            {s.tipoTreino || "Treino"}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="prilepin-exercise-select" className="text-xs">
                      Exercício
                    </Label>
                    <Select
                      value={activeExercise?.normalizedName ?? ""}
                      onValueChange={setSelectedExerciseKey}
                    >
                      <SelectTrigger id="prilepin-exercise-select">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {activeSession.exercises.map((ex) => (
                          <SelectItem key={ex.id} value={ex.normalizedName}>
                            {ex.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {prilepin && prilepinVerdict && (
                  <div className="space-y-4">
                    {/* P2: Resumo direto da execução real */}
                    <div className="rounded-xl border border-border/70 bg-muted/35 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div className="space-y-0.5">
                        <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
                          Executado nesta sessão
                        </div>
                        <div className="font-semibold text-foreground metric-number">
                          {executionSummary}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <Badge variant="outline" className="metric-number">
                          1RM ref.: {formatKg(prilepin.reference1RmKg)}
                        </Badge>
                        <Badge
                          variant="outline"
                          className={getVerdictBadgeClass(prilepinVerdict.tone)}
                        >
                          {prilepinVerdict.badgeLabel}
                        </Badge>
                      </div>
                    </div>

                    {/* P1: Medidor visual rotulado com 3 zonas e balão marcador */}
                    {prilepin.recommendedRange && prilepinGauge && (
                      <div className="space-y-2.5 pt-1">
                        <div className="relative pt-8">
                          <div
                            className="absolute top-0 -translate-x-1/2 whitespace-nowrap rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-bold text-primary-foreground shadow-sm metric-number"
                            style={{ left: `${prilepinGauge.markerLeftPct}%` }}
                          >
                            Feito: {formatIntegerPtBr(prilepin.totalReps)} reps
                          </div>

                          <div className="relative h-10 w-full overflow-hidden rounded-xl border border-border bg-secondary/40 flex text-[11px] font-semibold">
                            <div
                              className="h-full bg-sky-500/20 text-sky-700 dark:text-sky-300 flex items-center justify-center overflow-hidden border-r border-border/60"
                              style={{ width: `${prilepinGauge.underWidthPct}%` }}
                            >
                              {prilepinGauge.underWidthPct >= 16 && "Abaixo"}
                            </div>
                            <div
                              className="h-full bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 flex items-center justify-center overflow-hidden border-r border-border/60"
                              style={{ width: `${prilepinGauge.idealWidthPct}%` }}
                            >
                              {prilepinGauge.idealWidthPct >= 18 && "Zona Ideal"}
                            </div>
                            <div
                              className="h-full bg-amber-500/25 text-amber-700 dark:text-amber-300 flex items-center justify-center overflow-hidden"
                              style={{ width: `${prilepinGauge.excessWidthPct}%` }}
                            >
                              {prilepinGauge.excessWidthPct >= 18 && "Excedente"}
                            </div>

                            <div
                              aria-hidden="true"
                              className="absolute inset-y-0 w-1 bg-primary shadow-[0_0_8px_hsl(var(--primary))]"
                              style={{ left: `${prilepinGauge.markerLeftPct}%` }}
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                          <span className="flex items-center gap-1.5">
                            <span className="h-2.5 w-2.5 rounded-sm bg-sky-500/50" />
                            Abaixo (&lt;{prilepin.recommendedRange[0]} reps)
                          </span>
                          <span className="flex items-center gap-1.5 font-medium text-emerald-600 dark:text-emerald-400">
                            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500/60" />
                            Zona Ideal ({prilepin.recommendedRange[0]}–{prilepin.recommendedRange[1]} reps)
                          </span>
                          <span className="flex items-center gap-1.5">
                            <span className="h-2.5 w-2.5 rounded-sm bg-amber-500/60" />
                            Acima (&gt;{prilepin.recommendedRange[1]} reps)
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Indicadores numéricos claros */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 metric-number">
                      <div className="rounded-lg border border-border/60 bg-background/40 p-3 text-center">
                        <div className="text-lg font-bold">
                          {Math.round(prilepin.avgIntensityPercent)}%
                        </div>
                        <div className="text-[10px] uppercase text-muted-foreground">
                          Carga vs. 1RM
                        </div>
                      </div>
                      <div className="rounded-lg border border-border/60 bg-background/40 p-3 text-center">
                        <div className="text-lg font-bold">
                          {formatIntegerPtBr(prilepin.totalReps)}
                        </div>
                        <div className="text-[10px] uppercase text-muted-foreground">
                          Reps feitas
                        </div>
                      </div>
                      <div className="rounded-lg border border-border/60 bg-background/40 p-3 text-center">
                        <div className="text-lg font-bold">
                          {prilepin.optimalReps !== null
                            ? formatIntegerPtBr(prilepin.optimalReps)
                            : "—"}
                        </div>
                        <div className="text-[10px] uppercase text-muted-foreground">
                          Alvo ideal
                        </div>
                      </div>
                      <div className="rounded-lg border border-border/60 bg-background/40 p-3 text-center">
                        <div className="text-sm font-bold leading-7">
                          {prilepinVerdict.badgeLabel}
                        </div>
                        <div className="text-[10px] uppercase text-muted-foreground">
                          Resultado
                        </div>
                      </div>
                    </div>

                    {/* P3: Veredito em linguagem prática */}
                    <div className="rounded-xl border border-border/70 bg-background/50 p-3.5 space-y-1">
                      <div className="text-sm font-semibold text-foreground">
                        {prilepinVerdict.headline}
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {prilepinVerdict.detail}
                      </p>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <p className="text-sm text-muted-foreground py-8 text-center">
                Nenhuma sessão no período para análise de Prilepin.
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="card-fitness">
          <CardHeader>
            <CardTitle className="text-base">Referência de Prilepin</CardTitle>
            <CardDescription>
              A faixa em que o exercício caiu aparece destacada abaixo.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>% 1RM</TableHead>
                  <TableHead>Reps/série</TableHead>
                  <TableHead className="text-right">Ideal</TableHead>
                  <TableHead className="text-right">Faixa</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {PRILEPIN_TABLE.map((row) => {
                  const mult = config.prilepinHypertrophyAdapt ? 2 : 1;
                  const isActiveRow = prilepinVerdict?.activeRowLabel === row.label;
                  return (
                    <TableRow
                      key={row.label}
                      className={isActiveRow ? "bg-primary/15 font-semibold" : undefined}
                    >
                      <TableCell className="text-xs font-medium">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span>{row.label}</span>
                          {isActiveRow && (
                            <Badge variant="default" className="text-[9px] h-4 px-1.5">
                              Sua faixa
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">{row.repsPerSet}</TableCell>
                      <TableCell className="text-right text-xs font-semibold text-primary">
                        {row.optimalReps * mult}
                      </TableCell>
                      <TableCell className="text-right text-xs">
                        {row.range[0] * mult}–{row.range[1] * mult}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Criada originalmente para levantamento olímpico; no modo Hipertrofia, os valores são
              dobrados como guia prático para musculação.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
