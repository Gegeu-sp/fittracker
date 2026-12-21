# Implementation Plan: Padronização Numérica Brasileira em Todo o Aplicativo

**Branch**: `010-brazilian-number-formatting` | **Date**: 2026-12-21 | **Spec**: [spec.md](file:///c:/Users/MUSCULA%C3%87%C3%83O/Documents/Artigos/fittracker/specs/010-brazilian-number-formatting/spec.md)

**Input**: Feature specification from `specs/010-brazilian-number-formatting/spec.md`

## Summary

Centralizar toda a formatação numérica exibida e exportada no FitTracker em um módulo puro único `flexi-train-reports/src/lib/numberFormat.ts` (`Intl.NumberFormat("pt-BR")`), aplicando o padrão brasileiro (ponto de milhar `.`, vírgula decimal `,` somente quando houver fração real em volumes/cargas, decimais fixos para ACWR/1RM/percentuais e `k` compacto com vírgula) em Parser, Cartão Exportável, Sessão ao Vivo, Histórico, Dashboard, Relatórios, Análises do Aluno e gráficos — preservando coordenadas SVG técnicas e zero alterações no banco de dados.

## Technical Context

- **Language/Version**: TypeScript 5.8, React 18, Vite 5
- **Primary Dependencies**: API nativa `Intl.NumberFormat("pt-BR")`, Vitest 2.1.9 (zero novas dependências npm)
- **Storage**: Nenhuma alteração no banco de dados ou `localStorage`
- **Testing**: Vitest (`npm --prefix flexi-train-reports test`)
- **Constraints**: Não quebrar entrada do parser (continua aceitando `,` e `.`); preservar coordenadas geométricas SVG com ponto decimal.

## Constitution Check

| Princípio | Status | Verificação |
|---|---|---|
| I. Integridade do Domínio | PASS | Fonte única de verdade em `src/lib/numberFormat.ts`; precisão de cálculos e dados salvos 100% preservada. |
| II. Segurança e Zero Segredos | PASS | Lógica puramente de formatação client-side. |
| III. Arquitetura em Camadas | PASS | Helpers puros em `src/lib/`; componentes apenas chamam os formatadores. |
| IV. Confiabilidade | PASS | Tratamento seguro de `null`, `undefined`, `NaN`, `Infinity` e `-0`. |
| V. Qualidade Verificável | PASS | Suíte `numberFormat.test.ts` + atualização de testes dependentes + lint, tsc (`0` erros) e build. |
| VI. Foco no Escopo e Simplicidade | PASS | Zero novas dependências npm; alteração mínima e consistente nos arquivos mapeados. |

## Project Structure (Arquivos Afetados)

### Novos Arquivos
- `flexi-train-reports/src/lib/numberFormat.ts`
- `flexi-train-reports/src/lib/__tests__/numberFormat.test.ts`

### Arquivos Modificados — Domínio & Testes
- `flexi-train-reports/src/lib/workoutParserModel.ts`
- `flexi-train-reports/src/lib/workoutCardTheme.ts`
- `flexi-train-reports/src/lib/dashboardMetrics.ts`
- `flexi-train-reports/src/lib/studentAnalytics.ts`
- `flexi-train-reports/src/lib/studentPeriodExport.ts`
- `flexi-train-reports/src/lib/__tests__/workoutParserModel.test.ts` *(e qualquer outro teste que compare strings formatadas)*

### Arquivos Modificados — Componentes Core (US1)
- `flexi-train-reports/src/components/parser/WorkoutResultPanel.tsx`
- `flexi-train-reports/src/components/parser/WorkoutCardPreview.tsx`
- `flexi-train-reports/src/components/session/SessionParserSection.tsx`
- `flexi-train-reports/src/components/WorkoutHistory.tsx`

### Arquivos Modificados — Relatórios, Dashboard & Charts (US2)
- `flexi-train-reports/src/components/StudentMonthlyReport.tsx`
- `flexi-train-reports/src/components/ui/chart.tsx`
- `flexi-train-reports/src/components/charts/ChartTheme.tsx`
- `flexi-train-reports/src/components/Dashboard.tsx`
- `flexi-train-reports/src/components/WorkoutReports.tsx`

### Arquivos Modificados — Análises do Aluno (US3)
- `flexi-train-reports/src/components/student-analytics/OverviewSection.tsx` *(preservando coordenadas SVG nas linhas 143 e 150)*
- `flexi-train-reports/src/components/student-analytics/PeriodParserExportSection.tsx`
- `flexi-train-reports/src/components/student-analytics/PulseAndAuditSection.tsx`
- `flexi-train-reports/src/components/student-analytics/SessionDetailDrawer.tsx`
- `flexi-train-reports/src/components/student-analytics/SessionHistorySection.tsx`
- `flexi-train-reports/src/components/student-analytics/StrengthAndPrilepinSection.tsx`

## Design Artifacts

- [research.md](file:///c:/Users/MUSCULA%C3%87%C3%83O/Documents/Artigos/fittracker/specs/010-brazilian-number-formatting/research.md)
- [data-model.md](file:///c:/Users/MUSCULA%C3%87%C3%83O/Documents/Artigos/fittracker/specs/010-brazilian-number-formatting/data-model.md)
- [number-format-contracts.md](file:///c:/Users/MUSCULA%C3%87%C3%83O/Documents/Artigos/fittracker/specs/010-brazilian-number-formatting/contracts/number-format-contracts.md)
- [quickstart.md](file:///c:/Users/MUSCULA%C3%87%C3%83O/Documents/Artigos/fittracker/specs/010-brazilian-number-formatting/quickstart.md)

## Post-Design Constitution Check

Conformidade total com os Princípios I–VI. Pronto para `/speckit-tasks`.
