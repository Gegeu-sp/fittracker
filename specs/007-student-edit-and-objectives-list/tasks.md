---

description: "Lista de tarefas ordenada e acionável para a feature 007-student-edit-and-objectives-list"
---

# Tasks: Edição Confiável de Alunos e Objetivos em Listagem

**Input**: Documentos de design em `/specs/007-student-edit-and-objectives-list/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/student-objectives-contracts.md`, `quickstart.md`

**Tests**: Inclui suíte unitária em Vitest para o módulo puro de parsing/serialização/busca de objetivos (`studentObjectives.ts`), além de build, typecheck e validação manual guiada pelo `quickstart.md`.

**Organization**: As tarefas estão organizadas por história de usuário para permitir implementação e validação independentes de cada incremento.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode rodar em paralelo (arquivos distintos, sem dependência bloqueante)
- **[Story]**: História de usuário correspondente (`US1`, `US2`, `US3`) — aplicada exclusivamente às fases das histórias de usuário
- Todas as tarefas incluem caminhos exatos de arquivos a partir da raiz do repositório

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Validar a baseline de testes e configuração do projeto antes das alterações

- [X] T001 Confirmar a baseline de testes unitários e scripts de build em `flexi-train-reports/package.json` executando `npm --prefix flexi-train-reports test` antes de iniciar edições

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Utilitário puro e contrato de parsing/serialização de objetivos que fundamentam todas as histórias seguintes

**⚠️ CRITICAL**: As histórias de usuário de seleção e exibição de objetivos dependem desta base

- [X] T002 Criar módulo puro `flexi-train-reports/src/lib/studentObjectives.ts` exportando `STUDENT_OBJECTIVE_OPTIONS` (9 opções padrão: `"Hipertrofia"`, `"Emagrecimento"`, `"Força"`, `"Condicionamento Físico"`, `"Definição Muscular"`, `"Saúde e Bem-Estar"`, `"Reabilitação / Prevenção de Lesões"`, `"Mobilidade e Flexibilidade"`, `"Performance Esportiva"`), `parseStudentObjectives`, `serializeStudentObjectives` (separador `" • "` e retorno `null` quando vazio) e `matchesObjectiveSearch`
- [X] T003 [P] Criar suíte de testes unitários em `flexi-train-reports/src/lib/__tests__/studentObjectives.test.ts` cobrindo `parseStudentObjectives` (nulos/vazios, separador `" • "` e formatos legados com vírgula/ponto-e-vírgula, deduplicação e textos livres customizados), `serializeStudentObjectives` e `matchesObjectiveSearch`

**Checkpoint**: Base pura de objetivos implementada e coberta por testes unitários

---

## Phase 3: User Story 1 - Edição confiável dos dados do aluno (Priority: P1) 🎯 MVP

**Goal**: Garantir que abrir a edição de qualquer aluno em `/students` ou `/students/:id` pré-carregue imediatamente todos os campos cadastrados, sincronize troca entre alunos sem estado obsoleto e salve sem apagar dados existentes

**Independent Test**: Abrir edição para dois alunos diferentes em sequência em `/students` e também no perfil `/students/:id`; verificar que nome, e-mail, telefone, idade, peso, altura, status, observações e objetivos aparecem preenchidos desde o primeiro quadro e persistem corretamente após salvar

### Implementation for User Story 1

- [X] T004 [US1] Garantir sincronização confiável de estado e ciclo de vida controlado do modal em `flexi-train-reports/src/components/StudentForm.tsx` (`form.reset` reativo à troca de `student` e `open`, `<Select value={field.value}>`, repasse de `<Dialog onOpenChange>` e container com `max-h-[90vh] overflow-y-auto`, preservando campos existentes ao editar)
- [X] T005 [P] [US1] Adicionar chaves explícitas de remontagem (`key={selectedStudent?.id ?? "new-student"}` em `flexi-train-reports/src/components/StudentList.tsx` e `key={student.id}` em `flexi-train-reports/src/components/StudentDetails.tsx`) e garantir invalidação de cache via `invalidateTrainingQueries` após mutações de aluno

**Checkpoint**: User Story 1 funcional e testável de forma independente como MVP

---

## Phase 4: User Story 2 - Seleção e visualização de objetivos em listagem (Priority: P2)

**Goal**: Substituir o campo aberto de objetivo por listagem estruturada de seleção múltipla com preservação de objetivos legados/personalizados e exibição em chips/badges na lista e no perfil do aluno

**Independent Test**: Criar e editar alunos selecionando múltiplos objetivos da listagem de 9 opções, incluir ou preservar um objetivo personalizado legado, salvar e confirmar exibição estruturada em badges e correspondência pela busca em `/students` e `/students/:id`

### Implementation for User Story 2

- [X] T006 [US2] Substituir o `<Textarea>` livre de objetivo em `flexi-train-reports/src/components/StudentForm.tsx` por seletor em listagem/checklist multi-seleção com as 9 opções de `STUDENT_OBJECTIVE_OPTIONS`, suporte a adição/remoção de objetivos personalizados, preservação de valores legados via `parseStudentObjectives` e serialização via `serializeStudentObjectives` (`" • "` / `null`)
- [X] T007 [P] [US2] Atualizar a renderização de objetivos em `flexi-train-reports/src/components/StudentList.tsx` e `flexi-train-reports/src/components/StudentDetails.tsx` usando `parseStudentObjectives` para exibir badges/chips legíveis e usar `matchesObjectiveSearch` no filtro de busca da listagem

**Checkpoint**: User Stories 1 e 2 funcionais de forma independente

---

## Phase 5: User Story 3 - Ações de gerenciamento acessíveis em mobile e desktop (Priority: P3)

