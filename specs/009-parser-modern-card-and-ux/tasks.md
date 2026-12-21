---

description: "Lista de tarefas ordenada e acionável para a feature 009-parser-modern-card-and-ux"
---

# Tasks: Cartão Exportável Moderno e Integridade do Parser

**Input**: Documentos de design em `/specs/009-parser-modern-card-and-ux/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/parser-card-contracts.md`, `quickstart.md`

**Tests**: Inclui testes unitários em Vitest para temas, preferências isoladas por conta, formatação de compartilhamento, escala adaptativa de exportação e safe-areas do cartão, além de lint, typecheck (`0` erros em todo o projeto) e build de produção.

**Organization**: As tarefas estão organizadas por história de usuário para permitir implementação e validação independentes de cada incremento.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode rodar em paralelo (arquivos distintos, sem dependência bloqueante)
- **[Story]**: História de usuário correspondente (`US1`, `US2`, `US3`, `US4`) — aplicada exclusivamente às fases das histórias de usuário
- Todas as tarefas incluem caminhos exatos a partir da raiz do repositório

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirmar a baseline de testes antes das alterações

- [X] T001 Confirmar a baseline de testes unitários em `flexi-train-reports/package.json` executando `npm --prefix flexi-train-reports test`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Módulos puros de temas/preferências/compartilhamento, exportação segura e safe-areas do cartão

**⚠️ CRITICAL**: As histórias de usuário dependem destes contratos testados

- [X] T002 Criar módulo puro `flexi-train-reports/src/lib/workoutCardTheme.ts` com `WORKOUT_CARD_PREFS_SCHEMA_VERSION = 1`, `WORKOUT_CARD_THEMES` (`emerald-dark`, `midnight-gold`, `clean-light`, `ocean-blue`), `WORKOUT_CARD_THEME_LIST`, `DEFAULT_WORKOUT_CARD_PREFS`, `getWorkoutCardTheme`, `loadWorkoutCardPreferences`, `saveWorkoutCardPreferences` (via `getScopedStorageKey(userId, "workout_card_prefs")`) e `formatWorkoutShareText`
- [X] T003 [P] Estender `flexi-train-reports/src/lib/workoutCardExport.ts` (adicionando `computeSafeExportScale`, `CapturePngOptions` com `backgroundColor` sólido e assinatura retrocompatível em `captureElementAsPngDataUrl`) e ajustar safe-areas verticais de Story em `flexi-train-reports/src/lib/workoutCardLayout.ts`
- [X] T004 [P] Criar `flexi-train-reports/src/lib/__tests__/workoutCardTheme.test.ts` e atualizar `flexi-train-reports/src/lib/__tests__/workoutCardLayout.test.ts` cobrindo temas, isolamento por `userId`, fallback para JSON inválido, `formatWorkoutShareText`, `computeSafeExportScale` e safe-areas

**Checkpoint**: Base pura implementada e coberta por testes unitários

---

## Phase 3: User Story 1 - Integridade e Sincronização em Tempo Real do Parser (Priority: P1) 🎯 MVP

**Goal**: Garantir que o resultado exibido, salvo e exportado nunca fique desatualizado em relação ao texto atual e que todas as linhas não reconhecidas sejam sinalizadas visualmente

**Independent Test**: Editar a carga de uma série após visualizar o resumo e confirmar atualização imediata dos totais; inserir linha inválida e exercício sem séries e verificar alerta listando número, texto e motivo antes de salvar ou exportar

### Implementation for User Story 1

- [X] T005 [US1] Refatorar `flexi-train-reports/src/components/WorkoutParser.tsx` para derivar `parsedWorkout` e `unrecognizedLines` via `useMemo` a partir de `workoutText` (`parseWorkoutTextModel` + `findUnrecognizedWorkoutLines`), eliminando qualquer possibilidade de salvar ou exportar dados desatualizados
- [X] T006 [US1] Exibir alerta visual detalhado de linhas não reconhecidas (número, texto e motivo) em `flexi-train-reports/src/components/parser/WorkoutInputPanel.tsx`

