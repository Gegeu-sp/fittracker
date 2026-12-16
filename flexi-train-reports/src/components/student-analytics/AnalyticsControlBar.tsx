import { useState } from "react";
import { Calendar, ChevronDown, ChevronUp, SlidersHorizontal } from "lucide-react";
import type {
  AnalyticsConfig,
  MovingAverageMethod,
  OneRmFormula,
  PeriodPreset,
  VolumeMetric,
} from "@/lib/studentAnalytics";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

interface AnalyticsControlBarProps {
  config: AnalyticsConfig;
  onChange: (next: AnalyticsConfig) => void;
  dateRangeError: string | null;
  totalFilteredWorkouts: number;
  totalAllWorkouts: number;
  startDate: string;
  endDate: string;
}

const PERIOD_OPTIONS: { value: PeriodPreset; label: string }[] = [
  { value: "28d", label: "28 dias" },
  { value: "56d", label: "56 dias" },
  { value: "84d", label: "84 dias" },
  { value: "all", label: "Todo histórico" },
  { value: "custom", label: "Personalizado" },
];

const METRIC_OPTIONS: { value: VolumeMetric; label: string }[] = [
  { value: "tonnage", label: "Tonelagem (kg)" },
  { value: "sets", label: "Séries" },
  { value: "reps", label: "Repetições" },
];

