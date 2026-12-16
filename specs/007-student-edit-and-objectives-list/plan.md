# Implementation Plan: Edição Confiável de Alunos e Objetivos em Listagem Estruturada

**Branch**: `007-student-edit-and-objectives-list` | **Date**: 2026-12-16 | **Spec**: [spec.md](file:///c:/Users/MUSCULA%C3%87%C3%83O/Documents/Artigos/fittracker/specs/007-student-edit-and-objectives-list/spec.md)

**Input**: Feature specification from `/specs/007-student-edit-and-objectives-list/spec.md`

## Summary

Corrigir definitivamente qualquer caso em que a edição de aluno abra vazia ou com dados incorretos (`StudentForm.tsx` com hidratação explícita, `Dialog` controlado e `key` por `student.id`), adicionar o botão **Editar** diretamente na ficha individual (`StudentDetails.tsx`), transformar o campo **Objetivos** em uma listagem estruturada multi-selecionável + objetivo personalizado opcional com parsing/serialização retrocompatível sobre `alunos.objetivo` (`src/lib/studentObjectives.ts` + suíte Vitest), exibir objetivos em etiquetas nos cartões/ficha e estender a busca em `StudentList.tsx` para nome, e-mail e objetivo mantendo total usabilidade mobile e sincronização imediata de cache via `invalidateTrainingQueries`.

## Technical Context

**Language/Version**: TypeScript 5.8 + React 18.3  
**Primary Dependencies**: Vite 5.4, Tailwind CSS 3.4, shadcn/ui + Radix Dialog, React Hook Form + Zod, TanStack Query 5.83, Lucide React  
**Storage**: Coluna existente `alunos.objetivo` no Supabase (zero migrações SQL)  
**Testing**: Vitest 2.1 (`studentObjectives.test.ts` + suíte existente) + ESLint + `tsc --noEmit` + `vite build`  
**Target Platform**: Web responsivo (360px mobile até 1440px+ desktop)  
**Project Type**: SPA frontend em `flexi-train-reports/`  
**Constraints**: Zero novas dependências npm; 100% compatível com objetivos legados em texto livre; zero regressões nas demais abas

## Constitution Check

| Princípio / Restrição | Conformidade | Evidência / Decisão |
|---|---|---|
| **I. Integridade do Domínio** | PASS | Lógica pura e determinística de parse/serialização de objetivos em `src/lib/studentObjectives.ts` sem apagar registros antigos. |
| **II. Segurança e Autenticação** | PASS | Utiliza `createAluno` / `updateAluno` já protegidos por RLS autenticado. |
| **III. Arquitetura em Camadas** | PASS | Lógica pura em `src/lib/`, formulário com React Hook Form + Zod, cache unificado via TanStack Query (`invalidateTrainingQueries`), zero `any`. |
| **IV. Confiabilidade e Resiliência** | PASS | Tratamento explícito de erro em `toast`, formulário preservando estado em falha de rede. |
| **V. Qualidade Verificável** | PASS | Nova suíte Vitest `studentObjectives.test.ts` + portões `lint`, `tsc` e `build`. |
| **VI. Foco no Escopo e UX** | PASS | Sem novas dependências, rolagem responsiva para mobile (`max-h-[90vh]`), etiquetas legíveis nos dois temas (Claro e Escuro). |

## Project Structure

```text
specs/007-student-edit-and-objectives-list/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── student-objectives-contracts.md
└── checklists/
    └── requirements.md

flexi-train-reports/src/
├── lib/
│   ├── studentObjectives.ts
│   └── __tests__/
│       └── studentObjectives.test.ts
└── components/
    ├── StudentForm.tsx
    ├── StudentList.tsx
    └── StudentDetails.tsx
```

## Complexity Tracking

Nenhuma violação à Constituição — tabela não aplicável.
