---

description: "Lista de tarefas ordenada por dependências para Dashboard Operacional Comercial e Consistência Funcional"
---

# Tasks: Dashboard Operacional Comercial e Consistência Funcional do Aplicativo

**Input**: Design documents from `/specs/006-commercial-dashboard-and-app-consistency/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/dashboard-and-consistency-contracts.md`, `quickstart.md`

**Tests**: Suíte unitária Vitest em `flexi-train-reports/src/lib/__tests__/dashboardMetrics.test.ts` (`T003`) e portões completos (`T018`).

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Setup (Linha de Base)

- [X] T001 Verificar linha de base de testes em `flexi-train-reports/package.json` executando `npm --prefix flexi-train-reports test`

---

## Phase 2: Foundational (Motor Puro Operacional, Invalidação de Cache & Testes Vitest)

- [X] T002 Criar módulo puro em `flexi-train-reports/src/lib/dashboardMetrics.ts` exportando `computeDashboardOverview` (carteira `active`/`paused`/`inactive`, `sessionsLast7Days`, `sessionsPrev7Days`, `sessionsDelta7d`, `adherenceRate7d`, `dailySessionsSeries` de 14 dias locais, `studentRows` com frequência 28d e `acwrStatus` individual via `computeStudentAnalytics`, `attentionAlerts` para `ativo` sem treino `>= 7d` ou ACWR `risk`/`low`, `attentionStudentCount`), `computeReportsSummary` (filtro local sem deslocamento UTC, `weeklySessionsSeries`, `studentsTrainedCount`, `topActiveStudents` com `workoutCount > 0`, `topExercises` case-insensitive) e `computeHistoryStats` (contagem real de exercícios distintos)
- [X] T003 Criar suíte unitária Vitest em `flexi-train-reports/src/lib/__tests__/dashboardMetrics.test.ts` validando separação de status (`ativo`/`pausado`/`inativo`), alinhamento exato entre `sessionsLast7Days` e últimas 7 barras de `dailySessionsSeries`, adesão 7d, regras de `attentionAlerts`, fuso local em `computeReportsSummary`, normalização de nomes de exercício e `computeHistoryStats` (depende de T002)
- [X] T004 [P] Criar helper centralizado de invalidação de cache em `flexi-train-reports/src/lib/queryInvalidation.ts` exportando `invalidateTrainingQueries(queryClient, alunoId?)` para invalidar `["students"]`, `["workouts"]`, `["student-workouts"]`, `["student", alunoId]` e `["student-workouts", alunoId]`

---

## Phase 3: User Story 1 - Dashboard Operacional Comercial para Personal Trainers (Priority: P1) 🎯 MVP

- [X] T005 [US1] Refatorar `flexi-train-reports/src/hooks/useMetrics.ts` para usar TanStack Query (`getAlunos`, `getWorkouts`) + `computeDashboardOverview` em `useMemo`, removendo a métrica simulada `avgWorkoutDuration = 65` e preservando `getStudentTotalLifetimeVolume` (depende de T002)
- [X] T006 [US1] Redesenhar `flexi-train-reports/src/components/Dashboard.tsx` como Dashboard Operacional Comercial (saudação personalizada com data local, atalhos `Sessão ao Vivo` / `Registrar Treino` / `Novo Aluno` abrindo modal, 4 KPIs operacionais sem soma de tonelagem entre alunos, **Radar de Atenção**, gráfico **Ritmo de Aulas (14 dias)** alinhado ao KPI 7d, tabela **Acompanhamento Individual por Aluno**, distribuição 3-status e **Últimas Sessões** clicáveis com duração real quando presente) (depende de T005)
- [X] T007 [P] [US1] Alinhar os cartões de Resumo Rápido em `flexi-train-reports/src/components/Sidebar.tsx` para exibir `Alunos Ativos`, `Aulas (7 dias)` e `Em Atenção` usando exatamente os valores reais de `useMetrics` (depende de T005)

---

## Phase 4: User Story 2 - Correção da Gestão de Alunos, Edição e Experiência Mobile (Priority: P2)

