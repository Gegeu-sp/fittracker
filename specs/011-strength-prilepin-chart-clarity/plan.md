# Implementation Plan: Clareza Visual de Evolução de Força (1RM) e Guia de Prilepin

**Branch**: `011-strength-prilepin-chart-clarity` | **Date**: 2026-12-22 | **Spec**: [spec.md](file:///c:/Users/MUSCULA%C3%87%C3%83O/Documents/Artigos/fittracker/specs/011-strength-prilepin-chart-clarity/spec.md)

## Summary

Tornar os gráficos e painéis da aba **Força (1RM) & Prilepin** (`/students/:id`) imediatamente compreensíveis para professores e alunos, cobrindo `G1`–`G4` e `P1`–`P4` sem alterar banco de dados nem fórmulas matemáticas.

## Technical Context

- **Language/Version**: TypeScript 5.8, React 18, Vite 5
- **Dependencies**: Recharts, shadcn/ui, Lucide React, `src/lib/numberFormat.ts`, Vitest 2.1.9 (zero novas dependências npm)
- **Storage**: Nenhuma alteração no banco de dados ou `localStorage`

## Constitution Check

- **I. Integridade do Domínio**: PASS — fórmulas de 1RM e faixas de Prilepin intactas; helpers puros em `src/lib/strengthChartFormatting.ts`.
- **II. Segurança**: PASS — apenas camada de apresentação client-side.
- **III. Arquitetura em Camadas**: PASS — lógica de veredito/segmentos/formatação isolada em `src/lib/`.
- **IV. Confiabilidade**: PASS — estados `below_55` e `no_ref` e entradas vazias tratados com segurança.
- **V. Qualidade Verificável**: PASS — testes Vitest + lint + tsc (`0` erros) + build.
- **VI. Simplicidade**: PASS — zero novas dependências npm.

## Project Structure (Arquivos Afetados)

### Novos Arquivos
- `flexi-train-reports/src/lib/strengthChartFormatting.ts`
- `flexi-train-reports/src/lib/__tests__/strengthChartFormatting.test.ts`

### Arquivos Modificados
- `flexi-train-reports/src/components/student-analytics/StrengthAndPrilepinSection.tsx`

## Design Artifacts

- [research.md](file:///c:/Users/MUSCULA%C3%87%C3%83O/Documents/Artigos/fittracker/specs/011-strength-prilepin-chart-clarity/research.md)
- [data-model.md](file:///c:/Users/MUSCULA%C3%87%C3%83O/Documents/Artigos/fittracker/specs/011-strength-prilepin-chart-clarity/data-model.md)
- [strength-chart-contracts.md](file:///c:/Users/MUSCULA%C3%87%C3%83O/Documents/Artigos/fittracker/specs/011-strength-prilepin-chart-clarity/contracts/strength-chart-contracts.md)
- [quickstart.md](file:///c:/Users/MUSCULA%C3%87%C3%83O/Documents/Artigos/fittracker/specs/011-strength-prilepin-chart-clarity/quickstart.md)
