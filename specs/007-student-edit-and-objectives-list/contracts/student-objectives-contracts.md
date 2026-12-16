# Contracts: Objetivos Estruturados e Formulário de Edição de Alunos

**Feature**: `007-student-edit-and-objectives-list`  
**Date**: 2026-12-16

---

## 1. Contrato do Módulo Puro (`src/lib/studentObjectives.ts`)

```ts
export const STUDENT_OBJECTIVE_OPTIONS: readonly string[];

export interface ParsedObjectives {
  selected: string[];
  customText: string;
  allItems: string[];
}

export function parseStudentObjectives(
  raw: string | null | undefined,
): ParsedObjectives;

export function serializeStudentObjectives(
  selected: readonly string[],
  customText?: string,
): string | null;

export function matchesObjectiveSearch(
  rawObjective: string | null | undefined,
  query: string,
): boolean;
```

### Garantias de Contrato
- Round-trip fiel: `parseStudentObjectives(serializeStudentObjectives(["Hipertrofia", "Força"], "Pós-operatório joelho"))` preserva ambos os itens do catálogo e o texto customizado.
- Preservação legada: `parseStudentObjectives("Ganhar massa e melhorar postura")` mantém `"Ganhar massa e melhorar postura"` em `customText` e `allItems` sem descartar texto.
- Busca insensível a acentos e caixa: `matchesObjectiveSearch("Definição Muscular", "definicao")` retorna `true`.

---

## 2. Contrato do Componente `StudentForm` (`src/components/StudentForm.tsx`)

```ts
interface StudentFormProps {
  open: boolean;
  onClose: () => void;
  student?: AlunoRow;
  onSuccess?: () => void;
}
```

- Ao abrir para edição (`student` definido), preenche obrigatoriamente `nome`, `email`, `telefone`, `whatsapp`, `status`, `foto_url`, `selectedObjectives` e `customObjective`.
- Ao fechar/cancelar ou trocar `student`, nunca mantém estado sujo de edição anterior.
- Renderiza checklist/botões interativos da listagem `STUDENT_OBJECTIVE_OPTIONS` + `<Input>` opcional para objetivo personalizado, dentro de `DialogContent` com `max-h-[90vh] overflow-y-auto`.
- Ao salvar, persiste via `createAluno` / `updateAluno` (enviando `objetivo: serializeStudentObjectives(...)`) e dispara `invalidateTrainingQueries(queryClient, targetId)`.
