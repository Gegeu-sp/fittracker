import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Award, BarChart2, Dumbbell, Target } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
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
import { formatDecimalPtBr, formatKg, formatPercentPtBr } from "@/lib/numberFormat";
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

const LINE_COLORS = ["#ff8c00", "#38bdf8", "#ec4899", "#22c55e", "#a855f7"];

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

  useEffect(() => {
    setSelectedKeys((prev) => {
      const valid = prev.filter((k) =>
        availableSummaries.some((s) => s.exerciseKey === k),
      );
      if (valid.length > 0) return valid;
      return availableSummaries.slice(0, 4).map((s) => s.exerciseKey);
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
      return [...prev.slice(-4), key];
    });
  };

  const strengthChartData = useMemo(() => {
    if (analytics.weeklySeries.length === 0 || selectedKeys.length === 0) {
      return [];
    }
    return analytics.weeklySeries.map((week, idx) => {
      const point: Record<string, string | number | null> = {
        weekLabel: week.weekLabel,
      };
      for (const summary of availableSummaries) {
        if (selectedKeys.includes(summary.exerciseKey)) {
          const val = summary.weekly1Rm[idx]?.estimated1Rm ?? null;
          point[summary.exerciseName] =
            val !== null ? Math.round(val * 10) / 10 : null;
        }
      }
      return point;
    });
  }, [analytics.weeklySeries, availableSummaries, selectedKeys]);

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

  const prilepinMaxScale = prilepin?.recommendedRange
    ? Math.max(prilepin.recommendedRange[1] * 1.35, prilepin.totalReps * 1.15, 10)
    : 40;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="card-fitness lg:col-span-2">
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Dumbbell className="h-5 w-5 text-primary" />
                  Evolução Semanal de 1RM Estimado
                </CardTitle>
                <CardDescription>
                  Fórmula ativa: {config.oneRmFormula.toUpperCase()} (séries
                  unilaterais calculadas pela repetição por lado).
                </CardDescription>
              </div>
              <Badge variant="outline">{selectedKeys.length} selecionado(s)</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {availableSummaries.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {availableSummaries.slice(0, 10).map((item) => {
                  const selected = selectedKeys.includes(item.exerciseKey);
                  return (
                    <Button
                      key={item.exerciseKey}
                      type="button"
                      size="sm"
                      variant={selected ? "default" : "outline"}
                      onClick={() => toggleExerciseKey(item.exerciseKey)}
                      className="h-7 text-xs"
                    >
                      {item.exerciseName}
                    </Button>
                  );
                })}
              </div>
            )}

            <div className="h-[280px] w-full">
              {strengthChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={strengthChartData}
                    margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke={chartTokens.gridStroke}
                    />
                    <XAxis
                      dataKey="weekLabel"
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
                      domain={["auto", "auto"]}
                    />
                    <RechartsTooltip
                      content={<ModernChartTooltip />}
                    />
                    {availableSummaries
                      .filter((s) => selectedKeys.includes(s.exerciseKey))
                      .map((summary, idx) => (
                        <Line
                          key={summary.exerciseKey}
                          type="monotone"
                          dataKey={summary.exerciseName}
                          stroke={LINE_COLORS[idx % LINE_COLORS.length]}
                          strokeWidth={2.2}
                          dot={{ r: 3 }}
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
              1RM estimado inicial vs. atual por exercício.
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
                      <TableHead className="text-right">Δ%</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {availableSummaries.slice(0, 12).map((item) => (
                      <TableRow key={item.exerciseKey}>
                        <TableCell className="text-xs">
                          <div className="font-medium">{item.exerciseName}</div>
                          {item.hasHighRepWarning && (
                            <div className="flex items-center gap-1 text-[10px] text-amber-400 mt-0.5">
                              <AlertTriangle className="h-3 w-3" />
                              &gt;12 reps (precisão reduzida)
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-right text-xs metric-number">
                          {formatDecimalPtBr(item.initial1Rm, 1)}
                        </TableCell>
                        <TableCell className="text-right text-xs font-semibold text-primary metric-number">
                          {formatDecimalPtBr(item.current1Rm, 1)}
                        </TableCell>
                        <TableCell
                          className={`text-right text-xs font-medium metric-number ${
                            item.deltaPercent > 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : item.deltaPercent < 0
                                ? "text-rose-600 dark:text-rose-400"
                                : "text-muted-foreground"
                          }`}
                        >
                          {item.deltaPercent === 0
                            ? formatPercentPtBr(0)
                            : formatPercentPtBr(item.deltaPercent, { signed: true })}
                        </TableCell>
                      </TableRow>
                    ))}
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
                    ? `${analytics.pareto80Count} de ${analytics.exerciseRanking.length} exercício(s) concentram 80% do volume`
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
                    margin={{ top: 10, right: 16, left: 0, bottom: 20 }}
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
                      content={<ModernChartTooltip />}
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
              Top exercícios por {config.metric === "tonnage" ? "tonelagem (kg)" : config.metric === "sets" ? "séries" : "repetições"}.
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
                      content={<ModernChartTooltip />}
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="card-fitness lg:col-span-2">
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Target className="h-5 w-5 text-amber-400" />
                  Tabela de Prilepin · Volume Útil vs. Excedente
                </CardTitle>
                <CardDescription>
                  Compara a intensidade (% do 1RM estimado) com o total de
                  repetições realizadas na sessão.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Label htmlFor="prilepin-adapt" className="text-xs cursor-pointer">
                  Adaptar hipertrofia (×2)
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
                    <Label className="text-xs">Sessão</Label>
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
                      <SelectTrigger>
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
                    <Label className="text-xs">Exercício</Label>
                    <Select
                      value={activeExercise?.normalizedName ?? ""}
                      onValueChange={setSelectedExerciseKey}
                    >
                      <SelectTrigger>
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

                {prilepin && (
                  <div className="space-y-4">
                    {prilepin.recommendedRange ? (
                      <div className="space-y-2">
                        <div className="relative h-8 w-full overflow-hidden rounded-lg border border-border bg-secondary/40">
                          <div
                            className="absolute inset-y-0 left-0 bg-sky-500/20"
                            style={{
                              width: `${Math.min(100, (prilepin.recommendedRange[0] / prilepinMaxScale) * 100)}%`,
                            }}
                          />
                          <div
                            className="absolute inset-y-0 bg-emerald-500/25"
                            style={{
                              left: `${Math.min(100, (prilepin.recommendedRange[0] / prilepinMaxScale) * 100)}%`,
                              width: `${Math.max(2, ((prilepin.recommendedRange[1] - prilepin.recommendedRange[0]) / prilepinMaxScale) * 100)}%`,
                            }}
                          />
                          <div
                            className="absolute inset-y-0 w-1 bg-primary shadow-[0_0_8px_hsl(var(--primary))]"
                            style={{
                              left: `${Math.min(98, (prilepin.totalReps / prilepinMaxScale) * 100)}%`,
                            }}
                          />
                        </div>
                        <div className="flex justify-between text-[11px] text-muted-foreground">
                          <span>0 reps</span>
                          <span>
                            Faixa recomendada: {prilepin.recommendedRange[0]}–
                            {prilepin.recommendedRange[1]} reps
                          </span>
                          <span>{Math.round(prilepinMaxScale)} reps</span>
                        </div>
                      </div>
                    ) : null}

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="rounded-lg border border-border/60 bg-background/40 p-3 text-center">
                        <div className="text-lg font-bold">
                          {Math.round(prilepin.avgIntensityPercent)}%
                        </div>
                        <div className="text-[10px] uppercase text-muted-foreground">
                          Intensidade (%1RM)
                        </div>
                      </div>
                      <div className="rounded-lg border border-border/60 bg-background/40 p-3 text-center">
                        <div className="text-lg font-bold">
                          {prilepin.totalReps}
                        </div>
                        <div className="text-[10px] uppercase text-muted-foreground">
                          Reps executadas
                        </div>
                      </div>
                      <div className="rounded-lg border border-border/60 bg-background/40 p-3 text-center">
                        <div className="text-lg font-bold">
                          {prilepin.optimalReps ?? "—"}
                        </div>
                        <div className="text-[10px] uppercase text-muted-foreground">
                          Ótimo da faixa
                        </div>
                      </div>
                      <div className="rounded-lg border border-border/60 bg-background/40 p-3 text-center">
                        <div className="text-lg font-bold">
                          {prilepin.status === "optimal"
                            ? "Na faixa"
                            : prilepin.status === "under"
                              ? "Abaixo"
                              : prilepin.status === "excess"
                                ? `+${prilepin.excessReps} exced.`
                                : prilepin.status === "below_55"
                                  ? "<55% 1RM"
                                  : "Sem ref."}
                        </div>
                        <div className="text-[10px] uppercase text-muted-foreground">
                          Enquadramento
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-muted-foreground leading-relaxed rounded-lg border border-border/60 bg-background/40 p-3">
                      {prilepin.status === "below_55"
                        ? `Intensidade média de ${Math.round(prilepin.avgIntensityPercent)}% está abaixo de 55% do 1RM estimado (${formatKg(prilepin.reference1RmKg)}). A tabela clássica de Prilepin não se aplica a cargas metabólicas/leves.`
                        : prilepin.status === "no_ref"
                          ? "Sem referência de carga > 0 kg para estimar o 1RM deste exercício."
                          : prilepin.status === "excess"
                            ? `${prilepin.exerciseName} acumulou ${prilepin.excessReps} repetição(ões) acima do teto (${prilepin.recommendedRange?.[1]} reps) na faixa ${prilepin.zoneLabel} — possível volume excedente sob fadiga.`
                            : prilepin.status === "under"
                              ? `Abaixo do mínimo recomendado (${prilepin.recommendedRange?.[0]} reps) para a faixa ${prilepin.zoneLabel}.`
                              : `${prilepin.exerciseName} executou ${prilepin.totalReps} reps dentro da faixa ótima (${prilepin.recommendedRange?.[0]}–${prilepin.recommendedRange?.[1]}) para ${prilepin.zoneLabel}.`}
                    </p>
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
              Guia clássico de força (Prilepin, 1975).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>% 1RM</TableHead>
                  <TableHead>Reps/série</TableHead>
                  <TableHead className="text-right">Ótimo</TableHead>
                  <TableHead className="text-right">Faixa</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {PRILEPIN_TABLE.map((row) => {
                  const mult = config.prilepinHypertrophyAdapt ? 2 : 1;
                  return (
                    <TableRow key={row.label}>
                      <TableCell className="text-xs font-medium">
                        {row.label}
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
              Criada para levantamento olímpico; em hipertrofia e exercícios de
              musculação, use a opção ×2 apenas como referência conceitual.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
