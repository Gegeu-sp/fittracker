# Implementation Plan: Modernização de Layout, Dark Mode e Gráficos

**Branch**: `005-modern-layout-dark-mode` | **Date**: 2026-12-16 | **Spec**: [spec.md](file:///c:/Users/MUSCULA%C3%87%C3%83O/Documents/Artigos/fittracker/specs/005-modern-layout-dark-mode/spec.md)

**Input**: Feature specification from `/specs/005-modern-layout-dark-mode/spec.md`

## Summary

Modernizar por completo a identidade visual, a navegação global, o sistema dual de temas (**Dark Mode** refinado como padrão + **Light Mode** + **Sistema** via `next-themes` já instalado) e os gráficos Recharts em todo o FitTracker Pro (`Dashboard`, `StudentDetails` / `student-analytics/*`, `Sidebar`, `AppHeader`, `Login`, `ResetPassword`, `StudentList`, `WorkoutSession`, `WorkoutParser`, `WorkoutHistory`, `WorkoutReports` e `Settings`), removendo cores escuras literais hardcoded e o botão flutuante de saída sobreposto ao conteúdo — sem alterar nenhuma regra de negócio, cálculo analítico, contrato de serviço ou tabela/política do Supabase.

## Technical Context

**Language/Version**: TypeScript 5.8 + React 18.3  
**Primary Dependencies**: Vite 5.4, Tailwind CSS 3.4, shadcn/ui + Radix UI, `next-themes` (`^0.3.0`, já presente em `package.json`), Recharts 2.15, Lucide React  
**Storage**: Preferência local de aparência em `localStorage` (`fittracker-theme`); nenhuma alteração em PostgreSQL/Supabase  
**Testing**: Vitest 2.1 (`npm --prefix flexi-train-reports test`) + ESLint + TypeScript `tsc --noEmit` + `vite build`  
**Target Platform**: Web responsivo (desktop 1280px–1440px+ e mobile a partir de 360px), navegadores modernos  
**Project Type**: Aplicação web SPA frontend em `flexi-train-reports/`  
**Performance Goals**: Troca instantânea de tema sem reload (`< 300 ms`), zero flash branco (FOUC) no carregamento inicial em Dark Mode, suavização automática com `prefers-reduced-motion`  
**Constraints**: Zero novas dependências npm; zero mudanças destrutivas em alunos/treinos/banco; legibilidade mantida nos modos Claro, Escuro e em cartões/relatórios exportados  
**Scale/Scope**: Sistema completo de design tokens + shell global (`AppHeader` + `Sidebar` + `ThemeToggle`) + tema de gráficos (`ChartTheme`) + modernização visual de 10+ páginas/componentes de domínio

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio / Restrição | Conformidade | Evidência / Decisão |
|---|---|---|
| **I. Integridade do Domínio de Treinos e Dados** | PASS | Nenhuma alteração em `workoutParserModel.ts`, `studentAnalytics.ts`, `studentPeriodExport.ts`, `useMetrics.ts` ou tabelas Supabase; métricas reais 100% preservadas. |
| **II. Segurança, Autenticação e Zero Segredos** | PASS | Nenhuma credencial ou alteração no gatekeeper Supabase Auth (`useAuth`), apenas modernização visual de `Login.tsx` e `ResetPassword.tsx` respeitando o tema ativo. |
| **III. Arquitetura em Camadas e Tipagem Estrita** | PASS | Lógica pura de tema e tokens gráficos isolada em `src/lib/themePreferences.ts`; UI modular em `ThemeToggle.tsx`, `AppHeader.tsx` e `charts/ChartTheme.tsx`; zero `any` explícito. |
| **IV. Confiabilidade, Modo Offline e Resiliência** | PASS | Fluxos de WhatsApp, ConnectionStatus e tratamento de falhas permanencem intactos; `index.html` protege leitura de `localStorage` com `try/catch`. |
| **V. Qualidade Verificável e Testes Automatizados** | PASS | Novos testes unitários em `src/lib/__tests__/themePreferences.test.ts` + manutenção integral dos 48 testes existentes + `lint` + `build`. |
| **VI. Foco no Escopo, UX e Simplicidade (YAGNI)** | PASS | Zero novos pacotes (reuso de `next-themes` e primitives shadcn/ui), remoção de sobreposição do botão `"Sair"`, sem funcionalidades fora do escopo visual. |
| **Restrições Arquiteturais (pt-BR & Datas)** | PASS | Todos os rótulos (`Escuro`, `Claro`, `Sistema`, títulos de rotas, tooltips) permanecem em Português (`pt-BR`) e `<html lang="pt-BR">`. |

**Post-Design Re-Check**: Revalidado após geração de `research.md`, `data-model.md`, `contracts/theme-and-layout-contracts.md` e `quickstart.md` — todas as diretrizes permanecem em conformidade (`PASS`).

## Project Structure

### Documentation (this feature)

```text
specs/005-modern-layout-dark-mode/
├── spec.md                                      # Especificação aprovada (US1–US4)
├── plan.md                                      # Este arquivo (/speckit-plan)
├── research.md                                  # Decisões técnicas e alternativas (Phase 0)
├── data-model.md                                # Entidades visuais de tema e rota (Phase 1)
├── quickstart.md                                # Portões CLI e roteiros de validação (Phase 1)
├── contracts/
│   └── theme-and-layout-contracts.md            # Contratos TS, componentes e CSS tokens (Phase 1)
└── checklists/
    └── requirements.md                          # Checklist de qualidade da spec (16/16 PASS)
```

### Source Code (repository root)

```text
flexi-train-reports/
├── index.html                                   # Pre-paint theme script + lang="pt-BR"
├── tailwind.config.ts                           # Tokens de superfícies, gradientes e animações refinadas
└── src/
    ├── index.css                                # CSS tokens (:root Claro + .dark Escuro), tabular-nums, reduced-motion
    ├── App.tsx                                  # ThemeProvider (next-themes), remoção de botão Sair flutuante, AppHeader
    ├── lib/
    │   ├── themePreferences.ts                  # Funções puras de tema, ChartThemeTokens e resolveRouteMeta
    │   └── __tests__/
    │       └── themePreferences.test.ts         # Suíte Vitest para tema, tokens e rotas
    └── components/
        ├── ThemeToggle.tsx                      # Seletor compacto (dropdown) e em cartões (Configurações)
        ├── AppHeader.tsx                        # Cabeçalho global sticky (SidebarTrigger, contexto, tema, conta, Sair)
        ├── Sidebar.tsx                          # Barra lateral dual-mode refinada com contraste limpo
        ├── Login.tsx                            # Autenticação modernizada com suporte Claro/Escuro e ThemeToggle
        ├── ResetPassword.tsx                    # Recuperação de senha sem cores escuras hardcoded
        ├── Dashboard.tsx                        # KPIs, gráfico semanal moderno e layout refinado
        ├── StudentList.tsx                      # Cabeçalho, barra de busca, cards e estados vazios modernizados
        ├── StudentDetails.tsx                   # Cabeçalho do aluno e abas analíticas com novo padrão visual
        ├── StudentMonthlyReport.tsx             # Modal modernizado com leitura garantida em ambos os temas
        ├── WorkoutSession.tsx                   # Cards e controles da sessão ao vivo harmonizados ao sistema visual
        ├── WorkoutParser.tsx                    # Editor/preview harmonizados sem alterar regras do parser
        ├── WorkoutParserModel.tsx               # Preservação de contraste explícito na superfície exportável
        ├── WorkoutResultPanel.tsx               # Cards exportáveis legíveis independente do tema da interface
        ├── WorkoutHistory.tsx                   # Lista, filtros e cards modernizados
        ├── WorkoutReports.tsx                   # Painel de relatórios e rankings modernizados
        ├── Settings.tsx                         # Seção de Aparência (Escuro/Claro/Sistema) + integração WhatsApp
        ├── charts/
        │   └── ChartTheme.tsx                   # Hook useChartTheme() e componente <ModernChartTooltip />
        └── student-analytics/
            ├── AnalyticsControlBar.tsx          # Barra de parâmetros com acabamento moderno dual-mode
            ├── OverviewSection.tsx              # Medidor ACWR, KPIs e ComposedChart com tema adaptativo
            ├── LoadDistributionSection.tsx      # Gráficos de ACWR, grupamentos e acúmulo adaptados ao tema
            ├── StrengthAndPrilepinSection.tsx   # Gráficos de 1RM e Pareto 80% + Prilepin harmonizados
            ├── PulseAndAuditSection.tsx         # Gráfico de pulso e auditoria adaptados ao tema
            ├── SessionHistorySection.tsx        # Tabela/cards de sessões harmonizados
            └── SessionDetailDrawer.tsx          # Sheet lateral detalhado dual-mode
```

**Structure Decision**: A aplicação reside integralmente em `flexi-train-reports/`. A arquitetura separa funções puras de resolução de tema e paletas gráficas em `src/lib/themePreferences.ts` (coberto por Vitest), componentes compartilhados de navegação e gráfico (`ThemeToggle`, `AppHeader`, `charts/ChartTheme`), e aplicação progressiva sobre as páginas existentes sem criar rotas ou bancos paralelos.

## Implementation Strategy (Para `/speckit-tasks`)

1. **Setup & Núcleo Puro (`US1`)**:
   - Implementar `src/lib/themePreferences.ts` + `src/lib/__tests__/themePreferences.test.ts` (cobertura de modos, normalização, paletas Dark/Light e rotas).
   - Atualizar `index.html`, `src/index.css` (`:root` Claro + `.dark` Escuro refinado + `tabular-nums` + `prefers-reduced-motion`) e `tailwind.config.ts`.
   - Configurar `ThemeProvider` em `src/App.tsx` + componente `ThemeToggle.tsx`.
2. **Navegação Global & Shell Unificado (`US2`)**:
   - Criar `AppHeader.tsx` com contexto de rota, `ThemeToggle`, identificação da conta e ação `Sair` integrada.
   - Integrar `AppHeader` e refatorar `App.tsx` removendo botão flutuante e tela de loading hardcoded; polir `Sidebar.tsx` para dual-mode e estado recolhido/mobile.
3. **Gráficos Modernos Adaptativos (`US3`)**:
   - Criar `src/components/charts/ChartTheme.tsx` (`useChartTheme` + `ModernChartTooltip`).
   - Atualizar gráficos em `Dashboard.tsx`, `OverviewSection.tsx`, `LoadDistributionSection.tsx`, `StrengthAndPrilepinSection.tsx` e `PulseAndAuditSection.tsx`.
4. **Atualização Visual Completa das Telas & Isolamento de Exportação (`US4`)**:
   - Modernizar layout e dual-mode de `Login.tsx`, `ResetPassword.tsx`, `Settings.tsx` (com cartão de Aparência), `Dashboard.tsx`, `StudentList.tsx`, `StudentDetails.tsx`, `WorkoutSession.tsx`, `WorkoutParser.tsx`, `WorkoutHistory.tsx`, `WorkoutReports.tsx`, `AnalyticsControlBar.tsx`, `SessionHistorySection.tsx` e `SessionDetailDrawer.tsx`.
   - Garantir legibilidade em exportações/impressões de `WorkoutParserModel.tsx`, `WorkoutResultPanel.tsx` e `StudentMonthlyReport.tsx`.
5. **Verificação & Portões Finais**:
   - `npm --prefix flexi-train-reports test`, `lint`, `tsc --noEmit` e `build`.

## Complexity Tracking

Nenhuma violação à Constituição identificada — tabela não aplicável.
