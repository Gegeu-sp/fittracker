# Research: Ciclo 1 — Ganhos Rápidos Operacionais sem Alterar o Banco

**Feature**: `012-cycle1-operational-quick-wins`  
**Date**: 2026-12-22

Todas as decisões técnicas abaixo respeitam a restrição explícita de **zero migrações de banco de dados**, **zero novas dependências npm** e conformidade integral com a Constituição FitTracker v1.0.0.

## 1. Persistência e Leitura de PSE (1–10) sem Migração de Banco

- **Decision**: Gravar a PSE selecionada pelo professor no campo existente `workouts.observacoes` usando o formato estruturado `PSE: <valor>/10 (<rótulo>)` dentro de `buildSessionNotes` (`src/lib/sessionTimers.ts`), sempre que `rpe` estiver entre `1` e `10` (independentemente de `includeAutoSummary` estar ativo ou não). Extrair `rpe`, `rpeLabel` e `hasRpe` via regex em `parseSessionTelemetry` (`src/lib/studentAnalytics.ts`). No rascunho da aula, adicionar o campo opcional `sessionRpe: number | null` em `SessionDraft` (`src/lib/sessionDraft.ts`) mantendo compatibilidade retroativa com `SESSION_DRAFT_SCHEMA_VERSION = 1` (rascunhos antigos sem a chave assumem `null`).
- **Rationale**: Reaproveita o mesmo padrão já validado em produção para `Duração da sessão:` e `FC Bluetooth:`, mantém 100% de compatibilidade com treinos legados e garante visibilidade imediata no Histórico, no `SessionDetailDrawer` e nas análises do aluno sem alterar tabelas ou políticas RLS.
- **Alternatives considered**:
  - *Adicionar coluna `rpe` em `workouts`*: descartada — viola o escopo do Ciclo 1 (zero migrações de banco).
  - *Armazenar PSE apenas no `localStorage`*: descartada — perderia o dado entre dispositivos e impediria consulta no histórico de outros navegadores.

## 2. Comparativo da Última Execução e Ajuste Rápido na Sessão ao Vivo (`M2`)

- **Decision**:
  - Consultar o histórico do aluno selecionado usando TanStack Query com a chave já existente `["student-workouts", selectedAlunoId]` e `getWorkoutsByAluno(selectedAlunoId)`.
  - Construir em `src/lib/sessionLiveHelpers.ts` a função pura `findLastExerciseExecutionMap(workouts, excludeDateOrId?)`, normalizando nomes de exercício com `normalizeExerciseKey` (trim, lowercase, remoção de diacríticos via `NFD` e colapso de espaços). Para cada exercício, registrar a sessão mais recente por `data_treino` (desempatando por `created_at` desc) com data, resumo compacto de séries e maior carga executada.
  - Implementar ajuste rápido por série via função pura `adjustWorkoutSetInText(workoutText, exerciseIndex, setIndex, delta)` que analisa o texto com `parseWorkoutTextModel`, altera carga (`weightKg`, clamp `>= 0`, passo padrão `2 kg` ou `5 kg` se configurado) ou repetições (`reps`, clamp `>= 1`, preservando formato unilateral como `10/10` → `11/11`) e re-serializa o roteiro com `serializeWorkoutToText`.
- **Rationale**: Mantém `workoutText` + `parseWorkoutTextModel` como **fonte única de verdade** (Princípio I da Constituição), evita estado paralelo divergente entre controles rápidos e texto do parser, e reutiliza o cache do TanStack Query sem chamadas extras quando os dados do aluno já foram carregados.
- **Alternatives considered**:
  - *Editar um estado separado de exercícios fora de `workoutText`*: descartada — causaria dessincronização entre o texto exibido, o rascunho persistido e o volume salvo.
  - *Criar catálogo de aliases já no Ciclo 1*: descartada — escopo reservado ao Ciclo 2 (`F4`).

## 3. Filtros Combináveis, Busca e Drawer no Histórico (`M1`)

- **Decision**:
  - Criar `src/lib/historyFiltering.ts` contendo `extractWorkoutTypes`, `filterWorkouts` (busca textual sem caixa/acento em nome do aluno, tipo de treino, nomes dos exercícios e observações; filtros combináveis de `alunoId`, `periodPreset` `7d`/`30d`/`90d`/`all`/`custom` com validação de intervalo e `tipoTreino`) e `toNormalizedSessionFromWorkout` (adaptador puro de `WorkoutWithDetails` para `NormalizedSession`).
  - Reutilizar `SessionDetailDrawer.tsx` no `WorkoutHistory.tsx`, adicionando suporte opcional a `studentName`, `studentPhone`, `onLoadInLiveSession` e ação **"Abrir no WhatsApp"** no rodapé do drawer.
  - Passar `{ loadWorkout: workout }` via `location.state` para `/session`; em `WorkoutSession.tsx`, quando houver `loadWorkout` no state, inicializar o rascunho da sessão com `selectedAlunoId`, `tipoTreino`, `workoutText` serializado e `dataTreino` de hoje (limpando o `history.replaceState` em seguida).
