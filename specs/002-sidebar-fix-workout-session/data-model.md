# Data Model: Correção da Barra Lateral e Aba de Sessão de Treino ao Vivo

**Feature**: `002-sidebar-fix-workout-session` | **Date**: 2026-12-14

> Nenhuma alteração de esquema no banco Supabase é necessária. A aba "Sessão de Treino" reutiliza integralmente `alunos`, `workouts`, `exercises` e `exercise_sets` via `getAlunos` e `createWorkout`, gravando o resumo opcional da sessão em `workouts.observacoes`.

## Entities

### 1. `SessionTimerState` (`src/hooks/useSessionTimers.ts` & `src/lib/sessionTimers.ts`)
Controla o cronômetro geral da aula.

| Field | Type | Validation / Rules |
|-------|------|--------------------|
| `elapsedSeconds` | `number` | Inteiro `>= 0` derivado de timestamps monotônicos (`Math.floor`). |
| `isRunning` | `boolean` | Indica se o cronômetro da sessão está ativo. |
| `formatted` | `string` | Saída determinística `HH:MM:SS` via `formatSessionElapsed(elapsedSeconds)`. |

### 2. `RestTimerState` (`src/hooks/useSessionTimers.ts` & `src/lib/sessionTimers.ts`)
Controla o descanso editável entre séries.

| Field | Type | Validation / Rules |
|-------|------|--------------------|
| `configuredSeconds` | `number` | Inteiro válido entre `5` e `3600` (padrão `60`). Valores inválidos (`<= 0`, `NaN`, texto não numérico) são rejeitados mantendo o fallback seguro. |
| `remainingSeconds` | `number` | Inteiro entre `0` e `configuredSeconds`. |
| `status` | `'idle' \| 'running' \| 'paused' \| 'finished'` | Transições: `idle` → `running` → `paused`/`finished`; edição/reinício retorna a `idle` ou inicia `running` com novo alvo. |
| `soundEnabled` | `boolean` | Padrão `true`; controla alerta sonoro via Web Audio API ao atingir `0`. |

### 3. `HeartRateSessionSummary` (`src/lib/heartRateBluetooth.ts`)
Estado agregado das leituras recebidas do sensor cardíaco Bluetooth durante a sessão.

| Field | Type | Validation / Rules |
|-------|------|--------------------|
| `currentBpm` | `number \| null` | Último BPM válido recebido (`20..250`), ou `null` se nenhuma leitura ocorreu. |
| `avgBpm` | `number \| null` | Média arredondada (`Math.round(sumBpm / sampleCount)`) ou `null`. |
| `maxBpm` | `number \| null` | Maior BPM registrado na sessão ou `null`. |
| `minBpm` | `number \| null` | Menor BPM registrado na sessão ou `null`. |
| `sampleCount` | `number` | Inteiro `>= 0` indicando total de amostras válidas coletadas. |
| `sumBpm` | `number` | Acumulador interno (`>= 0`) para cálculo preciso da média. |

### 4. `BluetoothConnectionStatus` (`src/hooks/useBluetoothHeartRate.ts`)
| Value | Meaning |
|-------|---------|
| `'unsupported'` | Navegador/contexto sem suporte à Web Bluetooth API. |
| `'disconnected'` | Suportado, nenhum sensor conectado no momento. |
| `'connecting'` | Pareamento/conexão GATT em andamento. |
| `'connected'` | Sensor conectado e assinando notificações `0x2A37` em tempo real. |

### 5. `SessionWorkoutDraft` (`src/components/WorkoutSession.tsx` & `src/components/session/SessionParserSection.tsx`)
Estado do treino sendo registrado durante a sessão.

| Field | Type | Validation / Rules |
|-------|------|--------------------|
| `selectedAlunoId` | `string` | Obrigatório (UUID de aluno cadastrado) para habilitar salvamento. |
| `dataTreino` | `string` | Data local ISO `YYYY-MM-DD` (padrão `formatLocalIsoDate(new Date())`). |
| `tipoTreino` | `string` | Opcional (ex.: `"Treino B - Costas/Bíceps"`). |
| `workoutText` | `string` | Entrada textual compatível com `parseWorkoutTextModel`. |
| `manualNotes` | `string` | Observações livres editáveis pelo professor; combinadas via `buildSessionNotes` ao salvar. |
| `includeSessionSummaryInNotes` | `boolean` | Padrão `true`; inclui duração do cronômetro e resumo de BPM (se houver) em `observacoes` no momento de salvar. |
| `parsedWorkout` | `ParsedWorkout` | Derivado via `useMemo(() => parseWorkoutTextModel(workoutText), [workoutText])` — fonte única de verdade idêntica à aba Parser. |

## State Transitions

### Fluxo da Barra Lateral
1. **Desktop Expandida ↔ Recolhida**: Alterna `state` (`expanded` / `collapsed`); no estado recolhido, oculta textos extensos e exibe ícones centralizados com `Tooltip`.
2. **Mobile Fechada ↔ Aberta**: Botão `<SidebarTrigger />` no cabeçalho mobile abre a gaveta (`openMobile = true`); clique em qualquer `NavLink` navega e define `openMobile = false`.

### Fluxo da Sessão de Treino
1. **Preparação**: Professor seleciona aluno cadastrado, confirma data/tipo e inicia o cronômetro da sessão (e, opcionalmente, conecta o monitor cardíaco Bluetooth).
2. **Execução**: Entre séries, professor usa/edita o temporizador de descanso (atalhos ou edição manual) e anota exercícios no Parser integrado; a quantificação de exercícios, séries, repetições e volume (kg) atualiza sem interromper cronômetros nem perder foco.
3. **Finalização e Salvamento**: Professor aciona "Salvar Treino da Sessão" → validação (`selectedAlunoId` preenchido e `parsedWorkout.exercises.length > 0`) → `createWorkout` persiste no Supabase incluindo `observacoes` construídas por `buildSessionNotes` → `queryClient.invalidateQueries({ queryKey: ['workouts'] })` → toast de confirmação. Em caso de falha de rede/offline, os dados digitados permanecem intactos para nova tentativa.