- [X] T008 [P] [US2] Corrigir preenchimento de edição em `flexi-train-reports/src/components/StudentForm.tsx` sincronizando `form.reset` via `useEffect` quando `open`/`student` mudarem, trocando `<Select defaultValue>` por `<Select value={field.value}>` e chamando `invalidateTrainingQueries` ao salvar (depende de T004)
- [X] T009 [US2] Migrar `flexi-train-reports/src/components/StudentList.tsx` para `useQuery` (`["students"]`, `["workouts"]`), abrir modal de criação via `location.state?.openNewStudent`, adicionar filtros por status (`Todos`, `Ativo`, `Pausado`, `Inativo`), tornar menu `⋮` sempre visível em mobile/touch e invalidar cache ao excluir/atualizar (depende de T004, T008)

---

## Phase 5: User Story 3 - Consistência Total em Histórico, Relatórios, Sessão ao Vivo e Parser (Priority: P3)

- [X] T010 [P] [US3] Atualizar `flexi-train-reports/src/components/WorkoutHistory.tsx` para `useQuery`, usar `computeHistoryStats(filteredWorkouts)` nos 3 KPIs do topo (corrigindo `Exercícios Únicos` e filtragem por aluno), adicionar botão `"Repetir"` com `formatLocalIsoDate`, tornar aluno clicável para `/students/:id` e chamar `invalidateTrainingQueries` ao excluir (depende de T002, T004)
- [X] T011 [P] [US3] Concluir `flexi-train-reports/src/components/WorkoutReports.tsx` com `useQuery`, `computeReportsSummary` em fuso local, substituição do card *"em desenvolvimento"* por gráfico real **Tendência de Aulas no Período** (`useChartTheme` + `ModernChartTooltip`), rótulo `"Alunos que Treinaram"` e ranking clicável apenas com alunos que treinaram (depende de T002)
- [X] T012 [P] [US3] Atualizar `flexi-train-reports/src/components/WorkoutSession.tsx`, `src/components/session/SessionTimerCard.tsx`, `src/components/session/HeartRateBluetoothCard.tsx` e `src/components/session/SessionParserSection.tsx` para aceitar `preselectedAlunoId` vindo de rotas externas, reiniciar cronômetro, descanso e leituras BLE após salvar e chamar `invalidateTrainingQueries` (depende de T004)
- [X] T013 [P] [US3] Atualizar `flexi-train-reports/src/components/WorkoutParser.tsx`, `src/components/StudentDetails.tsx` e `src/services/apiWorkouts.ts` substituindo `toISOString().split("T")[0]` por `formatLocalIsoDate`, preservando `observacoes` na edição de treinos, invalidando `["student-workouts"]` ao salvar e adicionando atalho `"Sessão ao Vivo"` na ficha do aluno (depende de T004)

---

## Phase 6: User Story 4 - Sincronização Instantânea e Blindagem de Produção (Priority: P4)

- [X] T014 [P] [US4] Proteger rota de desenvolvimento `/dev/parser-tester` com `import.meta.env.DEV` em `flexi-train-reports/src/App.tsx`
- [X] T015 [P] [US4] Ajustar `flexi-train-reports/src/components/ConnectionStatus.tsx` para não marcar `supabase_offline = "true"` em erros pontuais enquanto `navigator.onLine` for verdadeiro e limpar flag offline ao reconectar
- [X] T016 [P] [US4] Externalizar configuração em `flexi-train-reports/src/services/apiWhatsapp.ts` (`VITE_WHATSAPP_API_URL`, `VITE_WHATSAPP_API_KEY`, removendo segredo e `localhost` hardcoded) e exibir status transparente em `flexi-train-reports/src/components/Settings.tsx` quando não configurada

---

## Phase 7: Polish, Qualidade & Deploy

- [X] T017 Auditar arquivos criados/modificados confirmando zero `any` explícito, ausência de métricas simuladas e verificação `npx --prefix flexi-train-reports tsc --noEmit -p flexi-train-reports/tsconfig.app.json`
- [X] T018 Executar portões completos (`npm --prefix flexi-train-reports test`, `npm --prefix flexi-train-reports run lint`, `npm --prefix flexi-train-reports run build`), marcar `[X]` em `specs/006-commercial-dashboard-and-app-consistency/tasks.md`, fazer commit, enviar para `origin/main` e validar deploy em produção na Vercel