**Checkpoint**: User Story 1 funcional e testável de forma independente como MVP

---

## Phase 4: User Story 2 - Cartão Exportável Moderno, Personalizável e Pré-Visualizável (Priority: P2)

**Goal**: Oferecer cartão exportável moderno sem marca fixa de terceiros, com 4 paletas de alto contraste, assinatura/frase personalizáveis por conta, `tipoTreino`, cabeçalhos de coluna, modos Compacto e Detalhado, pré-visualização fiel e exportação adaptativa robusta

**Independent Test**: Abrir **Pré-visualizar** para treinos de 4 e 20 exercícios, alternar entre os 4 temas e modos Compacto/Detalhado, definir assinatura personalizada, baixar o PNG e confirmar integridade total sem `@argeurodrigueslpo` fixo

### Implementation for User Story 2

- [X] T007 [US2] Redesenhar `flexi-train-reports/src/components/parser/WorkoutCardPreview.tsx` removendo `@argeurodrigueslpo` fixo, aplicando os 4 temas de `workoutCardTheme.ts`, exibindo `tipoTreino`, cabeçalhos de coluna (`Séries`, `Reps`, `Volume`), alternância `compact`/`detailed` (com séries e cargas individuais), rodapé personalizável/ocultável e suporte a `previewMode?: "hidden" | "inline"`
- [X] T008 [P] [US2] Criar `flexi-train-reports/src/components/parser/WorkoutCardPreviewModal.tsx` exibindo a pré-visualização escalada de `WorkoutCardPreview` com seletor de tema, toggle **Compacto** / **Detalhado**, campos de assinatura (`@seuinstagram`) e frase motivacional, e ações **Baixar Story**, **Copiar Texto** e **Enviar WhatsApp**
- [X] T009 [US2] Integrar preferências do cartão por `userId`, abertura do modal de pré-visualização e exportação adaptativa (`backgroundColor` sólido) em `flexi-train-reports/src/components/WorkoutParser.tsx` e `flexi-train-reports/src/components/parser/WorkoutResultPanel.tsx`

**Checkpoint**: User Stories 1 e 2 funcionais de forma independente

---

## Phase 5: User Story 3 - Fluxo de Edição, Produtividade e Compartilhamento Seguro (Priority: P3)

**Goal**: Exibir modo edição com **Cancelar edição**, priorizar alunos ativos com resumo de objetivos, copiar último treino, copiar texto estruturado, confirmar envio WhatsApp e garantir rótulos acessíveis

**Independent Test**: Editar um treino vindo do histórico e acionar **Cancelar edição**; conferir alunos ativos no topo + objetivos; usar **Copiar último treino**; testar **Copiar texto** e confirmação antes do envio WhatsApp

### Implementation for User Story 3

- [X] T010 [US3] Atualizar `flexi-train-reports/src/components/parser/WorkoutInputPanel.tsx` e `flexi-train-reports/src/components/WorkoutParser.tsx` adicionando banner de modo edição com botão **Cancelar edição**, ordenação de alunos ativos no topo com resumo de status/objetivos (`parseStudentObjectives`), botão **Copiar último treino** (`getWorkoutsByAluno` + `serializeWorkoutToText` + `ConfirmDialog`), associação `htmlFor`/`id` em todos os rótulos e indicação clara quando **Salvar no Sistema** está bloqueado
- [X] T011 [US3] Adicionar ação **Copiar texto** (`formatWorkoutShareText`) e confirmação prévia via `ConfirmDialog` (mostrando nome do aluno, número e canal WhatsApp/Telefone) antes de disparar envio em `flexi-train-reports/src/components/parser/WorkoutResultPanel.tsx` e `flexi-train-reports/src/components/WorkoutParser.tsx`

