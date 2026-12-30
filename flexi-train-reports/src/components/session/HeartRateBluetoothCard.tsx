import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import {
  Bluetooth,
  BluetoothConnected,
  BluetoothOff,
  ChevronDown,
  ChevronUp,
  HeartPulse,
  RefreshCw,
  RotateCcw,
  Zap,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useBluetoothHeartRate } from "@/hooks/useBluetoothHeartRate";
import type { HeartRateSessionSummary } from "@/lib/heartRateBluetooth";

interface HeartRateBluetoothCardProps {
  hrSummaryRef: MutableRefObject<HeartRateSessionSummary>;
  initialSummary?: HeartRateSessionSummary | null;
  onSummaryChange?: (summary: HeartRateSessionSummary) => void;
  resetSignal?: number;
}

const HeartRateSparkline = ({ samples }: { samples: number[] }) => {
  const pathData = useMemo(() => {
    if (samples.length < 2) return null;
    const width = 280;
    const height = 44;
    const min = Math.min(...samples);
    const max = Math.max(...samples);
    const range = Math.max(10, max - min);

    const points = samples.map((val, idx) => {
      const x = (idx / (samples.length - 1)) * width;
      const y = height - 4 - ((val - min) / range) * (height - 8);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });

    return { width, height, points: points.join(" ") };
  }, [samples]);

  if (!pathData) return null;

  return (
    <div className="rounded-lg border border-border/60 bg-background/40 px-3 py-2">
      <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-1">
        <span>Variação recente</span>
        <span className="tabular-nums">{samples.length} amostras</span>
      </div>
      <svg
        viewBox={`0 0 ${pathData.width} ${pathData.height}`}
        className="w-full h-11 overflow-visible"
        role="img"
        aria-label="Gráfico de variação recente da frequência cardíaca"
      >
        <polyline
          fill="none"
          stroke="hsl(var(--primary))"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={pathData.points}
        />
      </svg>
    </div>
  );
};

