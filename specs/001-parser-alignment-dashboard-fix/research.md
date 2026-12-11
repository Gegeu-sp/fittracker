# Technical Research: Alinhamento Universal do Parser de Treinos e Estabilidade do Painel Principal

**Feature**: `001-parser-alignment-dashboard-fix` | **Date**: 2026-12-11

## 1. Alinhamento Universal e Dimensão Adaptativa do Cartão Visual Exportado

- **Decision**: Substituir o layout de altura fixa (`height: 1280px; overflow: hidden`) e flex irregular do `BlueWorkoutCard` por um componente dedicado (`WorkoutCardPreview.tsx`) guiado por uma função pura de cálculo de layout (`src/lib/workoutCardLayout.ts`), utilizando **CSS Grid com trilhas fixas para as colunas de métricas** (`minmax(0, 1fr)` para nome do exercício + larguras fixas com `font-variant-numeric: tabular-nums` para `séries`, `reps` e `kg`) e **altura mínima `1280px` com expansão vertical automática (`height: auto`)** para treinos extensos. Na captura com `html2canvas`, medir dinamicamente `Math.max(1280, element.scrollHeight)` em vez de passar `height: 1280` fixo.
- **Rationale**:
  - A versão atual em `WorkoutParser.tsx` possui `height: 1280px`, `.main-content { overflow: hidden }` e captura `html2canvas` travada em `height: 1280`, causando cortes de exercícios ou colisão com o resumo/rodapé a partir de ~10 exercícios.
  - O uso de `flex` sem trilhas fixas nas métricas faz caixas com valores maiores (ex.: `12400 kg` vs `80 kg`) deslocarem o alinhamento vertical entre linhas adjacentes.
  - O modelo de 4 faixas de densidade (`spacious`: 1–3, `standard`: 4–6, `compact`: 7–10, `extended`: 11+) preserva a proporção exata 9:16 (720×1280) para treinos de 1 a 10 exercícios e expande verticalmente de forma limpa para 11–25+ exercícios, mantendo compatibilidade com envio único via WhatsApp e zero cortes.
- **Alternatives considered**:
  - *Paginação em múltiplas imagens 9:16 (`Página 1 de N`)*: Rejeitada como padrão porque exige alterar o fluxo de download para múltiplos arquivos/ZIP e o serviço `sendWorkoutImage` (atualmente disparo único), além de divergir da premissa registrada em `spec.md`.
  - *Redução contínua de fonte até caber em 1280px*: Rejeitada porque com 15–25 exercícios o texto fica ilegível em tela de celular.

## 2. Remoção de Dependências Externas Frágeis na Renderização do Cartão

- **Decision**: Substituir os ícones externos de fonte (`@import url('...Material+Icons')` e `<i className="material-icons">...</i>`) e a imagem de fundo externa (`https://sfile.chatglm.cn/...`) dentro do cartão visual por ícones SVG inline (`lucide-react`) e padrão geométrico/gradiente CSS puro.
- **Rationale**:
  - Quando o usuário está em rede restrita ou a fonte de ícones atrasa, o `html2canvas` captura o texto literal do ligature (`check_circle`, `fitness_center`, `local_fire_department`), quebrando completamente o alinhamento e a estética do cartão.
  - Ícones SVG inline renderizam instantaneamente, funcionam offline (Princípio IV da Constituição) e garantem alinhamento determinístico no `html2canvas`.
- **Alternatives considered**:
  - *Manter Material Icons com `document.fonts.ready`*: Rejeitada porque ainda falha offline ou em CORS restritivo e mantém dependência de URL externa não controlada (`chatglm.cn`).

## 3. Decomposição Modular de `WorkoutParser.tsx` e Alinhamento na Tela

- **Decision**: Decompor `WorkoutParser.tsx` (atualmente 1.779 linhas) em módulos coesos:
  - `src/lib/workoutParserModel.ts`: manter como fonte única de verdade e adicionar helpers puros `getExerciseTotalReps`, `serializeWorkoutToText` e tipagem exportada reutilizada por todos os consumidores.
  - `src/lib/workoutCardLayout.ts`: lógica pura e testável de densidade, tipografia e colunas do cartão exportado.
  - `src/lib/workoutCardExport.ts`: isolamento da captura `html2canvas` (com medição real de altura), download PNG e extração base64.
  - `src/components/parser/WorkoutCardPreview.tsx`: cartão visual alinhado com CSS Grid e ícones SVG.
  - `src/components/parser/WorkoutInputPanel.tsx`: formulário de aluno, data, tipo, entrada de texto e ações de processamento/exemplo/salvamento.
  - `src/components/parser/WorkoutResultPanel.tsx`: resumo de totais, barra de ações responsiva (`flex-wrap`) e lista alinhada de exercícios (com `items-start` na grade principal de 2 colunas para não esticar o painel de entrada e rolagem vertical controlada em listas longas).
  - `src/components/WorkoutParser.tsx`: orquestrador enxuto usando `useQuery` (`['students']`) e `useQueryClient().invalidateQueries({ queryKey: ['workouts'] })`, removendo o código morto `createWorkoutCanvas` (~220 linhas não utilizadas) e o atraso artificial de `1500ms` no `handleParseWorkout`.