- **Rationale**: Elimina duplicação de UI reaproveitando o `SessionDetailDrawer` já existente e garante que `computeHistoryStats(filteredWorkouts)` continue recalculando os cartões de resumo com fidelidade ao filtro ativo.
- **Alternatives considered**:
  - *Criar um segundo drawer exclusivo para o Histórico*: descartada — duplicaria layout e manutenção.
  - *Fazer filtros via query SQL no Supabase*: descartada — os treinos já estão carregados na chave `["workouts"]` via TanStack Query; filtragem em memória pura é instantânea e funciona offline.

## 4. Relatório Mensal com Seletor de Mês, PRs e Exportação CSV/PDF (`M4`)

- **Decision**:
  - Criar `src/lib/monthlyReportExport.ts` com funções puras:
    - `listAvailableMonths(workouts, referenceDate)`: lista meses com treinos + mês atual em ordem decrescente (`YYYY-MM`).
    - `computeStudentMonthlyReport(workouts, yearMonth)`: calcula total de sessões, volume total, média por sessão, frequência semanal média (`sessões / semanas do mês`), distribuição por `tipo_treino` e **Recordes Pessoais (PRs)** do mês.
    - Para PRs, comparar cada exercício válido do mês (`weightKg > 0` e `effectiveReps > 0`) contra **todo o histórico estritamente anterior ao início de `yearMonth`**: se já houve execução anterior e a maior carga OU maior 1RM estimado (Epley) aumentou, classificar como `kind: "pr"`; se nunca existiu antes daquele mês, classificar como `kind: "first_record"`.
    - `buildReportsCsv(workouts, options)`: gerar CSV compatível com Excel em português usando **UTF-8 BOM (`\uFEFF`)**, separador `;`, vírgula decimal formatada em `pt-BR` e escape correto (aspas duplas dobradas) para campos com `;`, `"`, ou quebras de linha.
  - Estender `computeReportsSummary` (`src/lib/dashboardMetrics.ts`) com parâmetro opcional `alunoId?: string` (mantendo assinatura retrocompatível para os testes existentes).
  - Implementar impressão/PDF limpa com utilitários `@media print` em `flexi-train-reports/src/index.css` e um container de impressão dedicado (ocultando sidebar, header e controles interativos).
- **Rationale**: Zero dependências externas (dispensa pacotes pesados como `jspdf` ou `pdfmake`), saída vetorial nítida no PDF nativo do navegador e abertura imediata do CSV no Excel/LibreOffice em português sem quebrar acentos ou colunas.
- **Alternatives considered**:
  - *Instalar `jspdf` + `jspdf-autotable`*: descartada — aumenta substancialmente o bundle e viola pragmatismo (YAGNI) quando `@media print` resolve com qualidade superior e zero peso.
  - *Usar `html2canvas` para gerar PDF do relatório*: descartada — produz imagem rasterizada sem texto selecionável e de pior legibilidade em A4.

## 5. Compartilhamento Rápido via WhatsApp sem Servidor Externo (`F7`)

- **Decision**:
  - Criar `src/lib/whatsappShare.ts` com:
    - `resolveStudentPhone(student)`: prioriza `student.whatsapp` (não vazio após trim), fallback para `student.telefone`; normaliza removendo não dígitos e garante DDI `55` sem duplicar (`digits.startsWith("55") && digits.length >= 12` mantém; caso contrário prefixa `55` se tiver 10–11 dígitos). Retorna `{ raw, normalized, source: "whatsapp" | "telefone" | "none", display }`.
    - `buildWhatsAppShareUrl(message, student?)`: retorna `https://wa.me/${normalized}?text=${encodeURIComponent(message)}` quando há telefone válido ou `https://wa.me/?text=${encodeURIComponent(message)}` quando não há número cadastrado.
    - `formatSessionShareText(...)`: formata resumo de uma sessão já registrada (aluno, data, tipo, exercícios, volume em `pt-BR`, duração/FC/PSE quando houver).
  - Reutilizar `formatWorkoutShareText` (`workoutCardTheme.ts`) no Parser e `formatMonthlyReportShareText` (`monthlyReportExport.ts`) no Relatório Mensal.
  - Exibir o número de destino priorizado junto/antes da ação **"Abrir no WhatsApp"** e manter o envio de imagem via Evolution API (`apiWhatsapp.ts`) intacto e opcional.
- **Rationale**: Link universal `wa.me` funciona em desktop e mobile para 100% dos usuários, não trafega dados em servidor de terceiros adicional e respeita rigorosamente o Princípio IV da Constituição (prioridade `whatsapp` → `telefone` + exibição do destino).
- **Alternatives considered**:
  - *Depender apenas da Evolution API*: descartada — bloqueia professores sem servidor externo configurado.
  - *Abrir apenas `api.whatsapp.com` sem `wa.me`*: descartada — `wa.me` é o formato oficial e mais curto recomendado pelo WhatsApp.
