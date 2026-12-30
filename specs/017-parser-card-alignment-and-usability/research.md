# Research & Architectural Decisions: Alinhamento do Cartão Exportado do Parser e Usabilidade

**Feature**: `017-parser-card-alignment-and-usability`  
**Date**: 2026-12-30

## D1 — Layout Flex explícito em `WorkoutCardPreview` + `onclone` em `workoutCardExport.ts` (`P1–P6`)
- **Decision**:
  - Substituir `display: grid` (`minmax(0, 1fr)` + `columnGap`) no cabeçalho, nas linhas de exercícios e no grid 2×2 de **Resumo da Sessão** por **`display: flex`** com larguras fixas explícitas (`flex: "1 1 0"`, `minWidth: 0` para o exercício + `width` e `flexShrink: 0` + `marginLeft` explícito para Séries, Reps e Volume; 2 linhas `flex` de 2 colunas com `marginRight` no Resumo).
  - Aplicar o mesmo recuo esquerdo (`checkOffset = iconSize + 10`) no texto do cabeçalho **Exercício** para alinhar exatamente acima dos nomes abaixo.
  - Trocar `overflowWrap: "anywhere"` por `overflowWrap: "break-word"`, `wordBreak: "normal"`, `textAlign: "left"` nos nomes e na frase do rodapé (zero corte no meio da sílaba).
  - Alinhar o ícone de check em `alignItems: "flex-start"` com `marginTop` calibrado para ficar nivelado com a 1ª linha de exercícios que ocupam 2+ linhas.
  - Rebalancear `workoutCardLayout.ts`: ampliar `volumeWidth` (`114–126px`) e aplicar `whiteSpace: "nowrap"` nos valores numéricos (`8.712,5`, `12.480`).
  - Definir `lineHeight` explícito em badges, pílulas e rodapé para eliminar *baseline shift* no `html2canvas`.
  - Passar `scrollX: 0`, `scrollY: 0` e callback `onclone` em `captureElementAsPngDataUrl` garantindo `display: block` no SVG clonado (evitando deslocamento vertical vindo do reset global do Tailwind) e posicionamento limpo independente da rolagem da página.
  - Passar `effectiveCardPreferences` e `trainerSignatureLine` também para `WorkoutCardPreviewModal` para fidelidade 100% entre modal e PNG baixado.
- **Rationale**: `html2canvas` v1.4 possui limitações conhecidas em CSS Grid com `minmax()`, `gap` em alguns contextos e *baseline* de `inline-flex` com `svg`. Flexbox explícito com larguras fixas produz renderização pixel-perfect em desktop e mobile.
- **Alternatives considered**: *Trocar `html2canvas` por outra lib*: rejeitado (sem novas dependências npm, risco alto de regressão e bundle maior).

## D2 — Rascunho automático no Parser e seletor unificado de Ficha Ativa / Modelo (`U1`)
- **Decision**:
  - Criar módulo puro `src/lib/parserDraft.ts` gerenciando rascunho de novo treino escopado por `userId` (`fittracker_parser_draft_v1:<userId>`), restaurado automaticamente em `WorkoutParser.tsx` apenas quando **não** há `location.state` (`editWorkout`, `prefillTemplate`, `prefillParser`, `preselectedAlunoId`), e limpo ao salvar ou clicar em **Limpar rascunho**.
  - Criar componente reutilizável `src/components/parser/LoadPlanOrTemplatePopover.tsx` (Popover/Dialog listando primeiro as divisões da Ficha Ativa do aluno selecionado e depois os Modelos da biblioteca), integrado tanto em `WorkoutInputPanel` (`/parser`) quanto em `SessionParserSection` (`/session`). Se já houver texto diferente digitado, pede confirmação antes de substituir.
- **Rationale**: Elimina perda de digitação ao trocar de aba no `/parser` e remove 2–3 cliques ao carregar fichas/modelos.

