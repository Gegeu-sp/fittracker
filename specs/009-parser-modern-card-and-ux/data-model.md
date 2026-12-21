# Data Model: Cartão Exportável Moderno e Integridade do Parser

**Feature**: `009-parser-modern-card-and-ux`  
**Date**: 2026-12-21  
**Scope**: Modelos puros e preferências locais isoladas por conta (zero migrações SQL no Supabase).

---

## 1. `WorkoutCardThemeId` & `WorkoutCardDisplayMode`

```ts
export type WorkoutCardThemeId =
  | "emerald-dark"
  | "midnight-gold"
  | "clean-light"
  | "ocean-blue";

export type WorkoutCardDisplayMode = "compact" | "detailed";
```

## 2. `WorkoutCardPreferences` (`src/lib/workoutCardTheme.ts`)

Chave no `localStorage`: `getScopedStorageKey(userId, "workout_card_prefs")`

| Campo | Tipo | Padrão | Descrição |
|---|---|---|---|
| `schemaVersion` | `1` | `1` | Versão do contrato de preferências |
| `themeId` | `WorkoutCardThemeId` | `"emerald-dark"` | Paleta visual ativa do cartão |
| `displayMode` | `WorkoutCardDisplayMode` | `"compact"` | Exibe só totais (`compact`) ou inclui séries/cargas (`detailed`) |
| `brandHandle` | `string` | `""` | Assinatura/Instagram opcional do professor (vazio = oculto) |
| `motivationalQuote` | `string` | `"Foco, consistência e evolução."` | Frase motivacional opcional do rodapé (vazio = oculto) |

### Regras de Validação
1. JSON inválido, `schemaVersion !== 1` ou `themeId`/`displayMode` desconhecidos → fallback seguro para `DEFAULT_WORKOUT_CARD_PREFS`.
2. `brandHandle` e `motivationalQuote` são sanitizados com `.trim()` e têm comprimento máximo seguro na exibição (`60` e `90` caracteres respectivamente).
3. Isolamento total por `userId`; nenhuma assinatura fixa de terceiros (`@argeurodrigueslpo`) é reintroduzida.

## 3. `WorkoutCardThemePalette`

| Campo | Descrição |
|---|---|
| `id` | Identificador único do tema |
| `label` | Nome legível (`Dark Emerald Pro`, `Midnight Slate & Gold`, `Clean Light Editorial`, `Ocean Blue Refined`) |
| `description` | Descrição curta de estilo |
| `exportBackgroundColor` | Hex sólido passado ao `html2canvas` |
| `backgroundGradient` | Gradiente principal do cartão |
| `dotColor` | Cor sutil da textura geométrica de fundo |
| `glowPrimary` / `glowSecondary` | Brilhos radiais sutis de profundidade |
| `surfaceBg` / `surfaceBorder` | Fundo e borda dos cartões internos (Exercícios / Resumo) |
| `statBg` / `statBorder` | Fundo e borda das caixas de métricas (`Séries`, `Reps`, `Volume`) |
| `textPrimary` / `textSecondary` / `textMuted` | Hierarquia de cores de texto com alto contraste |
| `accent` / `accentSoft` / `accentText` | Cor principal de destaque, fundo suave e texto contrastante |
| `checkColor` | Cor do ícone de check dos exercícios |
| `footerBg` / `footerBorder` | Fundo e borda do rodapé |
| `badgeBg` / `badgeText` / `badgeBorder` | Estilo do selo `tipoTreino` no cabeçalho |
| `isLight` | Indica se o tema é claro (para contraste de preview/controles) |
