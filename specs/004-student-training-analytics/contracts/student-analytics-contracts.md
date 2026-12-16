# Contratos de Interface e Componentes: Painel Avançado do Aluno & Extração por Período

**Feature**: `004-student-training-analytics` | **Data**: 2026-12-16 | **Spec**: [spec.md](./spec.md)

## 1. Motor Analítico Puro (`flexi-train-reports/src/lib/studentAnalytics.ts`)

Funções exportadas (sem dependência de React ou DOM):

- `DEFAULT_ANALYTICS_CONFIG: AnalyticsConfig`
- `parseSessionTelemetry(observacoes?: string | null): SessionTelemetry`
  - Extrai duração (`HH:MM:SS`) e FC Bluetooth (`média` / `máx` / `leituras`) apenas quando presentes.
- `parseSingleSideReps(repeticoes: number | string): number`
  - Para `"10/10"`, retorna `10` (carga por membro para estimar 1RM sem inflar). Para `"12"`, retorna `12`.
- `classifyMuscleGroup(exerciseName: string): MuscleGroup`
  - Mapeamento determinístico por nome normalizado sem acentos; fallback seguro `"Outros / Geral"`.
- `estimate1Rm(weightKg: number, repsPerSide: number, formula: OneRmFormula): number`
  - Suporta `epley` ($w(1 + r/30)$), `brzycki` ($36w/(37-r)$ para $r < 37$), `lombardi` ($w \cdot r^{0.10}$). Retorna `weightKg` quando `repsPerSide === 1`; retorna `0` se peso/reps inválidos.
- `computeMovingAverage(values: number[], windowSize: number, method: MovingAverageMethod): (number | null)[]`
  - Retorna `null` enquanto `index < windowSize - 1`.
- `getAcwrZoneStatus(acwr: number | null): AcwrZoneStatus`
  - Classifica em `< 0.8` (`low`), `0.8–1.3` (`ideal`), `1.3–1.5` (`warn`), `> 1.5` (`risk`) ou `null` (`none`).
- `analyzePrilepinForExercise(session: NormalizedSession, exercise: NormalizedExercise, reference1RmKg: number, adaptHypertrophy: boolean): PrilepinAnalysis`
- `computeStudentAnalytics(workouts: WorkoutWithDetails[], config: AnalyticsConfig): StudentAnalyticsResult`
  - Resolve período (`dateRangeError`, `startDate`, `endDate`), calcula série temporal contínua sobre histórico aquecido, compara período atual vs. anterior equivalente (`periodDeltaPercent`), gera insights automáticos em `pt-BR`, agrega semanalmente por grupamento muscular, calcula evolução de 1RM e Pareto 80%, consolida telemetria real e executa reconciliação em 3 caminhos + auditoria de qualidade.

---

## 2. Exportação e Parser do Período (`flexi-train-reports/src/lib/studentPeriodExport.ts`)

Funções exportadas:

- `buildPeriodParserText(sessions: NormalizedSession[], options: { mode: PeriodParserMode }): string`
  - `consolidated`: consolida os exercícios realizados no intervalo usando a última execução estruturada de cada exercício distinto (ou somando séries equivalentes quando aplicável) no formato limpo `Nome do Exercício\n{series}x{repeticoes}x{peso}kg`, 100% compatível com `parseWorkoutTextModel`.
  - `chronological`: organiza por aula/data (`Data • Foco`) listando cada exercício e suas séries executadas no período; cada bloco de exercício permanece legível e editável pelo professor.
- `buildPrefillParserState(alunoId: string, sessions: NormalizedSession[], options: { mode: PeriodParserMode; tipoTreino?: string; targetDate?: string }): PrefillParserState`
  - Monta o objeto de navegação para `navigate("/parser", { state: { prefillParser } })`.
- `buildPeriodCsv(sessions: NormalizedSession[]): string`
  - Retorna CSV UTF-8 com BOM (`\uFEFF`) e `;` contendo todas as séries das sessões filtradas no período.
- `buildPeriodAnalyticalSummary(params: { studentName: string; periodLabel: string; analytics: StudentAnalyticsResult }): string`
  - Retorna resumo em Português (`pt-BR`) com total de sessões, volume, variação %, ACWR atual, principais exercícios e resumo de pulso (quando disponível).

