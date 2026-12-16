import { describe, expect, it } from "vitest";
import {
  DEFAULT_THEME_MODE,
  THEME_OPTIONS,
  THEME_STORAGE_KEY,
  getChartThemeTokens,
  normalizeThemeMode,
  resolveEffectiveTheme,
  resolveRouteMeta,
} from "../themePreferences";

describe("themePreferences", () => {
  it("normalizes theme values and falls back to default dark mode", () => {
    expect(THEME_STORAGE_KEY).toBe("fittracker-theme");
    expect(DEFAULT_THEME_MODE).toBe("dark");
    expect(THEME_OPTIONS.map((opt) => opt.value)).toEqual([
      "dark",
      "light",
      "system",
    ]);

    expect(normalizeThemeMode("dark")).toBe("dark");
    expect(normalizeThemeMode("light")).toBe("light");
    expect(normalizeThemeMode("system")).toBe("system");
    expect(normalizeThemeMode(null)).toBe("dark");
    expect(normalizeThemeMode(undefined)).toBe("dark");
    expect(normalizeThemeMode("invalid-mode")).toBe("dark");
  });

  it("resolves effective theme across dark, light and system modes", () => {
    expect(resolveEffectiveTheme("dark", false)).toBe("dark");
    expect(resolveEffectiveTheme("light", true)).toBe("light");
    expect(resolveEffectiveTheme("system", true)).toBe("dark");
    expect(resolveEffectiveTheme("system", false)).toBe("light");
  });

  it("provides distinct, contrast-safe chart palettes for dark and light modes", () => {
    const darkTokens = getChartThemeTokens("dark");
    const lightTokens = getChartThemeTokens("light");

    expect(darkTokens.tooltipBg).not.toBe(lightTokens.tooltipBg);
    expect(darkTokens.tooltipText).not.toBe(lightTokens.tooltipText);
    expect(darkTokens.axisTickColor).not.toBe(lightTokens.axisTickColor);
    expect(darkTokens.primary).toBeTruthy();
    expect(lightTokens.primary).toBeTruthy();
    expect(Object.keys(darkTokens.acwrZones)).toEqual([
      "low",
      "optimal",
      "caution",
      "risk",
    ]);
    expect(Object.keys(lightTokens.acwrZones)).toEqual([
      "low",
      "optimal",
      "caution",
      "risk",
    ]);
  });

  it("resolves route metadata for core routes, dynamic student pages and fallback", () => {
    expect(resolveRouteMeta("/").title).toBe("Visão Geral");
    expect(resolveRouteMeta("/students").title).toBe("Alunos");
    expect(resolveRouteMeta("/students/aluno-123")).toMatchObject({
      title: "Ficha do Aluno",
      badge: "Analytics",
    });
    expect(resolveRouteMeta("/session")).toMatchObject({
      title: "Sessão de Treino",
      badge: "Ao vivo",
    });
    expect(resolveRouteMeta("/parser").title).toBe("Parser Inteligente");
    expect(resolveRouteMeta("/workouts").title).toBe("Histórico de Treinos");
    expect(resolveRouteMeta("/reports").title).toBe("Relatórios");
    expect(resolveRouteMeta("/settings").title).toBe("Configurações");
    expect(resolveRouteMeta("/rota-inexistente").title).toBe("FitTracker Pro");
  });
});
