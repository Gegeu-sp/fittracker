import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  HeartPulse,
  Info,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  AcwrZoneStatus,
  AnalyticsConfig,
  StudentAnalyticsResult,
  VolumeMetric,
} from "@/lib/studentAnalytics";
import { formatDateDisplay } from "@/lib/utils";
import {
  formatCompactThousandsPtBr,
  formatDecimalPtBr,
  formatIntegerPtBr,
  formatKg,
  formatPercentPtBr,
} from "@/lib/numberFormat";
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

interface OverviewSectionProps {
  analytics: StudentAnalyticsResult;
  config: AnalyticsConfig;
}

function getMetricLabel(metric: VolumeMetric): string {
  if (metric === "sets") return "Séries";
  if (metric === "reps") return "Repetições";
  return "Tonelagem";
}

function getMetricUnit(metric: VolumeMetric): string {
  if (metric === "sets") return "séries";
  if (metric === "reps") return "reps";
  return "kg";
}

function formatMetricNumber(value: number | null, metric: VolumeMetric): string {
  if (value === null || !Number.isFinite(value)) return "—";
  if (metric === "tonnage") return formatKg(value, { suffix: false });
  return formatDecimalPtBr(value, 1);
}

function getBadgeClasses(key: AcwrZoneStatus["key"]): string {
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

function polarPoint(cx: number, cy: number, r: number, val: number) {
  const clamped = Math.max(0.4, Math.min(2.0, val));
  const t = (clamped - 0.4) / 1.6;
  const angle = Math.PI + t * Math.PI;
  return {
    x: cx + r * Math.cos(angle),
    y: cy + r * Math.sin(angle),
  };
}

function AcwrGaugeCard({
  status,
  config,
  avgHr,
  avgDuration,
  sessionsCount,
}: {
  status: AcwrZoneStatus;
  config: AnalyticsConfig;
  avgHr: number | null;
  avgDuration: number | null;
  sessionsCount: number;
}) {
  const cx = 140;
  const cy = 122;
  const r = 92;

  const zones = [
    { from: 0.4, to: 0.8, color: "rgba(56, 189, 248, 0.55)" },
    { from: 0.8, to: 1.3, color: "rgba(16, 185, 129, 0.65)" },
    { from: 1.3, to: 1.5, color: "rgba(245, 158, 11, 0.65)" },
    { from: 1.5, to: 2.0, color: "rgba(244, 63, 94, 0.65)" },
  ];

  const needleVal = status.value ?? 1.0;
  const clamped = Math.max(0.4, Math.min(2.0, needleVal));
  const angleDeg = -90 + ((clamped - 0.4) / 1.6) * 180;

  return (
    <Card className="card-fitness border-primary/15">
      <CardHeader className="pb-2 flex flex-row items-center justify-between gap-2">
        <div>
          <CardTitle className="text-base">Índice Agudo : Crônico (ACWR)</CardTitle>
          <CardDescription>
            {config.movingAverageMethod.toUpperCase()} •{" "}
            {config.uncoupledChronic ? "crônica desacoplada" : "crônica acoplada"}
          </CardDescription>
        </div>
        <Badge variant="outline" className={getBadgeClasses(status.key)}>
          {status.label}
        </Badge>
      </CardHeader>
      <CardContent className="flex flex-col items-center space-y-3">
        <div className="relative w-full max-w-[270px]">
          <svg
            viewBox="0 0 280 148"
            className="w-full h-auto"
            aria-label="Medidor semicircular de ACWR"
          >
            {zones.map((zone) => {
              const p0 = polarPoint(cx, cy, r, zone.from);
              const p1 = polarPoint(cx, cy, r, zone.to);
              return (
                <path
                  key={`${zone.from}-${zone.to}`}
                  d={`M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} A ${r} ${r} 0 0 1 ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`}
                  fill="none"
                  stroke={zone.color}
                  strokeWidth={16}
                />
              );
            })}
            <g transform={`rotate(${angleDeg.toFixed(1)} ${cx} ${cy})`}>
              <line
                x1={cx}
                y1={cy}
                x2={cx}
                y2={cy - 74}
                stroke="currentColor"
                strokeWidth={3}
                strokeLinecap="round"
              />
              <circle
                cx={cx}
                cy={cy}
                r={7}
                fill="hsl(var(--background))"
                stroke="currentColor"
                strokeWidth={3}
              />
            </g>
            <text x="28" y="140" fill="hsl(var(--muted-foreground))" fontSize="10">
              0,4
            </text>
            <text x="234" y="140" fill="hsl(var(--muted-foreground))" fontSize="10">
              2,0
            </text>
          </svg>
          <div className="text-center -mt-4">
            <div className="text-3xl font-bold tracking-tight metric-number">
              {status.value !== null ? formatDecimalPtBr(status.value, 2) : "—"}
            </div>
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
              Agudo ({config.acuteWindowDays}d) ÷ Crônico ({config.chronicWindowDays}d)
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 w-full pt-1">
          <div className="rounded-xl border border-border/70 bg-muted/40 p-2 text-center">
            <div className="text-sm font-bold metric-number">{sessionsCount}</div>
            <div className="text-[10px] uppercase text-muted-foreground">
              Sessões
            </div>
          </div>
          <div className="rounded-xl border border-border/70 bg-muted/40 p-2 text-center">
            <div className="text-sm font-bold metric-number">
              {avgDuration !== null ? `${avgDuration}m` : "—"}
            </div>
            <div className="text-[10px] uppercase text-muted-foreground">
              Duração real
            </div>
          </div>
          <div className="rounded-xl border border-border/70 bg-muted/40 p-2 text-center">
            <div className="text-sm font-bold metric-number">
              {avgHr !== null ? `${avgHr}` : "—"}
            </div>
            <div className="text-[10px] uppercase text-muted-foreground">
              FC méd (bpm)
            </div>
          </div>
        </div>

        <p className="text-[11px] text-muted-foreground text-center leading-relaxed">
          Descritor de variação de carga (0,8–1,3 faixa ideal). Não substitui
          avaliação clínica nem constitui previsão de lesão.
        </p>
      </CardContent>
    </Card>
  );
}

export default function OverviewSection({
  analytics,
  config,
}: OverviewSectionProps) {
  const [hiddenSeries, setHiddenSeries] = useState<Record<string, boolean>>({});
  const { tokens: chartTokens } = useChartTheme();
  const metricLabel = getMetricLabel(config.metric);
  const metricUnit = getMetricUnit(config.metric);
  const { periodTotals, telemetrySummary } = analytics;

  const toggleSeries = (key: string) => {
    setHiddenSeries((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const chartData = analytics.dailySeries.map((point) => ({
    ...point,
    acwrRounded:
      point.acwr !== null ? Math.round(point.acwr * 100) / 100 : null,
    acuteRounded:
      point.acuteAvg !== null ? Math.round(point.acuteAvg * 10) / 10 : null,
    chronicRounded:
      point.chronicAvg !== null ? Math.round(point.chronicAvg * 10) / 10 : null,
  }));

  const deltaText =
    periodTotals.periodDeltaPercent !== null
      ? `${formatPercentPtBr(periodTotals.periodDeltaPercent, { signed: true })} vs anterior`
      : "Sem comparativo anterior";

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <AcwrGaugeCard
          status={analytics.acwrStatus}
          config={config}
          avgHr={telemetrySummary.avgHrBpm}
          avgDuration={telemetrySummary.avgDurationMinutes}
          sessionsCount={periodTotals.sessionsCount}
        />

        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          <Card className="card-fitness">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {metricLabel} no Período
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">
                {formatMetricNumber(periodTotals.metricTotal, config.metric)}{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  {metricUnit}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">{deltaText}</p>
            </CardContent>
          </Card>

          <Card className="card-fitness">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Média Aguda ({config.acuteWindowDays}d)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatMetricNumber(periodTotals.acuteAvgNow, config.metric)}{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  {metricUnit}/dia
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Fadiga recente ({config.movingAverageMethod.toUpperCase()})
              </p>
            </CardContent>
          </Card>

          <Card className="card-fitness">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Base Crônica ({config.chronicWindowDays}d)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-sky-400">
                {formatMetricNumber(periodTotals.chronicAvgNow, config.metric)}{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  {metricUnit}/dia
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {config.uncoupledChronic
                  ? "Base sem janela aguda"
                  : "Condicionamento acumulado"}
              </p>
            </CardContent>
          </Card>

          <Card className="card-fitness">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Sessões &amp; Volume Bruto
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {periodTotals.sessionsCount}{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  sessões ({periodTotals.activeDaysCount} dias ativos)
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {periodTotals.setsCount} séries •{" "}
                {formatIntegerPtBr(periodTotals.repsCount)} reps
              </p>
            </CardContent>
          </Card>

          <Card className="card-fitness">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Tonelagem Acumulada
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-emerald-400">
                {formatKg(periodTotals.tonnageKg, { suffix: false })}{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  kg
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {formatDateDisplay(analytics.startDate)} até{" "}
                {formatDateDisplay(analytics.endDate)}
              </p>
            </CardContent>
          </Card>

          <Card className="card-fitness">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Pulso Real (Bluetooth)
              </CardTitle>
              <HeartPulse className="h-4 w-4 text-rose-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {telemetrySummary.avgHrBpm !== null
                  ? `${telemetrySummary.avgHrBpm} bpm`
                  : "Sem registro"}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {telemetrySummary.sessionsWithHr > 0
                  ? `${telemetrySummary.sessionsWithHr} sessão(ões) com monitor cardíaco`
                  : "Dados exibidos apenas quando gravados em aula"}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="card-fitness lg:col-span-2">
          <CardHeader className="pb-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Activity className="h-5 w-5 text-primary" />
                  Volume Diário &amp; Médias Móveis
                </CardTitle>
                <CardDescription>
                  Dias de descanso contabilizados como zero para evitar distorção
                  nas tendências.
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant={hiddenSeries.daily ? "outline" : "secondary"}
                  onClick={() => toggleSeries("daily")}
                  className="h-7 text-xs"
                >
                  Volume diário
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={hiddenSeries.acute ? "outline" : "secondary"}
                  onClick={() => toggleSeries("acute")}
                  className="h-7 text-xs"
                >
                  MM {config.acuteWindowDays}d
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={hiddenSeries.chronic ? "outline" : "secondary"}
                  onClick={() => toggleSeries("chronic")}
                  className="h-7 text-xs"
                >
                  MM {config.chronicWindowDays}d
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-[320px] w-full">
              {analytics.sessions.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={chartData}
                    margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="overviewBarGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={chartTokens.primary} stopOpacity={0.55} />
                        <stop offset="100%" stopColor={chartTokens.primary} stopOpacity={0.18} />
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
                    {config.showAcwrOverlay && (
                      <YAxis
                        yAxisId="right"
                        orientation="right"
                        domain={[0, 2.2]}
                        stroke={chartTokens.warning}
                        tick={{ fill: chartTokens.warning, fontSize: 11 }}
                        tickLine={false}
                        axisLine={false}
                      />
                    )}
                    <RechartsTooltip
                      cursor={{ fill: chartTokens.cursorFill }}
                      content={<ModernChartTooltip />}
                    />
                    {!hiddenSeries.daily && (
                      <Bar
                        yAxisId="left"
                        dataKey="metricValue"
                        name={metricLabel}
                        fill="url(#overviewBarGrad)"
                        radius={[4, 4, 0, 0]}
                      />
                    )}
                    {!hiddenSeries.acute && (
                      <Line
                        yAxisId="left"
                        type="monotone"
                        dataKey="acuteRounded"
                        name={`MM ${config.acuteWindowDays}d`}
                        stroke={chartTokens.primary}
                        strokeWidth={2.5}
                        dot={false}
                        connectNulls={false}
                      />
                    )}
                    {!hiddenSeries.chronic && (
                      <Line
                        yAxisId="left"
                        type="monotone"
                        dataKey="chronicRounded"
                        name={`MM ${config.chronicWindowDays}d`}
                        stroke={chartTokens.secondary}
                        strokeWidth={2}
                        strokeDasharray="5 4"
                        dot={false}
                        connectNulls={false}
                      />
                    )}
                    {config.showAcwrOverlay && (
                      <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="acwrRounded"
                        name="ACWR"
                        stroke={chartTokens.warning}
                        strokeWidth={1.8}
                        dot={false}
                        connectNulls={false}
                      />
                    )}
                  </ComposedChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  Nenhum treino registrado no período selecionado.
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="card-fitness">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Sparkles className="h-5 w-5 text-primary" />
              Leitura Automática
            </CardTitle>
            <CardDescription>
              Síntese gerada apenas sobre os treinos reais do período.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {analytics.insights.map((item) => {
              const toneClass =
                item.tone === "ok"
                  ? "border-l-emerald-500"
                  : item.tone === "warn"
                    ? "border-l-amber-500"
                    : item.tone === "danger"
                      ? "border-l-rose-500"
                      : "border-l-sky-500";
              return (
                <div
                  key={item.id}
                  className={`flex items-start gap-2.5 rounded-xl border border-border/70 border-l-4 ${toneClass} bg-muted/35 p-3 text-xs leading-relaxed`}
                >
                  {item.tone === "ok" ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  ) : item.tone === "warn" || item.tone === "danger" ? (
                    <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  ) : (
                    <Info className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
                  )}
                  <span className="text-muted-foreground">
                    <TrendingUp className="hidden" />
                    {item.text}
                  </span>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