---

## 3. Componentes de Interface (`flexi-train-reports/src/components/student-analytics/`)

| Componente | Responsabilidade | Props Principais |
|---|---|---|
| `AnalyticsControlBar.tsx` | Barra de seleção de período (atalhos `28d`, `56d`, `84d`, `all`, `custom` com validação de datas) + métrica (`tonnage`/`sets`/`reps`) + janelas/método/crônica desacoplada/1RM | `{ config, onChange, dateRangeError, totalFilteredWorkouts, totalAllWorkouts }` |
| `OverviewSection.tsx` | Medidor SVG semicircular de ACWR (com aviso descritivo), KPIs com variação % e tendência, gráfico combinado Recharts de volume diário + médias móveis + ACWR opcional e cartões de Leitura Automática | `{ analytics, config }` |
| `LoadDistributionSection.tsx` | Gráfico de ACWR dia a dia com faixas coloridas, barras semanais empilhadas por grupamento muscular estimado, progresso semanal vs metas `MEV`/`MAV`/`MRV` e curva de acúmulo do período | `{ analytics, config }` |
| `StrengthAndPrilepinSection.tsx` | Seletor de exercícios principais, gráfico de evolução semanal de 1RM, tabela `1RM inicial → atual (Δ%)` (com alerta `> 12 reps`), gráfico Pareto 80/20 + ranking horizontal e analisador interativo de Prilepin por sessão/exercício com toggle `×2` | `{ analytics, config, onConfigChange }` |
| `PulseAndAuditSection.tsx` | Resumo honesto de duração & FC real (ou estado vazio transparente), tabela de reconciliação em 3 caminhos (`série a série`, `diário`, `semanal`) e lista expansível de verificações de auditoria | `{ analytics }` |
| `PeriodParserExportSection.tsx` | Gerador ao vivo de Parser do período (toggle `Consolidado` / `Cronológico`), prévia editável/somente leitura com contagem de exercícios reconhecidos por `parseWorkoutTextModel`, botões **"Copiar Parser"**, **"Abrir no Parser de Treinos"**, **"Exportar Planilha (CSV)"** e **"Copiar Resumo"** | `{ studentId, studentName, periodLabel, analytics, onOpenInParser }` |
| `SessionHistorySection.tsx` | Tabela filtrável por busca textual/tipo/foco respeitando o período ativo, com clique para abrir `SessionDetailDrawer` e botão **"Repetir"** preservado | `{ sessions, originalWorkouts, onRepeatWorkout, onSelectSession }` |
| `SessionDetailDrawer.tsx` | `Sheet` lateral com estatísticas da sessão, séries detalhadas, 1RM da sessão, observações/telemetria e botão **"Repetir este treino"** | `{ session, originalWorkout, open, onClose, onRepeatWorkout }` |

---

## 4. Integrações em Componentes Existentes

### `StudentDetails.tsx`
- Mantém `getAlunoById` e `getWorkoutsByAluno`, o botão `"Voltar para Lista"`, o cabeçalho do aluno, `<StudentMonthlyReport />`, botão `"Novo Treino"` e `handleReuseWorkout` (`"Repetir"`).
- Remove `useEffect` + `setChartData`; calcula `analytics` via `useMemo(() => computeStudentAnalytics(workouts || [], config), [workouts, config])`.
- Renderiza `<AnalyticsControlBar />` + `<Tabs>` organizando as 5 visões (`Visão Geral & Carga`, `Força & Prilepin`, `Pulso & Auditoria`, `Parser & Extração`, `Sessões`).

### `WorkoutParser.tsx`
- Atualiza leitura de `location.state` para suportar:
  - `editWorkout?: EditWorkoutState` (comportamento atual preservado 100%);
  - `prefillParser?: PrefillParserState` (novo fluxo aditivo: define `editingId = null`, seleciona `alunoId`, preenche `workoutText`, `tipoTreino`, `dataTreino`, executa `parseWorkoutTextModel(workoutText)` e atualiza `parsedWorkout` sem alterar nenhum registro passado).