export default function AnalyticsControlBar({
  config,
  onChange,
  dateRangeError,
  totalFilteredWorkouts,
  totalAllWorkouts,
  startDate,
  endDate,
}: AnalyticsControlBarProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const handlePeriodChange = (preset: PeriodPreset) => {
    if (preset === "custom") {
      onChange({
        ...config,
        periodPreset: "custom",
        customStartDate: config.customStartDate || startDate,
        customEndDate: config.customEndDate || endDate,
      });
      return;
    }
    onChange({ ...config, periodPreset: preset });
  };

  const handleAcuteChange = (raw: string) => {
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isFinite(parsed)) return;
    const acute = Math.max(3, Math.min(14, parsed));
    const chronic =
      config.chronicWindowDays <= acute
        ? Math.min(42, acute + 7)
        : config.chronicWindowDays;
    onChange({
      ...config,
      acuteWindowDays: acute,
      chronicWindowDays: chronic,
    });
  };

  const handleChronicChange = (raw: string) => {
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isFinite(parsed)) return;
    const chronic = Math.max(14, Math.min(42, parsed));
    const acute =
      config.acuteWindowDays >= chronic
        ? Math.max(3, chronic - 7)
        : config.acuteWindowDays;
    onChange({
      ...config,
      acuteWindowDays: acute,
      chronicWindowDays: chronic,
    });
  };

  const handleTargetChange = (
    key: "mev" | "mav" | "mrv",
    raw: string,
  ) => {
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isFinite(parsed)) return;
    const value = Math.max(1, Math.min(40, parsed));
    const next = { ...config.weeklySetTargets, [key]: value };
    if (next.mev > next.mav) next.mav = next.mev;
    if (next.mav > next.mrv) next.mrv = next.mav;
    onChange({ ...config, weeklySetTargets: next });
  };

  return (
    <Card className="card-fitness border-primary/15">
      <CardContent className="p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              <Calendar className="h-3.5 w-3.5 text-primary" />
              Período de Análise
              <Badge variant="outline" className="ml-1 font-normal">
                {totalFilteredWorkouts} de {totalAllWorkouts} sessões
              </Badge>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PERIOD_OPTIONS.map((opt) => (
                <Button
                  key={opt.value}
                  type="button"
                  size="sm"
                  variant={
                    config.periodPreset === opt.value ? "default" : "outline"
                  }
                  onClick={() => handlePeriodChange(opt.value)}
                  className={
                    config.periodPreset === opt.value
                      ? "bg-primary text-primary-foreground font-semibold"
                      : ""
                  }
                >
                  {opt.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs uppercase tracking-wider text-muted-foreground">
                Métrica Principal
              </Label>
              <div className="flex flex-wrap gap-1.5">
                {METRIC_OPTIONS.map((opt) => (
                  <Button
                    key={opt.value}
                    type="button"
                    size="sm"
                    variant={
                      config.metric === opt.value ? "secondary" : "outline"
                    }
                    onClick={() => onChange({ ...config, metric: opt.value })}
                    className={
                      config.metric === opt.value
                        ? "border-primary/50 text-primary font-semibold"
                        : ""
                    }
                  >
                    {opt.label}
                  </Button>
                ))}
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowAdvanced((prev) => !prev)}
              className="gap-1.5 shrink-0"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Parâmetros
              {showAdvanced ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </Button>
          </div>
        </div>

        {config.periodPreset === "custom" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-border/60">
            <div className="space-y-1">
              <Label htmlFor="analytics-start-date" className="text-xs">
                Data inicial
              </Label>
              <Input
                id="analytics-start-date"
                type="date"
                value={config.customStartDate || startDate}
                onChange={(e) =>
                  onChange({ ...config, customStartDate: e.target.value })
                }
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="analytics-end-date" className="text-xs">
                Data final
              </Label>
              <Input
                id="analytics-end-date"
                type="date"
                value={config.customEndDate || endDate}
                onChange={(e) =>
                  onChange({ ...config, customEndDate: e.target.value })
                }
              />
            </div>
          </div>
        )}

        {dateRangeError && (
          <Alert variant="destructive">
            <AlertDescription>{dateRangeError}</AlertDescription>
          </Alert>
        )}

        {showAdvanced && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-3 border-t border-border/60">
            <div className="space-y-1.5">
              <Label htmlFor="acute-window" className="text-xs">
                Janela aguda (3–14 dias)
              </Label>
              <Input
                id="acute-window"
                type="number"
                min={3}
                max={14}
                value={config.acuteWindowDays}
                onChange={(e) => handleAcuteChange(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="chronic-window" className="text-xs">
                Janela crônica (14–42 dias)
              </Label>
              <Input
                id="chronic-window"
                type="number"
                min={14}
                max={42}
                value={config.chronicWindowDays}
                onChange={(e) => handleChronicChange(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Método da média móvel</Label>
              <Select
                value={config.movingAverageMethod}
                onValueChange={(value: MovingAverageMethod) =>
                  onChange({ ...config, movingAverageMethod: value })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sma">Média móvel simples (SMA)</SelectItem>
                  <SelectItem value="ewma">
                    Exponencial ponderada (EWMA)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Fórmula de 1RM</Label>
              <Select
                value={config.oneRmFormula}
                onValueChange={(value: OneRmFormula) =>
                  onChange({ ...config, oneRmFormula: value })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="epley">Epley — w(1 + r/30)</SelectItem>
                  <SelectItem value="brzycki">
                    Brzycki — 36w / (37 − r)
                  </SelectItem>
                  <SelectItem value="lombardi">
                    Lombardi — w · r^0,10
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-lg border border-border/60 p-2.5">
              <Label htmlFor="uncoupled-switch" className="text-xs cursor-pointer">
                Crônica desacoplada
              </Label>
              <Switch
                id="uncoupled-switch"
                checked={config.uncoupledChronic}
                onCheckedChange={(checked) =>
                  onChange({ ...config, uncoupledChronic: checked })
                }
              />
            </div>

            <div className="flex items-center justify-between gap-2 rounded-lg border border-border/60 p-2.5">
              <Label htmlFor="acwr-overlay-switch" className="text-xs cursor-pointer">
                Sobrepor ACWR no volume
              </Label>
              <Switch
                id="acwr-overlay-switch"
                checked={config.showAcwrOverlay}
                onCheckedChange={(checked) =>
                  onChange({ ...config, showAcwrOverlay: checked })
                }
              />
            </div>

            <div className="grid grid-cols-3 gap-2 sm:col-span-2">
              <div className="space-y-1">
                <Label htmlFor="target-mev" className="text-[11px]">
                  MEV (séries)
                </Label>
                <Input
                  id="target-mev"
                  type="number"
                  min={1}
                  max={30}
                  value={config.weeklySetTargets.mev}
                  onChange={(e) => handleTargetChange("mev", e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="target-mav" className="text-[11px]">
                  MAV (séries)
                </Label>
                <Input
                  id="target-mav"
                  type="number"
                  min={2}
                  max={35}
                  value={config.weeklySetTargets.mav}
                  onChange={(e) => handleTargetChange("mav", e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="target-mrv" className="text-[11px]">
                  MRV (séries)
                </Label>
                <Input
                  id="target-mrv"
                  type="number"
                  min={4}
                  max={40}
                  value={config.weeklySetTargets.mrv}
                  onChange={(e) => handleTargetChange("mrv", e.target.value)}
                />
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
