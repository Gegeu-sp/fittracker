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
                      opacity={0.12}
                    />
                    <ReferenceArea
                      y1={0}
                      y2={0.8}
                      fill="rgba(56, 189, 248, 0.08)"
                    />
                    <ReferenceArea
                      y1={0.8}
                      y2={1.3}
                      fill="rgba(16, 185, 129, 0.10)"
                    />
                    <ReferenceArea
                      y1={1.3}
                      y2={1.5}
                      fill="rgba(245, 158, 11, 0.10)"
                    />
                    <ReferenceArea
                      y1={1.5}
                      y2={2.2}
                      fill="rgba(244, 63, 94, 0.10)"
                    />
                    <XAxis
                      dataKey="displayDate"
                      stroke="#888888"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      minTickGap={20}
                    />
                    <YAxis
                      domain={[0, 2.2]}
                      stroke="#888888"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="acwr"
                      name="ACWR"
                      stroke="#f59e0b"
                      strokeWidth={2.2}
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
              <div className="flex items-center justify-between rounded-lg border border-border/60 bg-background/40 px-3 py-2 text-xs">
                <span className="text-sky-300">Destreino</span>
                <Badge variant="outline">
                  {analytics.acwrZoneDayCounts.low}d
                </Badge>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border/60 bg-background/40 px-3 py-2 text-xs">
                <span className="text-emerald-300">Zona ideal</span>
                <Badge variant="outline">
                  {analytics.acwrZoneDayCounts.ideal}d
                </Badge>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border/60 bg-background/40 px-3 py-2 text-xs">
                <span className="text-amber-300">Alerta</span>
                <Badge variant="outline">
                  {analytics.acwrZoneDayCounts.warn}d
                </Badge>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border/60 bg-background/40 px-3 py-2 text-xs">
                <span className="text-rose-300">Pico risco</span>
                <Badge variant="outline">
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
                      opacity={0.12}
                    />
                    <XAxis
                      dataKey="weekLabel"
                      stroke="#888888"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      stroke="#888888"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                      }}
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
                          stopColor="hsl(var(--primary))"
                          stopOpacity={0.35}
                        />
                        <stop
                          offset="95%"
                          stopColor="hsl(var(--primary))"
                          stopOpacity={0}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      opacity={0.12}
                    />
                    <XAxis
                      dataKey="displayDate"
                      stroke="#888888"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      minTickGap={20}
                    />
                    <YAxis
                      stroke="#888888"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="cumulative"
                      name="Acumulado"
                      stroke="hsl(var(--primary))"
                      fill="url(#cumGrad)"
                      strokeWidth={2}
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
