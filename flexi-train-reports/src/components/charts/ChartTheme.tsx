import { useChartTheme } from "@/hooks/useChartTheme";
import { formatNumberPtBr } from "@/lib/numberFormat";

export interface ChartTooltipEntry {
  name?: string;
  value?: number | string | null;
  color?: string;
  dataKey?: string | number;
  payload?: Record<string, unknown>;
}

export interface ModernChartTooltipProps {
  active?: boolean;
  payload?: ChartTooltipEntry[];
  label?: string | number;
  labelFormatter?: (label: string | number, payload: ChartTooltipEntry[]) => string;
  valueFormatter?: (
    value: number | string,
    name: string,
    entry: ChartTooltipEntry,
  ) => string;
}

export function ModernChartTooltip({
  active,
  payload,
  label,
  labelFormatter,
  valueFormatter,
}: ModernChartTooltipProps) {
  const { tokens } = useChartTheme();

  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const displayLabel = labelFormatter
    ? labelFormatter(label ?? "", payload)
    : label !== undefined
      ? String(label)
      : "";

  return (
    <div
      className="rounded-xl border px-3 py-2.5 shadow-lg backdrop-blur-md"
      style={{
        backgroundColor: tokens.tooltipBg,
        borderColor: tokens.tooltipBorder,
        color: tokens.tooltipText,
      }}
    >
      {displayLabel && (
        <div
          className="mb-1.5 text-xs font-semibold"
          style={{ color: tokens.tooltipMuted }}
        >
          {displayLabel}
        </div>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => {
          const rawVal = entry.value;
          if (rawVal === null || rawVal === undefined) return null;
          const seriesName = entry.name ? String(entry.name) : String(entry.dataKey ?? "Valor");
          const formattedValue = valueFormatter
            ? valueFormatter(rawVal, seriesName, entry)
            : typeof rawVal === "number"
              ? formatNumberPtBr(rawVal)
              : String(rawVal);

          return (
            <div
              key={`${String(entry.dataKey ?? seriesName)}-${idx}`}
              className="flex items-center justify-between gap-4 text-xs"
            >
              <span className="flex items-center gap-2 min-w-0">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: entry.color || tokens.primary }}
                />
                <span className="truncate opacity-85">{seriesName}</span>
              </span>
              <span className="font-semibold metric-number tabular-nums">
                {formattedValue}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
