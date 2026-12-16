import { BarChart3, Layers, TrendingUp } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  MUSCLE_GROUPS,
  MUSCLE_GROUP_COLORS,
  type AnalyticsConfig,
  type MuscleGroup,
  type StudentAnalyticsResult,
} from "@/lib/studentAnalytics";
import { useChartTheme } from "@/hooks/useChartTheme";
import { ModernChartTooltip } from "@/components/charts/ChartTheme";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface LoadDistributionSectionProps {
  analytics: StudentAnalyticsResult;
  config: AnalyticsConfig;
}

export default function LoadDistributionSection({
  analytics,
  config,
}: LoadDistributionSectionProps) {
  const { mev, mav, mrv } = config.weeklySetTargets;
  const { tokens: chartTokens } = useChartTheme();

  const acwrData = analytics.dailySeries.map((d) => ({
    displayDate: d.displayDate,
    acwr: d.acwr !== null ? Math.round(d.acwr * 100) / 100 : null,
  }));

  const hasAnyAcwr = acwrData.some((d) => d.acwr !== null);

  const weeklyMuscleData = analytics.weeklySeries.map((week) => {
    const row: Record<string, string | number> = {
      weekLabel: week.weekLabel,
    };
    for (const group of MUSCLE_GROUPS) {
      row[group] = Math.round((week.byMuscleGroup[group] ?? 0) * 10) / 10;
    }
    return row;
  });

  const activeGroups = MUSCLE_GROUPS.filter(
    (g) =>
      analytics.muscleWeeklyTotals[g] > 0 ||
      analytics.weeklySeries.some((w) => (w.byMuscleGroup[g] ?? 0) > 0),
  );

  const displayGroups: readonly MuscleGroup[] =
    activeGroups.length > 0 ? activeGroups : MUSCLE_GROUPS.slice(0, 6);

  const bulletScale = Math.max(
    mrv * 1.15,
    ...displayGroups.map((g) => analytics.muscleWeeklyTotals[g] || 0),
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="card-fitness lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <TrendingUp className="h-5 w-5 text-amber-400" />
              ACWR Dia a Dia e Zonas de Carga
            </CardTitle>
            <CardDescription>
              Faixa verde (0,8–1,3): progressão estável • Amarela (1,3–1,5):
              alerta • Vermelha (&gt;1,5): pico agudo.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="h-[280px] w-full">
              {hasAnyAcwr ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={acwrData}
                    margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke={chartTokens.gridStroke}
                    />
                    <ReferenceArea
                      y1={0}
                      y2={0.8}
                      fill={chartTokens.acwrZones.low}
                    />
                    <ReferenceArea
                      y1={0.8}
                      y2={1.3}
                      fill={chartTokens.acwrZones.optimal}
                    />
                    <ReferenceArea
                      y1={1.3}
                      y2={1.5}
                      fill={chartTokens.acwrZones.caution}
                    />
                    <ReferenceArea
                      y1={1.5}
                      y2={2.2}
                      fill={chartTokens.acwrZones.risk}
                    />
                    <XAxis
                      dataKey="displayDate"
                      stroke={chartTokens.axisTickColor}
                      tick={{ fill: chartTokens.axisTickColor, fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                      minTickGap={20}
                    />
                    <YAxis
                      domain={[0, 2.2]}
                      stroke={chartTokens.axisTickColor}
                      tick={{ fill: chartTokens.axisTickColor, fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <RechartsTooltip
                      content={<ModernChartTooltip />}
                    />
                    <Line
                      type="monotone"
                      dataKey="acwr"
                      name="ACWR"
                      stroke={chartTokens.warning}
                      strokeWidth={2.4}
                      dot={false}
                      connectNulls={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground text-center px-6">
                  Histórico ainda menor que a janela crônica de{" "}
                  {config.chronicWindowDays} dias. O ACWR aparecerá assim que a
                  base crônica completar o aquecimento.
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/40 px-3 py-2 text-xs">
                <span className="font-medium text-sky-600 dark:text-sky-300">Destreino</span>
                <Badge variant="outline" className="metric-number">
                  {analytics.acwrZoneDayCounts.low}d
                </Badge>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/40 px-3 py-2 text-xs">
                <span className="font-medium text-emerald-600 dark:text-emerald-300">Zona ideal</span>
                <Badge variant="outline" className="metric-number">
                  {analytics.acwrZoneDayCounts.ideal}d
                </Badge>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/40 px-3 py-2 text-xs">
                <span className="font-medium text-amber-600 dark:text-amber-300">Alerta</span>
                <Badge variant="outline" className="metric-number">
                  {analytics.acwrZoneDayCounts.warn}d
                </Badge>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/40 px-3 py-2 text-xs">
                <span className="font-medium text-rose-600 dark:text-rose-300">Pico risco</span>
                <Badge variant="outline" className="metric-number">
                  {analytics.acwrZoneDayCounts.risk}d
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="card-fitness">
          <CardHeader>
            <CardTitle className="text-base">
              Séries na Última Semana vs. Metas
            </CardTitle>
            <CardDescription>
              MEV {mev} • MAV {mav} • MRV {mrv} séries/semana (inferido pelo nome
              do exercício).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {displayGroups.map((group) => {
              const setsCount = analytics.muscleWeeklyTotals[group] ?? 0;
              const pct = Math.min(100, (setsCount / Math.max(1, bulletScale)) * 100);
              const mevPct = Math.min(100, (mev / Math.max(1, bulletScale)) * 100);
              const mrvPct = Math.min(100, (mrv / Math.max(1, bulletScale)) * 100);
              const barColor =
                setsCount > mrv
                  ? "#f43f5e"
                  : setsCount >= mev
                    ? MUSCLE_GROUP_COLORS[group]
                    : "#38bdf8";

              return (
                <div key={group} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">{group}</span>
                    <span className="font-semibold">
                      {setsCount} <span className="text-muted-foreground font-normal">séries</span>
                    </span>
                  </div>
                  <div className="relative h-3 w-full overflow-hidden rounded-full bg-secondary/40">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: barColor,
                      }}
                    />
                    <div
                      title={`MEV: ${mev}`}
                      className="absolute top-0 bottom-0 w-0.5 bg-sky-300/80"
                      style={{ left: `${mevPct}%` }}
                    />
                    <div
                      title={`MRV: ${mrv}`}
                      className="absolute top-0 bottom-0 w-0.5 bg-rose-400/90"
                      style={{ left: `${mrvPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="card-fitness">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Layers className="h-5 w-5 text-primary" />
              Distribuição Semanal por Grupamento Estimado
            </CardTitle>
            <CardDescription>
              Exercícios não mapeados entram em &quot;Outros / Geral&quot; sem
              perda na somatória.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[280px] w-full">
              {weeklyMuscleData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={weeklyMuscleData}
                    margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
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
                    />
                    <RechartsTooltip
                      cursor={{ fill: chartTokens.cursorFill }}
                      content={<ModernChartTooltip />}
                    />
                    {displayGroups.map((group) => (
                      <Bar
                        key={group}
                        dataKey={group}
                        stackId="muscle"
                        fill={MUSCLE_GROUP_COLORS[group]}
                      />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  Sem semanas registradas no período.
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="card-fitness">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <BarChart3 className="h-5 w-5 text-primary" />
              Acúmulo do Período
            </CardTitle>
            <CardDescription>
              Evolução cumulativa da métrica escolhida ao longo do intervalo.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[280px] w-full">
              {analytics.sessions.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={analytics.cumulativeSeries}
                    margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="cumGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop
                          offset="5%"
                          stopColor={chartTokens.primary}
                          stopOpacity={0.38}
                        />
                        <stop
                          offset="95%"
                          stopColor={chartTokens.primary}
                          stopOpacity={0.02}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke={chartTokens.gridStroke}
                    />
                    <XAxis
                      dataKey="displayDate"
                      stroke={chartTokens.axisTickColor}
                      tick={{ fill: chartTokens.axisTickColor, fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                      minTickGap={20}
                    />
                    <YAxis
                      stroke={chartTokens.axisTickColor}
                      tick={{ fill: chartTokens.axisTickColor, fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <RechartsTooltip
                      content={<ModernChartTooltip />}
                    />
                    <Area
                      type="monotone"
                      dataKey="cumulative"
                      name="Acumulado"
                      stroke={chartTokens.primary}
                      fill="url(#cumGrad)"
                      strokeWidth={2.2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  Sem dados acumulados neste período.
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
