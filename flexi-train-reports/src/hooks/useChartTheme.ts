import { useTheme } from "next-themes";
import {
  getChartThemeTokens,
  type ChartThemeTokens,
  type ResolvedTheme,
} from "@/lib/themePreferences";

export function useChartTheme(): {
  resolvedTheme: ResolvedTheme;
  tokens: ChartThemeTokens;
} {
  const { resolvedTheme } = useTheme();
  const effective: ResolvedTheme = resolvedTheme === "light" ? "light" : "dark";
  return {
    resolvedTheme: effective,
    tokens: getChartThemeTokens(effective),
  };
}
