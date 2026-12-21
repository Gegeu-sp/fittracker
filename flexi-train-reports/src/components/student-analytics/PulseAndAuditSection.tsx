import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Clock,
  HeartPulse,
  ShieldCheck,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { StudentAnalyticsResult } from "@/lib/studentAnalytics";
import { formatDateDisplay } from "@/lib/utils";
import { formatNumberPtBr } from "@/lib/numberFormat";
import { useChartTheme } from "@/hooks/useChartTheme";
import { ModernChartTooltip } from "@/components/charts/ChartTheme";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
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

interface PulseAndAuditSectionProps {
  analytics: StudentAnalyticsResult;
}

export default function PulseAndAuditSection({
  analytics,
}: PulseAndAuditSectionProps) {
  const { tokens: chartTokens } = useChartTheme();
  const [openAuditIds, setOpenAuditIds] = useState<Record<string, boolean>>({});
  const { telemetrySummary } = analytics;

  const toggleAudit = (id: string) => {
    setOpenAuditIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const hrSessions = [...analytics.sessions]
    .reverse()
    .filter((s) => s.telemetry.hasHeartRate || s.telemetry.hasDuration)
    .map((s) => ({
      dateLabel: formatDateDisplay(s.date).slice(0, 5),
      avgHr: s.telemetry.avgHrBpm,
      maxHr: s.telemetry.maxHrBpm,
      durationMin: s.telemetry.durationMinutes,
    }));

  const auditWarnCount = analytics.auditChecks.filter(
    (c) => c.status === "warn",
  ).length;

  return (
    <div className="space-y-6">
      <Card className="card-fitness">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <HeartPulse className="h-5 w-5 text-rose-400" />
                Pulso Cardíaco &amp; Duração Real das Sessões
              </CardTitle>
              <CardDescription>
                Extraído exclusivamente de sessões registradas com cronômetro e
                monitor cardíaco Bluetooth na aba Sessão de Treino.
              </CardDescription>
            </div>
            <Badge variant="outline">
              {telemetrySummary.sessionsWithHr}/{telemetrySummary.totalSessions}{" "}
              com FC
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {telemetrySummary.sessionsWithHr === 0 &&
          telemetrySummary.sessionsWithDuration === 0 ? (
            <Alert>
              <HeartPulse className="h-4 w-4" />
              <AlertTitle>Nenhuma telemetria cardíaca ou de duração no período</AlertTitle>
              <AlertDescription>
                Os treinos deste período não possuem duração nem leituras de
                monitor cardíaco Bluetooth salvas nas observações. Para manter
                total transparência, o FitTracker não simula nem inventa dados
                fictícios — ao finalizar aulas pela aba{" "}
                <strong>Sessão de Treino</strong>, essas métricas passam a
                aparecer aqui automaticamente.
              </AlertDescription>
            </Alert>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="rounded-lg border border-border/60 bg-background/40 p-3">
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Clock className="h-3.5 w-3.5 text-primary" />
                    Duração Média Real
                  </div>
                  <div className="text-xl font-bold mt-1">
                    {telemetrySummary.avgDurationMinutes !== null
                      ? `${telemetrySummary.avgDurationMinutes} min`
                      : "—"}
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {telemetrySummary.sessionsWithDuration} sessão(ões)
                  </p>
                </div>

                <div className="rounded-xl border border-border/70 bg-muted/40 p-3">
                  <div className="text-xs text-muted-foreground">
                    FC Média Real
                  </div>
                  <div className="text-xl font-bold text-rose-600 dark:text-rose-400 mt-1 metric-number">
                    {telemetrySummary.avgHrBpm !== null
                      ? `${telemetrySummary.avgHrBpm} bpm`
                      : "—"}
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Média das aulas monitoradas
                  </p>
                </div>

                <div className="rounded-xl border border-border/70 bg-muted/40 p-3">
                  <div className="text-xs text-muted-foreground">
                    Pico Máximo Real
                  </div>
                  <div className="text-xl font-bold text-amber-600 dark:text-amber-400 mt-1 metric-number">
                    {telemetrySummary.maxHrBpm !== null
                      ? `${telemetrySummary.maxHrBpm} bpm`
                      : "—"}
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Maior frequência no período
                  </p>
                </div>

                <div className="rounded-xl border border-border/70 bg-muted/40 p-3">
                  <div className="text-xs text-muted-foreground">
                    Amostras Bluetooth
                  </div>
                  <div className="text-xl font-bold mt-1 metric-number">
                    {telemetrySummary.totalHrSamples}
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Leituras reais acumuladas
                  </p>
                </div>
              </div>

              {hrSessions.some((h) => h.avgHr !== null) && (
                <div className="h-[240px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={hrSessions}
                      margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke={chartTokens.gridStroke}
                      />
                      <XAxis
                        dataKey="dateLabel"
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
                      <Bar
                        dataKey="avgHr"
                        name="FC Média (bpm)"
                        fill={chartTokens.danger}
                        radius={[5, 5, 0, 0]}
                      />
                      <Bar
                        dataKey="maxHr"
                        name="FC Máx (bpm)"
                        fill={chartTokens.warning}
                        radius={[5, 5, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}

              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Leituras de frequência cardíaca em treino de força refletem
                picos entre séries e recuperação; utilize apenas para
                acompanhamento relativo entre aulas, nunca como avaliação
                clínica.
              </p>
            </>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="card-fitness">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
              Reconciliação da Somatória (3 Caminhos)
            </CardTitle>
            <CardDescription>
              Confere se a soma série a série, agregação diária e agregação
              semanal coincidem dentro de 0,01.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Métrica</TableHead>
                  <TableHead className="text-right">Série a série</TableHead>
                  <TableHead className="text-right">Diário</TableHead>
                  <TableHead className="text-right">Semanal</TableHead>
                  <TableHead className="text-right">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {analytics.reconciliation.map((row) => (
                  <TableRow key={row.metricLabel}>
                    <TableCell className="text-xs font-medium">
                      {row.metricLabel} ({row.unit})
                    </TableCell>
                    <TableCell className="text-right text-xs">
                      {formatNumberPtBr(row.bySetTotal)}
                    </TableCell>
                    <TableCell className="text-right text-xs">
                      {formatNumberPtBr(row.byDailyTotal)}
                    </TableCell>
                    <TableCell className="text-right text-xs">
                      {formatNumberPtBr(row.byWeeklyTotal)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge
                        variant="outline"
                        className={
                          row.matches
                            ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : "border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-300"
                        }
                      >
                        {row.matches ? "Confere" : "Diverge"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="card-fitness">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="text-lg">
                  Verificações Automáticas de Auditoria
                </CardTitle>
                <CardDescription>
                  Clique em cada item para conferir o detalhe técnico.
                </CardDescription>
              </div>
              <Badge
                variant="outline"
                className={
                  auditWarnCount > 0
                    ? "border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                    : "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                }
              >
                {analytics.auditChecks.length - auditWarnCount} OK •{" "}
                {auditWarnCount} aviso(s)
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {analytics.auditChecks.map((check) => {
              const isOpen = Boolean(openAuditIds[check.id]);
              return (
                <div
                  key={check.id}
                  className="rounded-lg border border-border/60 bg-background/40 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => toggleAudit(check.id)}
                    className="flex w-full items-center justify-between gap-2 p-3 text-left text-xs hover:bg-muted/30 transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {check.status === "ok" ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                      ) : (
                        <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
                      )}
                      <span className="font-medium truncate">{check.title}</span>
                    </div>
                    <ChevronDown
                      className={`h-4 w-4 text-muted-foreground shrink-0 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-3 pb-3 pl-9 text-xs text-muted-foreground leading-relaxed">
                      {check.detail}
                    </div>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