**Goal**: Tornar o menu de ações (`⋮`) visível e clicável em dispositivos touch/mobile sem depender de hover, mantendo filtros por status, contagem de treinos e cache TanStack Query sincronizados

**Independent Test**: Em viewport mobile (ex.: 375px), acessar `/students`, visualizar e acionar o menu `⋮` diretamente no card para editar/excluir, além de alternar filtros rápidos (`Todos`, `Ativo`, `Pausado`, `Inativo`) e conferir contagem de treinos por aluno

### Implementation for User Story 3

- [X] T008 [US3] Tornar o botão de menu `⋮` sempre visível em telas touch/mobile (`opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100`) e assegurar responsividade dos filtros rápidos por status (`Todos` / `Ativo` / `Pausado` / `Inativo`) e contagem de treinos por aluno sincronizados via TanStack Query em `flexi-train-reports/src/components/StudentList.tsx`

**Checkpoint**: Todas as histórias de usuário (US1, US2, US3) funcionais e verificáveis

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Verificação automatizada completa, typecheck/build e checklist de validação final

- [X] T009 [P] Executar suíte completa de testes (`npm --prefix flexi-train-reports test`), typecheck (`npx --prefix flexi-train-reports tsc --noEmit`) e build de produção (`npm --prefix flexi-train-reports run build`) conforme roteiro em `specs/007-student-edit-and-objectives-list/quickstart.md`
- [X] T010 Executar o checklist de validação funcional em `specs/007-student-edit-and-objectives-list/quickstart.md` cobrindo `/students` e `/students/:id` (pré-preenchimento na edição, listagem multi-seleção de objetivos, preservação de legados, menu `⋮` em mobile e zero regressão em treinos existentes)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Sem dependências — inicia imediatamente (`T001`)
- **Foundational (Phase 2)**: Depende de `T001` — `T002` cria os contratos/helpers de `studentObjectives.ts` e bloqueia `T006` e `T007`; `T003` `[P]` valida `T002` em arquivo separado
- **User Story 1 (Phase 3 - P1 🎯 MVP)**: Pode iniciar após Phase 1/2 — `T004` e `T005` `[P]` atuam em arquivos distintos (`StudentForm.tsx` vs `StudentList.tsx`/`StudentDetails.tsx`)
- **User Story 2 (Phase 4 - P2)**: Depende de `T002` (helper puro) e de `T004` (estado sincronizado em `StudentForm.tsx`) para `T006`; `T007` `[P]` atualiza `StudentList.tsx` e `StudentDetails.tsx`
- **User Story 3 (Phase 5 - P3)**: Atua em `StudentList.tsx` após `T005` e `T007` para evitar conflitos no mesmo arquivo
- **Polish (Phase 6)**: Depende da conclusão de `T001`–`T008`

### User Story Dependencies

- **US1 (P1)**: Independente das histórias US2 e US3; entrega sozinha a correção principal de edição confiável (MVP)
- **US2 (P2)**: Integra o helper `studentObjectives.ts` ao formulário corrigido em US1 e à listagem/detalhes sem quebrar US1
- **US3 (P3)**: Melhora acessibilidade touch e consistência visual/cache na listagem de `/students` sem alterar regras de negócio de US1/US2

### Parallel Opportunities

- `T003` `[P]` pode ser preparada junto à definição da interface de `T002`
- `T005` `[P]` (`StudentList.tsx` e `StudentDetails.tsx`) pode rodar em paralelo com `T004` (`StudentForm.tsx`)
- `T007` `[P]` (`StudentList.tsx` e `StudentDetails.tsx`) pode rodar em paralelo após estabilizar os helpers de `T002` enquanto `T006` atualiza `StudentForm.tsx`
- `T009` `[P]` (testes, tsc e build) pode rodar enquanto se prepara o checklist manual de `T010`

---

## Parallel Example: User Story 1 & User Story 2

```bash
# US1 - Arquivos distintos em paralelo:
Task: "T004 [US1] Sincronização de estado e Dialog em flexi-train-reports/src/components/StudentForm.tsx"
Task: "T005 [P] [US1] Chaves de remontagem e invalidação em flexi-train-reports/src/components/StudentList.tsx e StudentDetails.tsx"

# US2 - Formulário vs Exibição/Busca em paralelo (após T002):
Task: "T006 [US2] Listagem multi-seleção de objetivos em flexi-train-reports/src/components/StudentForm.tsx"
Task: "T007 [P] [US2] Badges parseados e busca por objetivo em flexi-train-reports/src/components/StudentList.tsx e StudentDetails.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Concluir Phase 1 (`T001`) e Phase 2 (`T002`–`T003`)
2. Concluir Phase 3 (`T004`–`T005` — User Story 1)
3. **STOP and VALIDATE**: Testar edição de múltiplos alunos consecutivos em `/students` e `/students/:id`
4. Seguir para US2 e US3 apenas após validar que a edição não perde dados nem abre vazia

### Incremental Delivery

1. Setup + Foundational (`T001`–`T003`) → base pura testada
2. US1 (`T004`–`T005`) → edição 100% preenchida e sincronizada (MVP)
3. US2 (`T006`–`T007`) → objetivos em listagem multi-seleção + badges + preservação de legados
4. US3 (`T008`) → menu `⋮` acessível no mobile + filtros e contadores reativos
5. Polish (`T009`–`T010`) → suíte Vitest, typecheck, build de produção e roteiro final

---

## Notes

- Tarefas marcadas com `[P]` atuam em arquivos diferentes ou etapas sem conflito direto
- Tags `[US1]`, `[US2]`, `[US3]` são usadas apenas nas fases das histórias de usuário para rastreabilidade direta com `spec.md`
- Não executar alterações destrutivas no banco nem apagar registros de alunos/treinos existentes
- Para executar as tarefas na próxima etapa, use `/speckit-implement`