- **Rationale**:
  - Atende diretamente aos Princípios I, III e VI da Constituição (fonte única de verdade, modularidade, eliminação de código morto e `any`, uso de TanStack Query).
  - Resolve o desalinhamento na tela quando há muitos exercícios (evitando esticamento da coluna esquerda e quebra da barra de ações com badge WhatsApp + Story IG + Enviar WhatsApp).
  - Remover o `setTimeout(..., 1500)` torna o parsing instantâneo (melhorando SC-004).
- **Alternatives considered**:
  - *Editar apenas CSS inline dentro do `WorkoutParser.tsx` monolítico*: Rejeitada por violar o Princípio III da Constituição e manter código morto (`createWorkoutCanvas`) e cálculos duplicados de repetições em 3 locais distintos.

## 4. Correção de `setState` em Render no `Dashboard.tsx` e Invalidação de Cache

- **Decision**:
  1. Extrair função pura `buildWeeklyVolumeSeries(workouts, referenceDate?)` em `src/lib/weeklyVolume.ts` usando datas locais (`YYYY-MM-DD` sem conversão UTC) para os 7 dias consecutivos encerrando na data de referência.
  2. Em `Dashboard.tsx`, remover `useState<WeeklyVolumePoint[]>([])` e o bloco `if (...) setWeeklyVolumeData(...)` executado durante o render, substituindo por `const weeklyVolumeData = useMemo(() => buildWeeklyVolumeSeries(workouts), [workouts])`.
  3. Invalidar explicitamente a query `['workouts']` via `useQueryClient()` após `createWorkout`/`updateWorkout` em `WorkoutParser.tsx` e após `deleteWorkout` em `WorkoutHistory.tsx`.
- **Rationale**:
  - `Dashboard.tsx` atualmente chama `setWeeklyVolumeData` no corpo do render somente quando `weeklyVolumeData.length === 0`, gerando erro/aviso React de atualização durante render e congelando o gráfico após o primeiro carregamento.
  - Como `App.tsx` configura `staleTime: 5 * 60 * 1000` e `refetchOnWindowFocus: false`, sem invalidação explícita de `['workouts']` após salvar/editar/excluir, o Dashboard exibiria dados desatualizados por até 5 minutos — quebrando FR-009 e SC-003.
- **Alternatives considered**:
  - *Mover `setWeeklyVolumeData` para um `useEffect`*: Rejeitada porque ainda cria estado derivado redundante e um ciclo extra de renderização; `useMemo` sobre `workouts` é mais simples, puro e imediato.

## 5. Estratégia de Testes Automatizados (Vitest)

- **Decision**: Adicionar `vitest` (`^2.1.8`, compatível com Vite `^5.4.19` e Node 24) como `devDependency` em `flexi-train-reports/package.json` com scripts `"test": "vitest run"` e `"test:watch": "vitest"`, cobrindo testes unitários puros em `flexi-train-reports/src/lib/__tests__/`:
  - `workoutParserModel.test.ts` (formatos suportados, séries unilaterais `10/10`, decimais com vírgula, `getExerciseTotalReps`, `serializeWorkoutToText`, paridade de totais para 1 a 25 exercícios).
  - `workoutCardLayout.test.ts` (faixas de densidade para 1, 3, 6, 10, 15, 20 e 25 exercícios, alinhamento de colunas fixas, ajuste de título para nomes longos e altura mínima >= 1280px).
  - `weeklyVolume.test.ts` (janela local de 7 dias, soma de múltiplos treinos no mesmo dia, atualização após adição/edição/remoção, lista vazia e valores `null`/`undefined`).
- **Rationale**:
  - Cumpre o Princípio V da Constituição (Vitest para lógica crítica) com configuração mínima (reaproveitando alias `@` do `vite.config.ts`) e execução rápida em ambiente Node sem precisar de navegador headless.
- **Alternatives considered**:
  - *Apenas teste manual via `/dev/parser-tester`*: Rejeitada por violar o Princípio V da Constituição e não cobrir `workoutCardLayout` nem `weeklyVolume`.
