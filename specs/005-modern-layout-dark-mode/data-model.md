# Data Model: Modernização de Layout, Dark Mode e Gráficos

**Feature**: `005-modern-layout-dark-mode`  
**Date**: 2026-12-16  
**Scope**: Entidades puras de apresentação e preferência local no cliente (nenhuma tabela, coluna ou migração do banco Supabase é alterada).

---

## 1. Entidades de Domínio Visual

### 1.1 `ThemeMode` & `ResolvedTheme`

Representa a preferência de aparência selecionada pelo usuário e o tema efetivamente resolvido para renderização de interface e gráficos.

- `ThemeMode`: `"dark" | "light" | "system"`
- `ResolvedTheme`: `"dark" | "light"`
- **Chave de persistência local**: `fittracker-theme` (`THEME_STORAGE_KEY`)
- **Padrão inicial**: `"dark"` (`DEFAULT_THEME_MODE`)

**Regras de validação e transição**:
1. Valores desconhecidos, `null` ou corrompidos lidos do armazenamento local são normalizados via `normalizeThemeMode(value)` retornando `"dark"`.
2. Quando `ThemeMode === "system"`, o valor efetivo (`ResolvedTheme`) acompanha dinamicamente `window.matchMedia("(prefers-color-scheme: dark)")` (`true` -> `"dark"`, `false` -> `"light"`).
3. Quando `ThemeMode === "dark"` ou `"light"`, o valor efetivo é idêntico ao escolhido, ignorando mudanças do sistema operacional.

### 1.2 `ThemeOption`

Metadados de exibição em `pt-BR` para seletores no cabeçalho global e na tela de Configurações.

| Campo | Tipo | Descrição |
|---|---|---|
| `value` | `ThemeMode` | `"dark" \| "light" \| "system"` |
| `label` | `string` | `"Escuro" \| "Claro" \| "Sistema"` |
| `description` | `string` | Descrição curta em `pt-BR` do comportamento do modo |

### 1.3 `ChartThemeTokens`

Paleta completa derivada do `ResolvedTheme` para uniformizar Recharts em `Dashboard.tsx` e `student-analytics/*`.

| Campo | Tipo | Papel Visual |
|---|---|---|
| `gridStroke` | `string` | Cor discreta das linhas de grade (`CartesianGrid`) |
| `axisTickColor` | `string` | Cor dos rótulos de `XAxis` e `YAxis` |
| `cursorFill` | `string` | Realce translúcido ao passar o mouse em barras/colunas |
| `tooltipBg` | `string` | Fundo do container flutuante de tooltip |
| `tooltipBorder` | `string` | Borda sutil do tooltip |
| `tooltipText` | `string` | Texto principal do tooltip |
| `tooltipMuted` | `string` | Texto secundário/subtítulo do tooltip |
| `primary` | `string` | Cor principal da marca nos gráficos (laranja equilibrado ao tema) |
| `primarySoft` | `string` | Preenchimento translúcido de áreas/gradientes |
| `secondary` | `string` | Segunda série harmônica (ex.: média aguda / barras auxiliares) |
| `tertiary` | `string` | Terceira série harmônica (ex.: média crônica / tendência acumulada) |
| `success` | `string` | Indicador semântico positivo / zona segura |
| `warning` | `string` | Indicador semântico de atenção |
| `danger` | `string` | Indicador semântico de sobrecarga / risco |
| `acwrZones` | `{ low: string; optimal: string; caution: string; risk: string }` | Preenchimentos translúcidos das faixas de `ReferenceArea` |

### 1.4 `AppRouteMeta`

Mapa declarativo de metadados visuais para o cabeçalho global (`AppHeader`), resolvido via `resolveRouteMeta(pathname)`.

| Padrão de Rota | `title` | `subtitle` | `badge` (opcional) |
|---|---|---|---|
| `/` | `"Visão Geral"` | `"Resumo operacional de alunos, treinos e carga semanal"` | — |
| `/students` | `"Alunos"` | `"Cadastro, acompanhamento e status dos seus alunos"` | — |
| `/students/:id` | `"Ficha do Aluno"` | `"Controle de carga, 1RM, Prilepin e extração por período"` | `"Analytics"` |
| `/session` | `"Sessão de Treino"` | `"Cronômetro, descanso, frequência cardíaca e parser ao vivo"` | `"Ao vivo"` |
| `/parser` | `"Parser Inteligente"` | `"Estruture treinos em texto e calcule volume automaticamente"` | — |
| `/workouts` | `"Histórico de Treinos"` | `"Consulta, edição e reaproveitamento de sessões salvas"` | — |
| `/reports` | `"Relatórios"` | `"Consolidação por período, alunos mais ativos e exercícios"` | — |
| `/settings` | `"Configurações"` | `"Aparência do sistema e integração WhatsApp"` | — |
| `*` | `"FitTracker Pro"` | `"Sistema de gestão de treinos e relatórios"` | — |

---

## 2. Integridade com Dados Existentes

- Nenhuma tabela Supabase (`alunos`, `workouts`, `exercises`, `exercise_sets`, `app_settings`) nem bucket (`avatars`) recebe alteração de schema, política ou dado.
- A preferência `fittracker-theme` reside exclusivamente no cliente e não interfere no isolamento por usuário (`getScopedStorageKey`), sendo uma preferência estética do dispositivo/navegador compatível inclusive antes do login.
