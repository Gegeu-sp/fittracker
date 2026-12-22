# Implementation Plan: Ciclo 1 — Ganhos Rápidos Operacionais sem Alterar o Banco

**Branch**: `012-cycle1-operational-quick-wins` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/012-cycle1-operational-quick-wins/spec.md`

## Summary

Entregar o **Ciclo 1 (`M1` + `M2` + `M4` + `F7`)** exclusivamente com lógica pura no cliente, reaproveitamento de componentes shadcn/ui e **zero migrações de banco de dados**:
- **`M1` (`/workouts`)**: busca textual sem acento/caixa, filtros combináveis (aluno, período + personalizado, tipo de treino), painel lateral reutilizando `SessionDetailDrawer` e atalho **"Carregar na Sessão ao Vivo"**.
- **`M2` (`/session`)**: referência da última execução por exercício do mesmo aluno, ajuste rápido por série (`±2 kg`, `±1 rep`) sincronizado via `workoutParserModel` e seletor opcional de **PSE (1–10)** persistido em `SessionDraft` e gravado em `workouts.observacoes`.
- **`M4` (`StudentMonthlyReport` e `/reports`)**: seletor de mês/ano, frequência semanal, distribuição por tipo, **Recordes Pessoais (PRs)** comparados ao histórico anterior, filtro por aluno em Relatórios Gerais, exportação **CSV (UTF-8 BOM, `;`)** e **Impressão/PDF limpa** via `@media print`.
- **`F7` (WhatsApp rápido `wa.me`)**: resolução de telefone (`whatsapp` → `telefone`, DDI `55` normalizado), exibição do destino e botão **"Abrir no WhatsApp"** no Parser, no Relatório Mensal e no detalhe da sessão, sem depender da Evolution API.

## Technical Context

**Language/Version**: TypeScript 5.8 (React 18, Vite 5)  
**Primary Dependencies**: TanStack Query 5, shadcn/ui + Radix UI, Tailwind CSS 3.4, Lucide Icons, Recharts, Supabase JS v2 (**zero novas dependências**)  
**Storage**: PostgreSQL/Supabase existente (tabelas `alunos`, `workouts`, `exercises`, `exercise_sets` **intocadas** — zero migrações) + `localStorage` com escopo por `user_id` para `SessionDraft`  
**Testing**: Vitest (testes unitários em `flexi-train-reports/src/lib/__tests__/`)  
**Target Platform**: Web responsiva (Desktop e Mobile, navegadores modernos)  
**Project Type**: Aplicação web SPA em `flexi-train-reports/`  
**Performance Goals**: Filtragem instantânea em memória no Histórico e recálculo imediato de volume/roteiro nos ajustes rápidos de série  
**Constraints**: Zero migrações SQL, zero alteração em treinos legados, preservação integral do isolamento por `user_id`, formatação numérica `pt-BR` obrigatória (`numberFormat.ts`)  
**Scale/Scope**: 4 módulos puros novos + 4 extensões retrocompatíveis em `src/lib/`, 4 novas suítes Vitest e atualizações em 7 componentes UI + `@media print` em `src/index.css`

## Constitution Check

*GATE: Evaluated before Phase 0 and re-checked post-design.*

| Princípio | Status | Verificação |
|---|---|---|
| **I. Integridade do Domínio de Treinos e Dados** | **PASS** | Ajustes rápidos de série re-serializam via `workoutParserModel` (fonte única de verdade); PRs, filtros e relatórios derivam de dados reais persistidos sem valores simulados; zero escrita órfã ou migração. |
| **II. Segurança, Autenticação e Zero Segredos** | **PASS** | Nenhum segredo adicionado; `wa.me` não exige token nem servidor externo; queries respeitam isolamento por `user_id` existente. |
| **III. Arquitetura em Camadas e Tipagem Estrita** | **PASS** | Toda lógica de filtro, PSE, comparação, PRs, CSV e telefone reside em módulos puros em `src/lib/`; zero `any`; estado remoto via TanStack Query; componentes apenas apresentam e orquestram UI. |
| **IV. Confiabilidade e Resiliência de Integrações** | **PASS** | WhatsApp `wa.me` torna o compartilhamento 100% independente da Evolution API, mantendo prioridade `whatsapp` → `telefone` e exibindo o número de destino antes do envio; Evolution API permanece opcional e intacta. |
| **V. Qualidade Verificável e Testes Automatizados** | **PASS** | Todos os 4 módulos puros novos e extensões em `sessionTimers`, `sessionDraft`, `studentAnalytics` e `dashboardMetrics` recebem testes Vitest; portões `test`, `lint`, `tsc --noEmit` e `build` obrigatórios. |
| **VI. Foco no Escopo e Simplicidade (YAGNI)** | **PASS** | Zero novas dependências npm; impressão/PDF via CSS `@media print` nativo; reaproveitamento direto do `SessionDetailDrawer`. |

*Re-check pós-design (Phase 1)*: **PASS** — todos os contratos em [contracts/cycle1-contracts.md](./contracts/cycle1-contracts.md) e entidades em [data-model.md](./data-model.md) preservam 100% de retrocompatibilidade e conformidade constitucional.

## Project Structure

### Documentation (this feature)

```text
specs/012-cycle1-operational-quick-wins/
├── spec.md
├── checklists/
│   └── requirements.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
└── contracts/
    └── cycle1-contracts.md
