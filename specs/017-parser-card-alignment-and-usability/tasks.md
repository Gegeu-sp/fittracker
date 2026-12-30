---

description: "Lista de tarefas ordenada e acionável para a feature 017-parser-card-alignment-and-usability"
---

# Tasks: Alinhamento do Cartão Exportado do Parser e Pacote Completo de Usabilidade

**Input**: Documentos de design em `/specs/017-parser-card-alignment-and-usability/`  
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/usability-and-card-contracts.md`, `quickstart.md`

**Organization**: Agrupadas por User Story (`US1`–`US5`) para entrega incremental e validação independente. **Zero migrações SQL** e **zero novas dependências npm**.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode ser executada em paralelo (arquivos distintos, sem dependência pendente)
- **[Story]**: User Story correspondente (`[US1]`–`[US5]`)
- Todos os caminhos são relativos à raiz do repositório (`flexi-train-reports/...`)

---

## Phase 1: Setup

- [X] T001 Confirmar baseline dos testes unitários existentes executando `npm --prefix flexi-train-reports test`

---

## Phase 2: Foundational (Lógica Pura e Testes Vitest)

- [X] T002 [P] Criar `flexi-train-reports/src/lib/parserDraft.ts` (`WEIGHT_STEP_OPTIONS = [1, 2, 2.5, 5]`, `loadParserDraft`, `saveParserDraft`, `clearParserDraft`, `hasMeaningfulParserDraft`, `loadWeightStepKg`, `saveWeightStepKg` isolados por `userId`) e suíte de testes `flexi-train-reports/src/lib/__tests__/parserDraft.test.ts`
- [X] T003 [P] Expandir `flexi-train-reports/src/lib/scheduleHelpers.ts` (`expandWeeklyRecurrenceDates` com `weeksCount 1..12` e dias `0..6`, `formatRelativeDaysLabel`) e `flexi-train-reports/src/lib/studentCheckin.ts` (`isExtra?: boolean`, `createExtraCheckinExercise`), com testes correspondentes em `flexi-train-reports/src/lib/__tests__/scheduleHelpers.test.ts` e `flexi-train-reports/src/lib/__tests__/studentCheckin.test.ts`

---

## Phase 3: User Story 1 - Alinhamento, Justificação e Fidelidade do Cartão Exportado do Parser (`P1–P6`) (Priority: P1) 🎯 MVP

- [X] T004 [P] [US1] Rebalancear larguras de colunas em `flexi-train-reports/src/lib/workoutCardLayout.ts` (`volumeWidth` `118–126px`, `setsWidth` `62–74px`, `repsWidth` `72–82px`) e atualizar `flexi-train-reports/src/lib/__tests__/workoutCardLayout.test.ts`
- [X] T005 [P] [US1] Atualizar `flexi-train-reports/src/lib/workoutCardExport.ts` passando `scrollX: 0`, `scrollY: 0`, `x: 0`, `y: 0` e callback `onclone` estabilizando SVGs e posicionamento na captura `html2canvas`
- [X] T006 [US1] Refatorar `flexi-train-reports/src/components/parser/WorkoutCardPreview.tsx` trocando `display: grid` por `display: flex` explícito no cabeçalho, linhas de exercício e resumo 2×2, alinhando recuo do cabeçalho `Exercício`, usando `overflowWrap: "break-word"; wordBreak: "normal"; textAlign: "left"`, `alignItems: "flex-start"` com offset no ícone de check, `whiteSpace: "nowrap"` nas caixas numéricas e `lineHeight` explícito em badges/pílulas/rodapé
- [X] T007 [US1] Atualizar `flexi-train-reports/src/components/parser/WorkoutCardPreviewModal.tsx` e `flexi-train-reports/src/components/WorkoutParser.tsx` para passar `effectiveCardPreferences` e `trainerSignatureLine` ao modal garantindo 100% de fidelidade com o PNG baixado

---

## Phase 4: User Story 2 - Produtividade no Parser e na Sessão ao Vivo (`U1`, `U4`, `U7`) (Priority: P1)

- [X] T008 [P] [US2] Criar componente reutilizável `flexi-train-reports/src/components/parser/LoadPlanOrTemplatePopover.tsx` (carrega divisões da Ficha Ativa do aluno selecionado e Modelos da biblioteca com busca rápida)
- [X] T009 [US2] Atualizar `flexi-train-reports/src/components/WorkoutParser.tsx`, `flexi-train-reports/src/components/parser/WorkoutInputPanel.tsx` e `flexi-train-reports/src/components/parser/WorkoutResultPanel.tsx` para: (a) restaurar/salvar/limpar rascunho automático sem interferir em `editWorkout`/`location.state`; (b) hidratar `preselectedAlunoId`; (c) integrar `LoadPlanOrTemplatePopover` com confirmação antes de sobrescrever; e (d) ocultar botão `Enviar Cartão` quando `isWhatsappConfigured()` for falso
- [X] T010 [P] [US2] Atualizar `flexi-train-reports/src/components/session/SessionParserSection.tsx` para integrar `LoadPlanOrTemplatePopover` (com confirmação se já houver texto) e adicionar seletor persistido de passo rápido de carga (`1 / 2 / 2,5 / 5 kg`) nos botões `- / +` do checklist

---

## Phase 5: User Story 3 - Navegação Mobile com Uma Mão e Ações Rápidas nos Alunos (`U2`, `U3`) (Priority: P1)

- [X] T011 [P] [US3] Criar `flexi-train-reports/src/components/MobileBottomNav.tsx` (`md:hidden fixed bottom-0 inset-x-0 z-30 h-16` com Início, Alunos, Sessão, Agenda e Menu via `useSidebar().setOpenMobile(true)`)
- [X] T012 [US3] Integrar `MobileBottomNav` em `flexi-train-reports/src/App.tsx` (`pb-16 md:pb-0` em `<main>`) e ajustar `flexi-train-reports/src/components/session/SessionFloatingTimerBar.tsx` (`bottom-[4.75rem] md:bottom-3`) e `flexi-train-reports/src/components/WorkoutSession.tsx` (`pb-44 md:pb-28`) para convivência sem sobreposição no mobile
- [X] T013 [P] [US3] Atualizar `flexi-train-reports/src/components/StudentList.tsx` exibindo tempo desde o último treino (`Hoje` / `Ontem` / `Há Xd` / `Sem treinos`) e barra de atalhos 1-toque (**Sessão**, **Treino**, **WhatsApp**) em cada card de aluno

---

## Phase 6: User Story 4 & User Story 5 - App do Aluno (`U5`) e Agenda Recorrente (`U6`) (Priority: P2)

- [X] T014 [P] [US4] Atualizar `flexi-train-reports/src/components/student-app/StudentCheckinExerciseCard.tsx` e `flexi-train-reports/src/components/student-app/StudentAppShell.tsx` adicionando modal **+ Adicionar exercício** (com badge `Extra` e botão remover) e modal **Alterar senha** reutilizando `updateAccountPassword`
- [X] T015 [P] [US5] Adicionar `createScheduledSessionsBatch` em `flexi-train-reports/src/services/apiSchedule.ts` e adicionar opção **Repetir semanalmente** (dias da semana + `1..12` semanas, padrão `4`, com prévia de contagem) no modal de nova aula em `flexi-train-reports/src/components/SchedulePage.tsx`

---

## Phase 7: Polish & Verification

- [X] T016 Executar `npm --prefix flexi-train-reports test`, `npm --prefix flexi-train-reports run lint`, `npx --prefix flexi-train-reports tsc --noEmit -p flexi-train-reports/tsconfig.app.json` e `npm --prefix flexi-train-reports run build` garantindo 0 erros e 0 avisos novos
- [X] T017 Validar cenários de `specs/017-parser-card-alignment-and-usability/quickstart.md` e marcar todas as tarefas `[X]` neste arquivo
- [X] T018 Fazer commit, push para `origin/main` e confirmar deploy `READY` em produção na Vercel
