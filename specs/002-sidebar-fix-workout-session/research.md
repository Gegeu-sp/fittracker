# Technical Research: Correção da Barra Lateral e Aba de Sessão de Treino ao Vivo

**Feature**: `002-sidebar-fix-workout-session` | **Date**: 2026-12-14

## 1. Diagnóstico e Correção da Barra Lateral (`Sidebar.tsx` e `App.tsx`)

- **Decision**: Corrigir `flexi-train-reports/src/components/Sidebar.tsx` e o layout autenticado em `flexi-train-reports/src/App.tsx` mantendo as primitivas de `src/components/ui/sidebar.tsx` intactas:
  1. Ajustar altura dos botões de navegação (`h-auto min-h-[48px]`) em modo expandido e centralizar ícones (`group-data-[collapsible=icon]:!size-9 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:!p-0`) em modo recolhido, passando `tooltip={item.title}` e `isActive={isActive(item.url)}` para o `SidebarMenuButton`.
  2. Ajustar o padding do `SidebarContent` (`p-3 group-data-[collapsible=icon]:px-1.5 group-data-[collapsible=icon]:py-3`) e ocultar blocos textuais extensos (`group-data-[collapsible=icon]:hidden`) no cabeçalho, no grupo "Resumo Rápido" e no rodapé quando `collapsible=icon`.
  3. Fechar automaticamente a gaveta mobile (`if (isMobile) setOpenMobile(false)`) ao clicar em qualquer link de navegação e adicionar um cabeçalho compacto mobile (`md:hidden`) em `App.tsx` com `<SidebarTrigger />`, título da aplicação e botão de sair sem sobreposição com os títulos das páginas.
  4. Adicionar o item **"Sessão de Treino"** (`/session`) no menu principal sem alterar rotas nem comportamentos existentes.
- **Rationale**:
  - A inspeção do código revelou 4 defeitos concretos na barra lateral atual: (a) `SidebarMenuButton` com `size="default"` força `h-8 overflow-hidden`, cortando a descrição de 2 linhas dos itens; (b) `SidebarContent` com `p-4` dentro da largura recolhida `3rem` (48px) deixa apenas 16px úteis, cortando os ícones; (c) cabeçalho, "Resumo Rápido" e rodapé permanecem visíveis na faixa de 48px quando recolhida, esmagando o texto; (d) em telas `< 768px`, `<SidebarTrigger />` só existia dentro do `Sheet` fechado, tornando impossível abrir o menu no celular.
  - Preservar `src/components/ui/sidebar.tsx` sem alterações desnecessárias evita regressões nos componentes base shadcn/ui.
- **Alternatives considered**:
  - *Substituir o componente `ui/sidebar.tsx` inteiro por um drawer customizado*: Rejeitada por aumentar risco de regressão e descartar atalho `Ctrl+B`, persistência em cookie e acessibilidade do Radix Sheet/Tooltip já presentes.

## 2. Cronômetro da Sessão e Temporizador de Descanso Editável sem Perda de Foco

- **Decision**: Implementar lógica pura de formatação/validação em `src/lib/sessionTimers.ts` (`formatSessionElapsed`, `formatRestTime`, `parseRestDurationInput`, `buildSessionNotes`) e hook dedicado `src/hooks/useSessionTimers.ts` usando timestamps monotônicos (`Date.now()`) com intervalo de 250 ms para evitar deriva quando a aba fica em segundo plano. Isolar a renderização dos relógios no componente `SessionTimerCard.tsx` e expor o tempo decorrido atual para o salvamento via callback/ref (`elapsedSecondsRef`) para que a digitação na área do Parser integrado não sofra re-renders a cada tick. Para o alerta sonoro opcional ao encerrar o descanso, sintetizar um bipe breve com `AudioContext` (Web Audio API) protegido por `try/catch`, sem arquivos de áudio externos.
- **Rationale**:
  - Timers baseados apenas em `setInterval(..., 1000)` acumulam atraso quando o navegador reduz frequência de timers em segundo plano.
  - Isolar o estado de tick do componente de texto garante zero travamento ou perda de foco durante a digitação (FR-014).
  - Web Audio API funciona offline, não adiciona dependências nem assets binários e respeita a preferência de som opcional do professor.
- **Alternatives considered**:
  - *Guardar `elapsedSeconds` diretamente no componente raiz `WorkoutSession.tsx`*: Rejeitada porque causaria re-renderização completa da área do Parser e lista de exercícios a cada segundo.