```

### Source Code (`flexi-train-reports/`)

```text
flexi-train-reports/src/
├── index.css                                        # Regras @media print para relatórios limpos
├── lib/
│   ├── historyFiltering.ts                          # NOVO (M1) — busca, filtros, adaptador drawer
│   ├── sessionLiveHelpers.ts                        # NOVO (M2) — PSE, referência anterior, ajuste rápido
│   ├── monthlyReportExport.ts                       # NOVO (M4) — meses, PRs, CSV pt-BR, texto WhatsApp
│   ├── whatsappShare.ts                             # NOVO (F7) — resolução telefone e URL wa.me
│   ├── sessionTimers.ts                             # EXT — sessionRpe em buildSessionNotes
│   ├── sessionDraft.ts                              # EXT — sessionRpe retrocompatível
│   ├── studentAnalytics.ts                          # EXT — rpe/rpeLabel/hasRpe em parseSessionTelemetry
│   ├── dashboardMetrics.ts                          # EXT — alunoId opcional em computeReportsSummary
│   └── __tests__/
│       ├── historyFiltering.test.ts                 # NOVO
│       ├── sessionLiveHelpers.test.ts               # NOVO
│       ├── monthlyReportExport.test.ts              # NOVO
│       ├── whatsappShare.test.ts                    # NOVO
│       ├── sessionTimers.test.ts                    # EXT (testes PSE)
│       ├── sessionDraft.test.ts                     # EXT (testes PSE)
│       ├── studentAnalytics.test.ts                 # EXT (testes parse PSE)
│       └── dashboardMetrics.test.ts                 # EXT (teste filtro alunoId)
└── components/
    ├── WorkoutHistory.tsx                           # M1 — busca, filtros, drawer, carregar sessão
    ├── student-analytics/
    │   └── SessionDetailDrawer.tsx                  # M1/M2/F7 — PSE, WhatsApp rápido, Sessão ao Vivo
    ├── WorkoutSession.tsx                           # M1/M2 — recebe loadWorkout, persiste sessionRpe
    ├── session/
    │   └── SessionParserSection.tsx                 # M2 — badge última sessão, +/- série, seletor PSE
    ├── StudentMonthlyReport.tsx                     # M4/F7 — seletor mês, PRs, WhatsApp, imprimir/PDF
    ├── StudentDetails.tsx                           # M4 — garante passagem correta para relatório
    ├── WorkoutReports.tsx                           # M4 — filtro por aluno, CSV, imprimir/PDF
    └── parser/
        └── WorkoutResultPanel.tsx                   # F7 — botão Abrir no WhatsApp (coexiste com imagem)
    └── WorkoutParser.tsx                            # F7 — passa aluno selecionado/texto para WhatsApp rápido
```

**Structure Decision**: Mantida integralmente a arquitetura em camadas existente em `flexi-train-reports/src/` (`lib/` puro testável + `components/` apresentacional), sem novos diretórios de serviço nem migrações em `supabase/migrations/`.

## Complexity Tracking

> Sem violações constitucionais — nenhuma justificativa adicional necessária.
