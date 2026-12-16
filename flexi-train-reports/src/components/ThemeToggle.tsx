import { Check, Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { THEME_OPTIONS, normalizeThemeMode, type ThemeMode } from "@/lib/themePreferences";
import { cn } from "@/lib/utils";

export interface ThemeToggleProps {
  variant?: "compact" | "cards";
  align?: "start" | "end";
}

function getThemeIcon(mode: ThemeMode) {
  switch (mode) {
    case "light":
      return Sun;
    case "system":
      return Monitor;
    default:
      return Moon;
  }
}

export default function ThemeToggle({
  variant = "compact",
  align = "end",
}: ThemeToggleProps) {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const activeMode = normalizeThemeMode(theme);
  const EffectiveIcon =
    activeMode === "system"
      ? Monitor
      : resolvedTheme === "light"
        ? Sun
        : Moon;
  const activeLabel =
    THEME_OPTIONS.find((item) => item.value === activeMode)?.label ?? "Escuro";

  if (variant === "cards") {
    return (
      <div
        className="grid grid-cols-1 sm:grid-cols-3 gap-3"
        role="radiogroup"
        aria-label="Tema do aplicativo"
      >
        {THEME_OPTIONS.map((option) => {
          const Icon = getThemeIcon(option.value);
          const isSelected = activeMode === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => setTheme(option.value)}
              className={cn(
                "group relative flex flex-col items-start gap-3 rounded-xl border p-4 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isSelected
                  ? "border-primary bg-primary/10 shadow-sm"
                  : "border-border/80 bg-card/70 hover:border-primary/40 hover:bg-muted/50",
              )}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <div
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-lg border transition-colors",
                    isSelected
                      ? "border-primary/30 bg-primary text-primary-foreground"
                      : "border-border bg-muted/70 text-muted-foreground group-hover:text-foreground",
                  )}
                >
                  <Icon className="h-4 w-4" />
                </div>
                {isSelected && (
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Check className="h-3 w-3" />
                  </span>
                )}
              </div>

              {/* Mini preview bar illustrating theme palette */}
              <div
                aria-hidden="true"
                className={cn(
                  "flex w-full items-center gap-1.5 rounded-lg border p-2",
                  option.value === "light"
                    ? "border-slate-200 bg-slate-50"
                    : option.value === "dark"
                      ? "border-slate-800 bg-slate-950"
                      : "border-border bg-gradient-to-r from-slate-950 via-slate-900 to-slate-100",
                )}
              >
                <span className="h-2.5 w-2.5 rounded-full bg-primary" />
                <span
                  className={cn(
                    "h-2 flex-1 rounded-full",
                    option.value === "light"
                      ? "bg-slate-300"
                      : option.value === "dark"
                        ? "bg-slate-700"
                        : "bg-slate-400/60",
                  )}
                />
              </div>

              <div className="space-y-1">
                <div className="text-sm font-semibold text-foreground">
                  {option.label}
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {option.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label={`Alternar tema (atual: ${activeLabel})`}
          className="h-8 gap-2 rounded-lg border-border/80 bg-card/80 px-2.5 text-xs font-medium text-foreground hover:bg-muted/80"
        >
          <EffectiveIcon className="h-3.5 w-3.5 text-primary" />
          <span className="hidden sm:inline">{activeLabel}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} className="w-44">
        {THEME_OPTIONS.map((option) => {
          const Icon = getThemeIcon(option.value);
          const isSelected = activeMode === option.value;
          return (
            <DropdownMenuItem
              key={option.value}
              onClick={() => setTheme(option.value)}
              className="flex items-center justify-between gap-2 cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Icon className="h-4 w-4 text-muted-foreground" />
                <span>{option.label}</span>
              </span>
              {isSelected && <Check className="h-3.5 w-3.5 text-primary" />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
