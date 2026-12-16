# Research & Technical Decisions: Dashboard Operacional Comercial e Consistência Funcional

**Feature**: `006-commercial-dashboard-and-app-consistency`  
**Date**: 2026-12-16  
**Status**: Concluído (todos os pontos resolvidos sem pendências)

---

## 1. Motor Puro do Dashboard Comercial (`src/lib/dashboardMetrics.ts`)

- **Decision**: Criar `flexi-train-reports/src/lib/dashboardMetrics.ts` centralizando `computeDashboardOverview`, `computeReportsSummary` e `computeHistoryStats`, reutilizando `computeStudentAnalytics` + `DEFAULT_ANALYTICS_CONFIG` (`periodPreset: "84d"`) e `formatLocalIsoDate` já existentes em `src/lib/`.
- **Rationale**:
  - Somar quilogramas entre alunos diferentes ou exibir "Progresso Mensal" (calculado como variação semanal de quantidade de treinos) não gera valor clínico nem comercial para personal trainers.
  - Calcular indicadores individuais por aluno (dias sem treinar, frequência semanal em 28 dias, taxa de adesão 7d da carteira ativa, ACWR individual respeitando aquecimento real) transforma o Dashboard numa ferramenta acionável de retenção e segurança de carga.
  - Isolar a matemática em funções puras sem React/Supabase permite cobertura integral com Vitest (`dashboardMetrics.test.ts`) e garante reconciliação idêntica entre Dashboard e Sidebar.
- **Alternatives considered**:
  - *Manter agregação inline dentro de `useMetrics.ts`*: rejeitado porque dificultava testes unitários puros e mantinha divergência entre `useMetrics` (semana calendário) e `weeklyVolume.ts` (últimos 7 dias).

## 2. Consistência de Janelas Temporais e Fuso Horário Local (UTC-3)

- **Decision**: Padronizar todas as comparações de data do app com `formatLocalIsoDate` (`YYYY-MM-DD` local sem `toISOString().split("T")[0]` e sem `new Date("YYYY-MM-DD")` interpretado em UTC).
- **Rationale**:
  - No Brasil (UTC-3), `new Date().toISOString().split("T")[0]` após as 21h retorna o dia seguinte, e `new Date("2026-12-16") >= daysAgo` em `WorkoutReports.tsx` compara UTC meia-noite contra horário local, provocando deslocamento de 1 dia.
  - Usar strings locais `YYYY-MM-DD` resolve definitivamente a divergência entre gráfico e KPIs em todo o sistema.

## 3. Correção de Edição de Aluno (`StudentForm.tsx`) e Cache Compartilhado (`queryInvalidation.ts`)

- **Decision**:
  1. Em `StudentForm.tsx`, sincronizar `form.reset(...)` via `useEffect` sempre que `[open, student, form]` mudar, e trocar `defaultValue` por `value={field.value}` no `<Select>` de status.
  2. Migrar `StudentList.tsx`, `WorkoutHistory.tsx` e `WorkoutReports.tsx` para `@tanstack/react-query` (`useQuery`) e criar `invalidateTrainingQueries(queryClient, alunoId)` em `src/lib/queryInvalidation.ts` chamado após todas as mutações.
- **Rationale**:
  - Elimina o bug crítico onde abrir o modal para editar alunos diferentes exibia valores anteriores ou vazios.
  - Garante propagação instantânea entre Dashboard, Sidebar, Alunos, Ficha do Aluno, Histórico e Relatórios.

## 4. Isolamento entre Atendimentos na Sessão ao Vivo (`WorkoutSession`)

- **Decision**: Suportar `location.state?.preselectedAlunoId` em `WorkoutSession.tsx` -> `SessionParserSection.tsx` e propagar um sinal `resetSignal` após salvar um treino da sessão, zerando cronômetro geral, descanso (`SessionTimerCard`) e leituras BLE (`HeartRateBluetoothCard`).
- **Rationale**:
  - Evita que o tempo corrido e os batimentos cardíacos do aluno anterior sejam gravados acidentalmente no treino do aluno seguinte durante atendimentos presenciais consecutivos.

## 5. Endurecimento para Produção (`App.tsx`, `ConnectionStatus.tsx`, `apiWhatsapp.ts`, `Settings.tsx`)

- **Decision**:
  1. Guardar rota `/dev/parser-tester` com `{import.meta.env.DEV && <Route ... />}` em `App.tsx`.
  2. Em `ConnectionStatus.tsx`, escutar o evento `online` do navegador e evitar gravar `supabase_offline = "true"` em falhas pontuais enquanto `navigator.onLine` for `true`, impedindo que os serviços devolvam `[]` silenciosamente.
  3. Em `apiWhatsapp.ts`, ler `import.meta.env.VITE_WHATSAPP_API_URL` e `import.meta.env.VITE_WHATSAPP_API_KEY` (removendo URL fixa `http://localhost:8082` e segredo literal `treino_master_key_2025`), exportar `isWhatsappConfigured()` e orientar claramente em `Settings.tsx` quando não configurado.
- **Rationale**: Atende diretamente aos Princípios I, II e IV da Constituição e prepara o aplicativo para deploy comercial seguro na Vercel sem quebrar o funcionamento atual.
