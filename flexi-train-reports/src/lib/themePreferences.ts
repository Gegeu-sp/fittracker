export type ThemeMode = "dark" | "light" | "system";
export type ResolvedTheme = "dark" | "light";

export interface ThemeOption {
  value: ThemeMode;
  label: string;
  description: string;
}

export interface ChartThemeTokens {
  gridStroke: string;
  axisTickColor: string;
  cursorFill: string;
  tooltipBg: string;
  tooltipBorder: string;
  tooltipText: string;
  tooltipMuted: string;
  primary: string;
  primarySoft: string;
  secondary: string;
  tertiary: string;
  success: string;
  warning: string;
  danger: string;
  acwrZones: {
    low: string;
    optimal: string;
    caution: string;
    risk: string;
  };
}

export interface AppRouteMeta {
  title: string;
  subtitle: string;
  badge?: string;
}

export const THEME_STORAGE_KEY = "fittracker-theme";
export const DEFAULT_THEME_MODE: ThemeMode = "dark";

export const THEME_OPTIONS: readonly ThemeOption[] = [
  {
    value: "dark",
    label: "Escuro",
    description: "Superfícies escuras em camadas com alto contraste e conforto visual",
  },
  {
    value: "light",
    label: "Claro",
    description: "Interface clara e luminosa ideal para ambientes bem iluminados",
  },
  {
    value: "system",
    label: "Sistema",
    description: "Acompanha automaticamente o tema claro ou escuro do dispositivo",
  },
] as const;

export function normalizeThemeMode(value: unknown): ThemeMode {
  if (value === "dark" || value === "light" || value === "system") {
    return value;
  }
  return DEFAULT_THEME_MODE;
}

export function resolveEffectiveTheme(
  mode: ThemeMode,
  systemPrefersDark: boolean,
): ResolvedTheme {
  if (mode === "system") {
    return systemPrefersDark ? "dark" : "light";
  }
  return mode;
}

const DARK_CHART_TOKENS: ChartThemeTokens = {
  gridStroke: "rgba(148, 163, 184, 0.14)",
  axisTickColor: "#94a3b8",
  cursorFill: "rgba(255, 149, 26, 0.08)",
  tooltipBg: "rgba(15, 20, 32, 0.96)",
  tooltipBorder: "rgba(148, 163, 184, 0.24)",
  tooltipText: "#f8fafc",
  tooltipMuted: "#94a3b8",
  primary: "#ff951a",
  primarySoft: "rgba(255, 149, 26, 0.28)",
  secondary: "#38bdf8",
  tertiary: "#a855f7",
  success: "#22c55e",
  warning: "#f59e0b",
  danger: "#ef4444",
  acwrZones: {
    low: "rgba(56, 189, 248, 0.08)",
    optimal: "rgba(34, 197, 94, 0.10)",
    caution: "rgba(245, 158, 11, 0.11)",
    risk: "rgba(239, 68, 68, 0.11)",
  },
};

const LIGHT_CHART_TOKENS: ChartThemeTokens = {
  gridStroke: "rgba(15, 23, 42, 0.09)",
  axisTickColor: "#475569",
  cursorFill: "rgba(234, 88, 12, 0.07)",
  tooltipBg: "rgba(255, 255, 255, 0.98)",
  tooltipBorder: "rgba(203, 213, 225, 0.9)",
  tooltipText: "#0f172a",
  tooltipMuted: "#64748b",
  primary: "#ea580c",
  primarySoft: "rgba(234, 88, 12, 0.22)",
  secondary: "#0284c7",
  tertiary: "#7c3aed",
  success: "#16a34a",
  warning: "#d97706",
  danger: "#dc2626",
  acwrZones: {
    low: "rgba(2, 132, 199, 0.07)",
    optimal: "rgba(22, 163, 74, 0.08)",
    caution: "rgba(217, 119, 6, 0.09)",
    risk: "rgba(220, 38, 38, 0.09)",
  },
};

export function getChartThemeTokens(theme: ResolvedTheme): ChartThemeTokens {
  return theme === "light" ? LIGHT_CHART_TOKENS : DARK_CHART_TOKENS;
}

export function resolveRouteMeta(pathname: string): AppRouteMeta {
  if (pathname === "/") {
    return {
      title: "Visão Geral",
      subtitle: "Resumo operacional de alunos, treinos e carga semanal",
    };
  }
  if (pathname === "/students") {
    return {
      title: "Alunos",
      subtitle: "Cadastro, acompanhamento e status dos seus alunos",
    };
  }
  if (pathname.startsWith("/students/")) {
    return {
      title: "Ficha do Aluno",
      subtitle: "Controle de carga, 1RM, Prilepin e extração por período",
      badge: "Analytics",
    };
  }
  if (pathname.startsWith("/session")) {
    return {
      title: "Sessão de Treino",
      subtitle: "Cronômetro, descanso, frequência cardíaca e parser ao vivo",
      badge: "Ao vivo",
    };
  }
  if (pathname.startsWith("/parser")) {
    return {
      title: "Parser Inteligente",
      subtitle: "Estruture treinos em texto e calcule volume automaticamente",
    };
  }
  if (pathname.startsWith("/workouts")) {
    return {
      title: "Histórico de Treinos",
      subtitle: "Consulta, edição e reaproveitamento de sessões salvas",
    };
  }
  if (pathname.startsWith("/reports")) {
    return {
      title: "Relatórios",
      subtitle: "Consolidação por período, alunos mais ativos e exercícios",
    };
  }
  if (pathname.startsWith("/settings")) {
    return {
      title: "Configurações",
      subtitle: "Aparência do sistema e integração WhatsApp",
    };
  }
  return {
    title: "FitTracker Pro",
    subtitle: "Sistema de gestão de treinos e relatórios",
  };
}
