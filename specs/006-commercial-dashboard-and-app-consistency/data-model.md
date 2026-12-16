# Data Model: Dashboard Operacional Comercial e Consistência Funcional

**Feature**: `006-commercial-dashboard-and-app-consistency`  
**Date**: 2026-12-16  
**Scope**: Modelos puros calculados no cliente sobre `alunos`, `workouts`, `exercises` e `exercise_sets` existentes (zero alterações de schema ou migrações Supabase).

---

## 1. Entidades Calculadas do Dashboard (`computeDashboardOverview`)

### 1.1 `PortfolioBreakdown`
- `total`: total de alunos cadastrados
- `active`: `status === "ativo"`
- `paused`: `status === "pausado"`
- `inactive`: `status === "inativo"`

### 1.2 `DailySessionPoint` (Série de 14 dias locais)
- `date`: string ISO local `YYYY-MM-DD`
- `shortDate`: `dd/MM`
- `weekday`: abreviação `pt-BR`
- `sessionsCount`: número exato de sessões naquela data
- `studentNames`: lista ordenada de nomes distintos de alunos atendidos no dia

### 1.3 `StudentOperationalRow` (Resumo individual por aluno)
- `id`: ID do aluno
- `nome`: nome do aluno
- `fotoUrl`: URL do avatar (sanitizada na UI via `safeAvatarSrc`)
- `status`: `"ativo" | "pausado" | "inativo"`
- `whatsapp`: string | null
- `telefone`: string | null
- `totalWorkouts`: total histórico de sessões do aluno
- `lastWorkoutDate`: última data `YYYY-MM-DD` ou `null`
- `daysSinceLastWorkout`: dias corridos locais até a última sessão ou `null`
- `sessionsLast7d`: sessões nos últimos 7 dias
- `sessionsLast28d`: sessões nos últimos 28 dias
- `weeklyFrequency28d`: `Math.round((sessionsLast28d / 4) * 10) / 10`
- `acwrStatus`: `AcwrZoneStatus` calculado individualmente pelo motor `studentAnalytics` (`periodPreset: "84d"`)

### 1.4 `DashboardAttentionAlert` (Radar de Atenção — somente alunos `ativo`)
- `id`: identificador determinístico (`${alunoId}-${type}`)
- `alunoId`: string
- `alunoNome`: string
- `fotoUrl`: string | null
- `type`: `"inactivity" | "acwr_risk" | "acwr_low"`
- `severity`: `"danger" | "warn" | "info"`
- `title`: título curto em `pt-BR`
- `detail`: descrição objetiva (ex.: *"14 dias sem registro de treino"*, *"Nunca treinou — agendar primeira aula"*, *"ACWR individual em 1,62 (>1,5)"*)
- `daysSinceLastWorkout`: `number | null`

**Regras de ordenação**: `danger` -> `warn` -> `info`, depois por maior tempo sem treino.

---

## 2. Entidades de Relatórios e Histórico

### 2.1 `ReportsSummary` (`computeReportsSummary`)
- `periodDays`: número de dias do filtro local (`7 | 30 | 90 | 365`)
- `startDate` / `endDate`: intervalo local `YYYY-MM-DD`
- `totalWorkouts`: total de sessões no período
- `totalExercises`: soma de execuções no período
- `totalSets`: soma de séries no período
- `studentsTrainedCount`: quantidade de alunos distintos com `>= 1` treino no período
- `totalRegisteredStudents`: total de alunos cadastrados
- `avgSessionsPerWeek`: média semanal no período
- `weeklySessionsSeries`: `{ weekLabel: string; weekStart: string; sessions: number; uniqueStudents: number }[]`
- `topActiveStudents`: alunos com `workoutCount > 0` ordenados por `workoutCount` decrescente (incluindo `id`, `nome`, `workoutCount`, `totalVolume`)
- `topExercises`: `{ name: string; count: number }[]` agrupado por `nome.trim().toLowerCase()`

### 2.2 `HistoryStats` (`computeHistoryStats`)
- `totalWorkouts`: contagem dos treinos visíveis no filtro
- `totalVolume`: soma de `volume_total` dos treinos visíveis
- `uniqueExercisesCount`: contagem de nomes distintos reais (`nome.trim().toLowerCase()`) nos treinos visíveis
