# Research & Technical Decisions: Edição Confiável de Alunos e Objetivos em Listagem Estruturada

**Feature**: `007-student-edit-and-objectives-list`  
**Date**: 2026-12-16  
**Status**: Concluído

---

## 1. Persistência Compatível de Objetivos sem Migração de Banco

- **Decision**: Criar módulo puro em `flexi-train-reports/src/lib/studentObjectives.ts` que define o catálogo `STUDENT_OBJECTIVE_OPTIONS` e realiza parse/serialização reversível sobre a coluna existente `alunos.objetivo` (`TEXT NULL`), utilizando o separador canônico `" • "`.
- **Rationale**:
  - Permite selecionar múltiplos objetivos da listagem estruturada e ainda acrescentar um objetivo personalizado sem alterar o schema Supabase nem criar migrações SQL arriscadas.
  - Alunos antigos que possuem texto livre (inclusive separados por vírgula, ponto e vírgula ou quebra de linha) têm seus tokens correspondentes mapeados (ignorando acentos e maiúsculas/minúsculas) para os itens do catálogo, enquanto qualquer texto fora do catálogo permanece preservado intacto em `customText`.
- **Alternatives considered**:
  - *Criar coluna `objetivos text[]` ou tabela pivô no Supabase*: rejeitado por exigir migração de banco, backfills e risco de quebrar leituras/tipos já em produção quando `alunos.objetivo` já suporta serialização estruturada de forma totalmente retrocompatível.

## 2. Hidratação Infalível do Formulário de Edição (`StudentForm.tsx`)

- **Decision**:
  1. Garantir `key={student?.id ?? "new-student"}` nos locais que montam `<StudentForm>` (`StudentList.tsx` e `StudentDetails.tsx`).
  2. Em `StudentForm.tsx`, corrigir `<Dialog open={open} onOpenChange={(nextOpen) => { if (!nextOpen) handleClose(); }}>` (evitando disparar `handleClose` indevidamente se o evento de abertura transicionar), manter `useEffect` chamando `form.reset(...)` completo quando `[open, student]` mudarem (hidratando inclusive `selectedObjectives` e `customObjective`), manter `<Select value={field.value}>`, e aplicar `<DialogContent className="sm:max-w-[540px] max-h-[90vh] overflow-y-auto">` para rolagem confortável no celular.
- **Rationale**:
  - Mesmo com um `useEffect` recém-adicionado, combinar `key` por `student.id` + `onOpenChange` filtrado + `useEffect` completo elimina qualquer possibilidade de estado residual entre alunos ou ao cancelar e reabrir.
- **Alternatives considered**:
  - *Desmontar condicionalmente `{formOpen && <StudentForm ... />}` apenas na lista*: funciona junto com `key`, mas manter `StudentForm` resiliente internamente protege qualquer outro consumidor futuro.

## 3. Edição Direta na Ficha do Aluno (`StudentDetails.tsx`) & Sincronização de Cache

- **Decision**: Adicionar botão **"Editar"** no cabeçalho de `StudentDetails.tsx` abrindo `<StudentForm>` diretamente sobre os dados carregados da query `["student", id]`, acionando `invalidateTrainingQueries(queryClient, student.id)` após salvar.
- **Rationale**:
  - O professor frequentemente abre a ficha do aluno (`/students/:id`) e percebe um telefone, status ou objetivo faltante; editar direto dali sem voltar à lista melhora muito a fluidez comercial e mantém `["students"]`, `["student", id]`, `["workouts"]` e `["student-workouts", id]` 100% sincronizados.
- **Alternatives considered**:
  - *Navegar de volta para `/students` para editar*: rejeitado por adicionar cliques extras desnecessários.

## 4. Busca, Exibição em Etiquetas e Usabilidade Mobile

- **Decision**: Exibir objetivos como chips/etiquetas organizadas (`Badge`) nos cartões de `StudentList.tsx` e no cabeçalho de `StudentDetails.tsx`, estender o filtro de busca de `StudentList.tsx` para considerar `nome`, `email` e `objetivo` (`matchesObjectiveSearch`), mantendo filtros por status, contagem de treinos por aluno no cartão e botão de ações `⋮` sempre visível em touch/mobile (`opacity-100 md:opacity-0 md:group-hover:opacity-100`).
- **Rationale**: Atende integralmente às necessidades reais da rotina presencial do personal trainer em telas a partir de 360 px.
