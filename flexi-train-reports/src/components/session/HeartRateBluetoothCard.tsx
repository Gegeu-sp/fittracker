import { useEffect, type MutableRefObject } from "react";
import { Bluetooth, BluetoothConnected, BluetoothOff, HeartPulse, RotateCcw, Zap } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useBluetoothHeartRate } from "@/hooks/useBluetoothHeartRate";
import type { HeartRateSessionSummary } from "@/lib/heartRateBluetooth";

interface HeartRateBluetoothCardProps {
  hrSummaryRef: MutableRefObject<HeartRateSessionSummary>;
  resetSignal?: number;
}

const HeartRateBluetoothCard = ({
  hrSummaryRef,
  resetSignal = 0,
}: HeartRateBluetoothCardProps) => {
  const { status, deviceName, summary, errorMessage, connect, disconnect, resetSummary } =
    useBluetoothHeartRate();

  useEffect(() => {
    hrSummaryRef.current = summary;
  }, [summary, hrSummaryRef]);

  useEffect(() => {
    if (resetSignal > 0) {
      resetSummary();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetSignal]);

  const statusLabel =
    status === "connected"
      ? "Conectado"
      : status === "connecting"
        ? "Conectando..."
        : status === "unsupported"
          ? "Indisponível"
          : "Desconectado";

  const statusBadgeClass =
    status === "connected"
      ? "border-green-500/40 text-green-500"
      : status === "connecting"
        ? "border-amber-500/40 text-amber-500"
        : "border-muted-foreground/30 text-muted-foreground";

  return (
    <Card className="card-fitness flex flex-col justify-between">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 text-lg">
          <span className="flex items-center gap-2">
            <HeartPulse
              className={`h-5 w-5 ${
                status === "connected" ? "text-red-500 animate-pulse" : "text-primary"
              }`}
            />
            Monitor Cardíaco (Bluetooth)
          </span>
          <Badge variant="outline" className={statusBadgeClass}>
            {statusLabel}
          </Badge>
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-5 flex-1 flex flex-col justify-between">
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

            <div className="grid grid-cols-3 gap-3 tabular-nums">
              <div className="rounded-lg bg-primary/10 p-3 text-center">
                <div className="text-xl font-bold text-primary">
                  {summary.avgBpm !== null ? summary.avgBpm : "--"}
                </div>
                <div className="text-xs text-muted-foreground">Média BPM</div>
              </div>
              <div className="rounded-lg bg-primary/10 p-3 text-center">
                <div className="text-xl font-bold text-primary">
                  {summary.maxBpm !== null ? summary.maxBpm : "--"}
                </div>
                <div className="text-xs text-muted-foreground">Máxima BPM</div>
              </div>
              <div className="rounded-lg bg-primary/10 p-3 text-center">
                <div className="text-xl font-bold text-primary">{summary.sampleCount}</div>
                <div className="text-xs text-muted-foreground">Leituras</div>
              </div>
            </div>

            {errorMessage && (
              <p className="text-xs text-destructive text-center">{errorMessage}</p>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              {status === "connected" ? (
                <Button
                  type="button"
                  variant="destructive"
                  onClick={disconnect}
                  className="flex-1 min-w-[160px]"
                >
                  <BluetoothConnected className="h-4 w-4 mr-2" />
                  Desconectar Sensor
                </Button>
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