const HeartRateBluetoothCard = ({
  hrSummaryRef,
  initialSummary,
  onSummaryChange,
  resetSignal = 0,
}: HeartRateBluetoothCardProps) => {
  const {
    status,
    deviceName,
    canReconnect,
    reconnectAttempt,
    summary,
    errorMessage,
    connect,
    reconnect,
    disconnect,
    resetSummary,
    hydrateSummaryIfEmpty,
  } = useBluetoothHeartRate();

  const hydratedRef = useRef(false);
  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    hydrateSummaryIfEmpty(initialSummary);
  }, [hydrateSummaryIfEmpty, initialSummary]);

  useEffect(() => {
    hrSummaryRef.current = summary;
    onSummaryChange?.(summary);
  }, [summary, hrSummaryRef, onSummaryChange]);

  useEffect(() => {
    if (resetSignal > 0) {
      resetSummary();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetSignal]);

  const statusLabel =
    status === "connected"
      ? "Conectado"
      : status === "reconnecting"
        ? `Reconectando${reconnectAttempt > 0 ? ` (${reconnectAttempt})` : "..."}`
        : status === "connecting"
          ? "Conectando..."
          : status === "unsupported"
            ? "Indisponível"
            : "Desconectado";

  const statusBadgeClass =
    status === "connected"
      ? "border-green-500/40 text-green-500"
      : status === "connecting" || status === "reconnecting"
        ? "border-amber-500/40 text-amber-500"
        : "border-muted-foreground/30 text-muted-foreground";

  const recentSamples = summary.recentSamples ?? [];
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const isCompactEligible = status === "disconnected" || status === "unsupported";
  const hideBodyOnMobile = isCompactEligible && !mobileExpanded;

  return (
    <Card className="card-fitness flex flex-col justify-between">
      <CardHeader className={hideBodyOnMobile ? "py-3 lg:pb-3 lg:pt-6" : "pb-3"}>
        <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base lg:text-lg">
          <span className="flex items-center gap-2">
            <HeartPulse
              className={`h-5 w-5 ${
                status === "connected" ? "text-red-500 animate-pulse" : "text-primary"
              }`}
            />
            Monitor Cardíaco (Bluetooth)
          </span>
          <div className="flex items-center gap-1.5">
            <Badge variant="outline" className={statusBadgeClass}>
              {statusLabel}
            </Badge>
            {isCompactEligible && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setMobileExpanded((prev) => !prev)}
                className="lg:hidden h-7 px-2 text-xs text-primary"
              >
                {mobileExpanded ? (
                  <>
                    Recolher
                    <ChevronUp className="ml-1 h-3.5 w-3.5" />
                  </>
                ) : (
                  <>
                    {status === "unsupported" ? "Info" : "Conectar"}
                    <ChevronDown className="ml-1 h-3.5 w-3.5" />
                  </>
                )}
              </Button>
            )}
          </div>
        </CardTitle>
      </CardHeader>

      <CardContent
        className={`space-y-4 flex-1 flex-col justify-between ${
          hideBodyOnMobile ? "hidden lg:flex" : "flex"
        }`}
      >
        {status === "unsupported" ? (
          <Alert className="border-amber-500/30 bg-amber-500/10">
            <BluetoothOff className="h-4 w-4 text-amber-500" />
            <AlertDescription className="text-sm text-muted-foreground">
              Seu navegador ou contexto atual não oferece suporte a Web Bluetooth. Utilize Chrome ou
              Edge em ambiente seguro (HTTPS ou localhost) para parear cintas cardíacas BLE. Os
              demais controles da sessão funcionam normalmente.
            </AlertDescription>
          </Alert>
        ) : (
          <>
            <div className="rounded-lg border border-border bg-secondary/10 p-4 text-center space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {deviceName ? `Sensor: ${deviceName}` : "Frequência Cardíaca em Tempo Real"}
              </div>
              <div className="flex items-baseline justify-center gap-2 tabular-nums">
                <span className="text-5xl font-bold text-foreground">
                  {summary.currentBpm !== null ? summary.currentBpm : "--"}
                </span>
                <span className="text-sm font-medium text-muted-foreground">BPM</span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 tabular-nums">
              <div className="rounded-lg bg-primary/10 p-2.5 text-center">
                <div className="text-lg font-bold text-primary">
                  {summary.minBpm !== null ? summary.minBpm : "--"}
                </div>
                <div className="text-[11px] text-muted-foreground">Mínima BPM</div>
              </div>
              <div className="rounded-lg bg-primary/10 p-2.5 text-center">
                <div className="text-lg font-bold text-primary">
                  {summary.avgBpm !== null ? summary.avgBpm : "--"}
                </div>
                <div className="text-[11px] text-muted-foreground">Média BPM</div>
              </div>
              <div className="rounded-lg bg-primary/10 p-2.5 text-center">
                <div className="text-lg font-bold text-primary">
                  {summary.maxBpm !== null ? summary.maxBpm : "--"}
                </div>
                <div className="text-[11px] text-muted-foreground">Máxima BPM</div>
              </div>
              <div className="rounded-lg bg-primary/10 p-2.5 text-center">
                <div className="text-lg font-bold text-primary">{summary.sampleCount}</div>
                <div className="text-[11px] text-muted-foreground">Leituras</div>
              </div>
            </div>

            {recentSamples.length >= 2 && <HeartRateSparkline samples={recentSamples} />}

            {errorMessage && (
              <p className="text-xs text-destructive text-center">{errorMessage}</p>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              {status === "connected" || status === "reconnecting" ? (
                <Button
                  type="button"
                  variant="destructive"
                  onClick={disconnect}
                  className="flex-1 min-w-[160px]"
                >
                  <BluetoothConnected className="h-4 w-4 mr-2" />
                  {status === "reconnecting" ? "Cancelar Reconexão" : "Desconectar Sensor"}
                </Button>
              ) : canReconnect ? (
                <>
                  <Button
                    type="button"
                    onClick={reconnect}
                    disabled={status === "connecting"}
                    className="btn-fitness flex-1 min-w-[140px]"
                  >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Reconectar
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={connect}
                    disabled={status === "connecting"}
                    className="border-primary/30 hover:bg-primary/10"
                  >
                    <Bluetooth className="h-4 w-4 mr-2" />
                    Outro Sensor
                  </Button>
                </>
              ) : (
                <Button
                  type="button"
                  onClick={connect}
                  disabled={status === "connecting"}
                  className="btn-fitness flex-1 min-w-[160px]"
                >
                  {status === "connecting" ? (
                    <>
                      <Zap className="h-4 w-4 mr-2 animate-spin" />
                      Conectando...
                    </>
                  ) : (
                    <>
                      <Bluetooth className="h-4 w-4 mr-2" />
                      Conectar Monitor Cardíaco
                    </>
                  )}
                </Button>
              )}

              <Button
                type="button"
                variant="outline"
                onClick={resetSummary}
                disabled={summary.sampleCount === 0}
                className="border-primary/30 hover:bg-primary/10"
              >
                <RotateCcw className="h-4 w-4 mr-2" />
                Zerar Médias
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default HeartRateBluetoothCard;
