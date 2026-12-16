# Contracts: Tema, Navegação Global e Gráficos Modernos

**Feature**: `005-modern-layout-dark-mode`  
**Date**: 2026-12-16

---

## 1. Contrato do Módulo Puro (`src/lib/themePreferences.ts`)

```ts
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
export const THEME_OPTIONS: readonly ThemeOption[];

export function normalizeThemeMode(value: unknown): ThemeMode;
export function resolveEffectiveTheme(
  mode: ThemeMode,
  systemPrefersDark: boolean,
): ResolvedTheme;
export function getChartThemeTokens(theme: ResolvedTheme): ChartThemeTokens;
export function resolveRouteMeta(pathname: string): AppRouteMeta;
```

### Garantias de Contrato
- Todas as funções são 100% puras e determinísticas, testáveis sem DOM em Vitest.
- `resolveRouteMeta` reconhece `/students/:id` dinamicamente (sem tratar `/students` como match exato errado) e oferece fallback seguro para rotas desconhecidas.
- `getChartThemeTokens("dark")` e `getChartThemeTokens("light")` garantem contraste suficiente entre texto, grade, cursor e fundo do tooltip.

---

## 2. Contratos de Componentes de Interface

### 2.1 `ThemeToggle` (`src/components/ThemeToggle.tsx`)

```ts
export interface ThemeToggleProps {
  /** "compact": dropdown discreto para barra superior/login; "cards": 3 cartões de escolha para Configurações */
  variant?: "compact" | "cards";
  align?: "start" | "end";
}
```

- Lê e atualiza `{ theme, resolvedTheme, setTheme }` de `next-themes`.
- Exibe opções em `pt-BR` (`Escuro`, `Claro`, `Sistema`) com ícones semânticos (`Moon`, `Sun`, `Monitor`) e estado ativo claramente marcado.

### 2.2 `AppHeader` (`src/components/AppHeader.tsx`)

- Renderiza `<header className="sticky top-0 z-30 ...">` responsivo para desktop e mobile dentro do layout autenticado de `src/App.tsx`.
- Contém:
  1. `<SidebarTrigger aria-label="Alternar menu lateral" />`
  2. Título e subtítulo da rota ativa via `resolveRouteMeta(location.pathname)` (subtítulo oculto em telas muito estreitas `xs` para evitar quebra)
  3. `<ThemeToggle variant="compact" align="end" />`
  4. Identidade conectada (`identity.displayName || identity.email`) e botão `Sair` integrado ao cabeçalho (substituindo o antigo botão flutuante `absolute top-4 right-4 z-50`).

### 2.3 `ChartTheme` (`src/components/charts/ChartTheme.tsx`)

```ts
export function useChartTheme(): {
  resolvedTheme: ResolvedTheme;
  tokens: ChartThemeTokens;
};

export interface ModernChartTooltipProps {
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number | string | null;
    color?: string;
    dataKey?: string;
    payload?: Record<string, unknown>;
  }>;
  label?: string | number;
  labelFormatter?: (label: string | number, payload: unknown[]) => string;
  valueFormatter?: (
    value: number | string,
    name: string,
    entry: unknown,
  ) => string;
}
```

- Reutilizado por `Dashboard.tsx` e pelos gráficos de `student-analytics/*` para tooltips, cursores, cores de grade e legendas uniformes em ambos os temas.

---

## 3. Contrato de Tokens CSS (`src/index.css` & `index.html`)

- `index.html` inclui `<html lang="pt-BR" class="dark">` e script pré-pintura que aplica ou remove `.dark` em `document.documentElement` com base em `localStorage["fittracker-theme"]` e `prefers-color-scheme`.
- `index.css` define todas as variáveis customizadas em HSL para `:root` (Light Mode) e `.dark` (Dark Mode refinado):
  - `--background`, `--foreground`, `--card`, `--card-foreground`, `--card-accent`
  - `--primary`, `--primary-foreground`, `--primary-hover`, `--fitness-orange`, `--fitness-orange-light`, `--fitness-orange-dark`
  - `--secondary`, `--secondary-foreground`, `--secondary-hover`, `--muted`, `--muted-foreground`, `--accent`, `--accent-foreground`
  - `--input`, `--input-foreground`, `--border`, `--ring`
  - `--success`, `--success-foreground`, `--warning`, `--warning-foreground`, `--destructive`, `--destructive-foreground`
  - `--popover`, `--popover-foreground`
  - `--sidebar-background`, `--sidebar-foreground`, `--sidebar-primary`, `--sidebar-primary-foreground`, `--sidebar-accent`, `--sidebar-accent-foreground`, `--sidebar-border`, `--sidebar-ring`
  - `--gradient-primary`, `--gradient-card`, `--gradient-subtle`, `--shadow-glow`, `--shadow-card`
- `@media (prefers-reduced-motion: reduce)` reduz durações de animação/transição decorativas para compatibilidade com acessibilidade do sistema operacional.