**Checkpoint**: User Stories 1, 2 e 3 funcionais de forma independente

---

## Phase 6: User Story 4 - Higienização de Artefato Legado (Priority: P4)

**Goal**: Remover código morto que mantém referência externa obsoleta e o único erro restante de verificação de tipos do repositório

**Independent Test**: Confirmar ausência de imports e concluir `npx --prefix flexi-train-reports tsc --noEmit -p flexi-train-reports/tsconfig.app.json` com código `0`

### Implementation for User Story 4

- [X] T012 [P] [US4] Remover o arquivo legado sem uso `flexi-train-reports/src/components/WorkoutParserModel.tsx` após confirmar ausência de referências no projeto

**Checkpoint**: Todas as histórias de usuário (`US1`–`US4`) implementadas

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Verificação automatizada completa, build de produção e roteiro ponta a ponta

- [X] T013 [P] Executar `npm --prefix flexi-train-reports test`, `npm --prefix flexi-train-reports run lint`, `npx --prefix flexi-train-reports tsc --noEmit -p flexi-train-reports/tsconfig.app.json` (confirmando `0` erros em TODO o projeto) e `npm --prefix flexi-train-reports run build` conforme `specs/009-parser-modern-card-and-ux/quickstart.md`
- [X] T014 Validar ponta a ponta todos os cenários do roteiro em `specs/009-parser-modern-card-and-ux/quickstart.md` (`C1`–`C4`, `F1`–`F5`)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Sem dependências (`T001`)
- **Foundational (Phase 2)**: Depende de `T001`; `T002`, `T003` `[P]` e `T004` `[P]` atuam em arquivos distintos
- **User Story 1 (Phase 3 - P1 🎯 MVP)**: Depende de Phase 2 (`T002`, `T003`)
- **User Story 2 (Phase 4 - P2)**: Depende de `T002`, `T003` e `T005`; `T008` `[P]` pode ser criado junto com `T007`
- **User Story 3 (Phase 5 - P3)**: Depende de `T006` e `T009` para evitar conflitos em `WorkoutParser.tsx`, `WorkoutInputPanel.tsx` e `WorkoutResultPanel.tsx`
- **User Story 4 (Phase 6 - P4)**: `T012` `[P]` é totalmente independente e pode rodar em paralelo
- **Polish (Phase 7)**: Depende de `T001`–`T012`

### Parallel Opportunities

- `T003` `[P]` e `T004` `[P]` na Fase 2
- `T008` `[P]` (`WorkoutCardPreviewModal.tsx`) em paralelo com `T007` (`WorkoutCardPreview.tsx`) na Fase 4
- `T012` `[P]` (remoção de `WorkoutParserModel.tsx`) em paralelo com as fases anteriores
- `T013` `[P]` (testes, lint, tsc, build) junto à conferência de `T014`

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Concluir Phase 1 (`T001`) e Phase 2 (`T002`–`T004`)
2. Concluir Phase 3 (`T005`–`T006` — User Story 1)
3. **STOP and VALIDATE**: Confirmar sincronização automática em tempo real e alerta de linhas não reconhecidas

### Incremental Delivery

1. Setup + Foundational (`T001`–`T004`) → temas, preferências, share text e exportação segura testados
2. US1 (`T005`–`T006`) → integridade total do parser (MVP)
3. US2 (`T007`–`T009`) → cartão moderno personalizável + modal de preview
4. US3 (`T010`–`T011`) → edição cancelável, último treino, copiar texto e confirmação WhatsApp
5. US4 (`T012`) → limpeza de código morto e zero erros globais de TypeScript
6. Polish (`T013`–`T014`) → testes, lint, tsc, build e validação ponta a ponta

---

## Notes

- Zero novas dependências npm e zero migrações SQL
- Preferências do cartão permanecem isoladas por conta (`userId`)
- Para iniciar a implementação ordenada, execute `/speckit-implement`