## 3. Monitor Cardíaco via Web Bluetooth (Perfil Padrão GATT 0x180D / 0x2A37)

- **Decision**: Implementar parser binário puro em `src/lib/heartRateBluetooth.ts` seguindo a especificação oficial Bluetooth SIG para a característica Heart Rate Measurement (`0x2A37`, serviço `0x180D`), suportando formatos 8-bit (`flags & 0x01 === 0`) e 16-bit little-endian (`flags & 0x01 === 1`), validação de faixa fisiológica (`20..250 bpm`), agregação pura da sessão (`recordHeartRateSample`: `currentBpm`, `avgBpm`, `maxBpm`, `minBpm`, `sampleCount`) e detecção segura de suporte (`isWebBluetoothSupported`). Encapsular a conexão GATT, tratamento de cancelamento silencioso (`NotFoundError`), desconexão inesperada (`gattserverdisconnected`) e cleanup em unmount no hook `src/hooks/useBluetoothHeartRate.ts`, usando tipagem TypeScript local (zero `any`, zero novas dependências npm).
- **Rationale**:
  - Cintas e sensores cardíacos Bluetooth padrão (Polar, Garmin, Magene, Coospo, Wahoo, etc.) implementam o serviço GATT `0x180D` (`heart_rate`) e a característica `0x2A37`.
  - Testar o parser binário (`DataView`) e o acumulador de sessão via Vitest garante confiabilidade da decodificação sem precisar de hardware físico no CI.
  - A degradação graciosa em Safari/Firefox ou contextos sem HTTPS cumpre o Princípio IV da Constituição e FR-008.
- **Alternatives considered**:
  - *Adicionar biblioteca externa de Bluetooth*: Rejeitada por YAGNI (Princípio VI), já que a especificação GATT `0x180D`/`0x2A37` requer ~40 linhas puras e tipadas.

## 4. Integração com o Parser Inteligente de Treinos e Persistência sem Quebra de Banco

- **Decision**: Reutilizar diretamente `parseWorkoutTextModel` e `getExerciseTotalReps` de `src/lib/workoutParserModel.ts` dentro de `SessionParserSection.tsx` (com quantificação reativa via `useMemo` sobre o texto digitado) e persistir via `createWorkout` (`src/services/apiWorkouts.ts`) com invalidação explícita de `['workouts']` no TanStack Query. Registrar a duração da sessão e o resumo de BPM (quando existentes) no campo já existente `observacoes` de `workouts` através de `buildSessionNotes`, permitindo edição pelo professor antes de salvar.
- **Rationale**:
  - Garante 100% de paridade matemática entre a aba "Sessão de Treino" e a aba "Parser de Treinos" (Princípio I e SC-003).
  - Não altera nem quebra o schema do Supabase (`alunos`, `workouts`, `exercises`, `exercise_sets`), preservando compatibilidade imediata com `WorkoutHistory`, `Dashboard` e `WorkoutReports`.
  - Mantém os dados digitados intactos no estado local caso ocorra erro de rede ao salvar (Princípio IV).
- **Alternatives considered**:
  - *Criar migração SQL adicionando colunas `duracao_segundos` e `bpm_medio` em `workouts`*: Rejeitada nesta entrega para respeitar a premissa de não quebrar o app/banco existente e manter entrega enxuta; pode ser considerada futuramente em especificação dedicada de métricas reais de duração.

## 5. Cobertura de Testes Automatizados (Vitest)

- **Decision**: Expandir a suíte Vitest existente em `flexi-train-reports/src/lib/__tests__/` com:
  - `sessionTimers.test.ts`: formatação `HH:MM:SS` e `MM:SS`, parsing de descanso editável (`"90"`, `"1:30"`, valores inválidos/zero/negativos, limites `5..3600s`) e geração de `buildSessionNotes` (com/sem duração, com/sem BPM, com/sem notas manuais).
  - `heartRateBluetooth.test.ts`: decodificação GATT 8-bit e 16-bit little-endian, buffers curtos/inválidos, faixas fora de limite, cálculo incremental de `avgBpm`/`maxBpm`/`minBpm` e detecção `isWebBluetoothSupported`.
- **Rationale**:
  - Cumpre o Princípio V da Constituição e assegura execução rápida junto aos 16 testes já existentes (`npm test`).
