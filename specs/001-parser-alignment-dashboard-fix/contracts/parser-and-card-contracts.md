# Module & UI Contracts: Parser de Treinos e Gráfico Semanal

**Feature**: `001-parser-alignment-dashboard-fix` | **Date**: 2026-12-11

## 1. Pure Domain & Layout Contracts (`flexi-train-reports/src/lib/`)

### `workoutParserModel.ts`
- `parseWorkoutTextModel(text: string): ParsedWorkout`
  - **Contract**: Determinística e livre de efeitos colaterais. Preserva todos os formatos já suportados (variação de carga, carga constante, unilateral `10/10`, drop-set, formato tradicional, vírgula decimal). Nunca lança exceção em entrada vazia/malformada (retorna `exercises: []`, totais zerados).
- `parseEffectiveReps(reps: number | string): number`
  - **Contract**: Retorna a soma numérica das repetições (ex.: `"10/10"` → `20`, `"12"` → `12`, inválido → `0`).
- `getExerciseTotalReps(exercise: Exercise): number`
  - **Contract**: Fonte única de verdade para total de repetições de um exercício (usada tanto no resumo quanto em `WorkoutCardPreview`).
- `serializeWorkoutToText(exercises: SerializableExercise[]): string`
  - **Contract**: Converte exercícios persistidos (`EditWorkoutState['exercises']`) de volta para o formato textual aceito por `parseWorkoutTextModel`, preservando ordem, séries, repetições e pesos.

### `workoutCardLayout.ts`
- `computeWorkoutCardLayout(exerciseCount: number, studentName: string): WorkoutCardLayoutConfig`
  - **Contract**:
    - `exerciseCount <= 0`: trata com segurança retornando configuração `spacious` válida.
    - `1..3`: `tier = 'spacious'`, `minHeight = 1280`.
    - `4..6`: `tier = 'standard'`, `minHeight = 1280`.
    - `7..10`: `tier = 'compact'`, `minHeight = 1280`.
    - `11+`: `tier = 'extended'`, `minHeight = 1280`, `allowVerticalGrowth = true`, mantendo tamanhos de fonte legíveis (`exerciseNameFontSize >= 15`, `statValueFontSize >= 16`).
    - Retorna larguras fixas (`setsWidth`, `repsWidth`, `volumeWidth`) para todas as linhas compartilharem exatamente a mesma grade vertical.

### `workoutCardExport.ts`
- `captureElementAsPngDataUrl(elementId: string, minHeight?: number): Promise<string | null>`
  - **Contract**: Aguarda `document.fonts?.ready` quando disponível, mede `width = element.scrollWidth || 720` e `height = Math.max(minHeight ?? 1280, element.scrollHeight)`, captura em `scale: 2` com `html2canvas` sem cortar conteúdo inferior, e restaura estilos temporários em bloco `finally`.
- `downloadDataUrlAsPng(dataUrl: string, filename: string): Promise<void>`
  - **Contract**: Converte data URL em Blob, dispara download e libera `ObjectURL` em `finally`.
- `extractBase64FromDataUrl(dataUrl: string): string | null`
  - **Contract**: Extrai payload base64 após a vírgula para envio via `sendWorkoutImage`.

### `weeklyVolume.ts`
- `formatLocalIsoDate(date: Date): string`
  - **Contract**: Formata data local como `YYYY-MM-DD` usando `getFullYear()`, `getMonth() + 1` e `getDate()`.
- `buildWeeklyVolumeSeries(workouts: Pick<WorkoutWithDetails, 'data_treino' | 'volume_total'>[], referenceDate?: Date): WeeklyVolumePoint[]`
  - **Contract**:
    - Retorna sempre exatamente 7 elementos ordenados do mais antigo (`referenceDate - 6 dias`) até `referenceDate`.
    - Soma `Number(w.volume_total) || 0` para treinos cuja data (`data_treino.split('T')[0]`) corresponda à data local do dia, arredondando com `Math.round`.
    - Com `workouts = []`, retorna os 7 dias com `volume: 0`.

## 2. UI Component Contracts (`flexi-train-reports/src/components/parser/`)

### `WorkoutCardPreview.tsx`
- **Props**: `{ id: string; parsedWorkout: ParsedWorkout | null; studentName: string; date: string }`
- **Invariants**:
  - Renderiza off-screen (`position: fixed; left: -9999px; top: 0`) com `width: 720px; min-height: 1280px; height: auto`.
  - Cada item da lista usa CSS Grid com colunas `[minmax(0,1fr), setsWidth, repsWidth, volumeWidth]` e `tabular-nums`.
  - Usa ícones SVG inline (`lucide-react`) sem dependência de fonte externa de ícones ou imagem remota.
  - Cabeçalho, lista de exercícios, resumo e rodapé permanecem no fluxo vertical sem `overflow: hidden` na lista/conteúdo principal.

### `WorkoutInputPanel.tsx`
- **Props**: Estado controlado de `alunos`, `selectedAlunoId`, `dataTreino`, `tipoTreino`, `workoutText`, `editingId`, `hasParsedWorkout`, `isSaving` e callbacks `onSelectAluno`, `onChangeDataTreino`, `onChangeTipoTreino`, `onChangeWorkoutText`, `onParse`, `onUseExample`, `onSave`.
- **Invariant**: Altura natural independente da quantidade de exercícios no painel de resultado.

### `WorkoutResultPanel.tsx`
- **Props**: `{ parsedWorkout: ParsedWorkout | null; selectedAluno?: AlunoRow; targetNumber: string; usingWhatsapp: boolean; fallbackTelefone: boolean; canSend: boolean; isExporting: boolean; isSendingWhatsapp: boolean; onDownloadStory: () => void; onSendWhatsapp: () => void }`
- **Invariants**:
  - Barra de ações responsiva com `flex-wrap` para badge de destino + Story IG + Enviar WhatsApp sem overflow horizontal.
  - Lista de exercícios alinhada em grade/colunas consistentes com `tabular-nums`, exibindo todos os itens (1 a 25+) sem deformar o painel de entrada.

## 3. Navigation & Cache Invalidation Contracts

- **Edit Navigation (`WorkoutHistory.tsx` → `WorkoutParser.tsx`)**:
  - `navigate('/parser', { state: { editWorkout: workout } })` permanece 100% compatível.
- **Query Cache Synchronization (TanStack Query)**:
  - `WorkoutParser.tsx`: lê alunos via `useQuery({ queryKey: ['students'], queryFn: getAlunos })`; após `createWorkout` ou `updateWorkout`, executa `await queryClient.invalidateQueries({ queryKey: ['workouts'] })`.
  - `WorkoutHistory.tsx`: após `deleteWorkout`, executa `await queryClient.invalidateQueries({ queryKey: ['workouts'] })`.
  - `Dashboard.tsx`: consome `useQuery({ queryKey: ['workouts'], queryFn: getWorkouts })` e deriva `weeklyVolumeData` com `useMemo(() => buildWeeklyVolumeSeries(workouts), [workouts])`, garantindo atualização imediata sem `setState` no render.
