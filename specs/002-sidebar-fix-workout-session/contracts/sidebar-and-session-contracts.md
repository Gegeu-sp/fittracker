# Module, Hook & UI Contracts: Barra Lateral e Sessão de Treino

**Feature**: `002-sidebar-fix-workout-session` | **Date**: 2026-12-14

## 1. Pure Logic Contracts (`flexi-train-reports/src/lib/`)

### `sessionTimers.ts`
- `REST_PRESETS_SECONDS: readonly number[]` — `[30, 45, 60, 90, 120, 180]`.
- `formatSessionElapsed(totalSeconds: number): string`
  - **Contract**: Valores `< 0` ou não finitos retornam `"00:00:00"`. Formata como `HH:MM:SS` com zero-padding de 2 dígitos.
- `formatRestTime(totalSeconds: number): string`
  - **Contract**: Valores `< 0` ou não finitos retornam `"00:00"`. Formata como `MM:SS` (suportando `>= 60` minutos sem truncar).
- `parseRestDurationInput(raw: string, fallbackSeconds = 60): number`
  - **Contract**: Aceita inteiro em segundos (`"90"` → `90`) ou `"MM:SS"` (`"1:30"` → `90`). Valores inválidos (`""`, `"0"`, `"-10"`, `"abc"`, `"1:75"`) retornam `fallbackSeconds`. Valores válidos são limitados ao intervalo `[5, 3600]`.
- `buildSessionNotes(params: { elapsedSeconds: number; hrSummary?: HeartRateSessionSummary | null; manualNotes?: string; includeAutoSummary?: boolean }): string | undefined`
  - **Contract**: Quando `includeAutoSummary !== false`, compõe partes legíveis em pt-BR (`Duração da sessão: HH:MM:SS` se `elapsedSeconds > 0`; `FC Bluetooth: média X bpm | máx Y bpm (N leituras)` se `sampleCount > 0`) somadas às `manualNotes` (trim). Retorna `undefined` se o resultado final for vazio.

### `heartRateBluetooth.ts`
- `HEART_RATE_SERVICE_UUID = 0x180d`
- `HEART_RATE_MEASUREMENT_CHAR_UUID = 0x2a37`
- `INITIAL_HR_SUMMARY: HeartRateSessionSummary`
- `parseHeartRateMeasurement(data: DataView): number | null`
  - **Contract**: Decodifica característica GATT `0x2A37`: bit 0 de `flags = data.getUint8(0)` seleciona formato 8-bit (`getUint8(1)`) ou 16-bit little-endian (`getUint16(1, true)`). Retorna `null` se `byteLength` for insuficiente ou se `bpm < 20 || bpm > 250`.
- `recordHeartRateSample(summary: HeartRateSessionSummary, bpm: number): HeartRateSessionSummary`
  - **Contract**: Ignora `bpm` inválido (`< 20 || > 250 || !Number.isFinite(bpm)`) retornando o mesmo `summary`; caso válido, retorna novo objeto imutável com `currentBpm`, `avgBpm`, `maxBpm`, `minBpm`, `sampleCount + 1`, `sumBpm + bpm`.
- `isWebBluetoothSupported(nav?: { bluetooth?: { requestDevice?: unknown } }): boolean`
  - **Contract**: Determinística e segura em SSR/Node; retorna `true` somente quando `bluetooth.requestDevice` é função.

## 2. Hook Contracts (`flexi-train-reports/src/hooks/`)

### `useSessionTimers.ts`
- **Returns**:
  - `session`: `{ elapsedSeconds, formattedElapsed, isRunning, start, pause, toggle, reset }`
  - `rest`: `{ configuredSeconds, remainingSeconds, formattedRemaining, status, soundEnabled, setSoundEnabled, applyRestInput, selectPreset, start, pause, resume, reset }`
- **Invariants**:
  - Cronômetro baseado em delta temporal (`Date.now()`) sem deriva acumulada.
  - Alerta visual (toast) e sonoro opcional (`AudioContext` protegido por `try/catch`) disparam exatamente uma vez ao atingir `0`.

### `useBluetoothHeartRate.ts`
- **Returns**: `{ status, deviceName, summary, errorMessage, connect, disconnect, resetSummary }`
- **Invariants**:
  - Cancelamento do seletor Bluetooth (`NotFoundError`) retorna silenciosamente a `'disconnected'` sem `errorMessage`.
  - Evento `gattserverdisconnected` atualiza `status` para `'disconnected'`, preserva `summary` coletado e informa o usuário.
  - Desconecta e remove listeners no unmount.

## 3. UI & Routing Contracts

### `Sidebar.tsx` & `App.tsx`
- **Route**: `<Route path="/session" element={<WorkoutSession />} />` adicionada acima de `*` em `App.tsx`, preservando todas as rotas existentes (`/`, `/students`, `/students/:id`, `/parser`, `/workouts`, `/reports`, `/settings`).
- **Sidebar Menu Item**: `{ title: "Sessão de Treino", url: "/session", icon: Timer, description: "Controle ao vivo da aula" }`.
- **Mobile Header (`App.tsx`)**: Barra superior visível em `< md` contendo `<SidebarTrigger />` + título + ação de sair, garantindo acesso universal ao menu lateral em mobile sem sobreposição.
- **Desktop Collapse**: No estado `collapsed`, apenas o ícone de marca, os ícones de menu centralizados com `tooltip={item.title}` e o `<SidebarTrigger />` permanecem visíveis; blocos textuais e "Resumo Rápido" ficam ocultos (`group-data-[collapsible=icon]:hidden`).

### `WorkoutSession.tsx` & `src/components/session/`
- `SessionTimerCard.tsx`: Recebe `elapsedSecondsRef: React.MutableRefObject<number>` (atualizado sem re-renderizar o pai) para fornecer a duração ao salvamento sem interferir na digitação do Parser.
- `HeartRateBluetoothCard.tsx`: Recebe `hrSummaryRef: React.MutableRefObject<HeartRateSessionSummary>` (ou callback estável) para disponibilizar o resumo de BPM ao salvamento sem re-renderizar o editor de texto a cada batimento.
- `SessionParserSection.tsx`: Usa `useQuery({ queryKey: ['students'], queryFn: getAlunos })`, `parseWorkoutTextModel`, `getExerciseTotalReps`, `createWorkout`, e `queryClient.invalidateQueries({ queryKey: ['workouts'] })`.