## D3 — Ocultar botão de envio via Evolution API quando não configurado (`U4`)
- **Decision**: Em `WorkoutResultPanel.tsx`, consultar `isWhatsappConfigured()` (já exportada por `src/services/apiWhatsapp.ts`) e exibir o botão **Enviar Cartão** somente quando a integração estiver configurada. O botão **Abrir no WhatsApp** (`wa.me`) permanece sempre visível.
- **Rationale**: Evita confusão e erros ao clicar em um recurso externo não configurado.

## D4 — Passo de carga configurável (`1 / 2 / 2,5 / 5 kg`) na Sessão ao Vivo (`U7`)
- **Decision**: Adicionar `WEIGHT_STEP_OPTIONS = [1, 2, 2.5, 5] as const` e helpers `loadWeightStepKg` / `saveWeightStepKg` (`fittracker_weight_step_v1:<userId>`) em `src/lib/parserDraft.ts`. Em `SessionParserSection.tsx`, exibir seletor discreto no cabeçalho do checklist aplicando o passo escolhido aos botões `- / +` de carga.
- **Rationale**: Adapta os ajustes rápidos à realidade de anilhas e halteres de diferentes academias.

## D5 — Barra de navegação inferior mobile + convivência com `SessionFloatingTimerBar` (`U2`)
- **Decision**: Criar `src/components/MobileBottomNav.tsx` (`md:hidden fixed bottom-0 inset-x-0 z-30 h-16 border-t bg-card/95 backdrop-blur-md`) com 5 atalhos (**Início** `/`, **Alunos** `/students`, **Sessão** `/session`, **Agenda** `/schedule` e **Menu** chamando `useSidebar().setOpenMobile(true)`). Aplicar `pb-16 md:pb-0` em `<main>` no `App.tsx`. Na `SessionFloatingTimerBar.tsx`, ajustar posicionamento para `bottom-[4.75rem] md:bottom-3` e `pb-44 md:pb-28` em `WorkoutSession.tsx`.
- **Rationale**: Permite navegar com uma mão no celular sem sobrepor o cronômetro flutuante nem botões finais das telas.

## D6 — Último treino + ações rápidas nos cards de Alunos (`U3`)
- **Decision**: Derivar `lastWorkoutDateByStudent` diretamente da query `["workouts"]` já carregada em `StudentList.tsx` (zero chamadas extras à API), exibindo badge **Hoje / Há Xd / Sem treinos** e 3 botões discretos de 1 toque (**Sessão**, **Treino** -> `/parser` com `state: { preselectedAlunoId }`, e **WhatsApp** via `buildWhatsAppShareUrl`). Atualizar `WorkoutParser.tsx` para hidratar `preselectedAlunoId` vindo de `location.state`.
- **Rationale**: Agiliza o início de aula ou contato direto da lista de alunos.

## D7 — Exercício extra e troca de senha no App do Aluno (`U5`) + Recorrência semanal na Agenda (`U6`)
- **Decision**:
  - `EditableCheckinExercise` ganha `isExtra?: boolean`; helper puro `createExtraCheckinExercise` em `src/lib/studentCheckin.ts`; modal **+ Adicionar exercício** em `StudentAppShell.tsx` (com botão de remover exercício extra antes de enviar). Não altera `workout_templates`.
  - Modal **Alterar senha** no cabeçalho de `StudentAppShell.tsx` reutilizando `updateAccountPassword` de `src/services/apiAuth.ts` (validação mín. 6 chars + confirmação).
  - Helper puro `expandWeeklyRecurrenceDates(startDateIso, weekdays, weeksCount)` em `src/lib/scheduleHelpers.ts` (0=Dom..6=Sáb, `weeksCount` 1..12, deduplicado e ordenado) + `createScheduledSessionsBatch` em `src/services/apiSchedule.ts` (insert em lote único, mantendo alertas de conflito não bloqueantes).
- **Rationale**: Zero alterações de esquema no banco de dados e reutilização total dos serviços e validadores já existentes.
