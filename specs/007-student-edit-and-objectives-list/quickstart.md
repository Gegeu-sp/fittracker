# Quickstart & Guia de Validação: Edição Confiável de Alunos e Objetivos

**Feature**: `007-student-edit-and-objectives-list`  
**Date**: 2026-12-16

---

## 1. Portões Automatizados (CLI)

1. `npm --prefix flexi-train-reports test` — todos os testes (incluindo `studentObjectives.test.ts`) aprovados.
2. `npm --prefix flexi-train-reports run lint` — `0` erros.
3. `npx --prefix flexi-train-reports tsc --noEmit -p flexi-train-reports/tsconfig.app.json` — `0` erros nos arquivos da feature.
4. `npm --prefix flexi-train-reports run build` — build de produção limpo.

---

## 2. Roteiros de Validação Ponta a Ponta

1. **Edição Consecutiva e Cancelamento (`US1`)**:
   - Em `/students`, clicar em `⋮ -> Editar` no Aluno A (`pausado`, com objetivos); conferir todos os campos preenchidos, cancelar e abrir `Editar` no Aluno B (`ativo`): todos os campos devem corresponder exatamente ao Aluno B.
   - Abrir `/students/:id` do Aluno B e clicar no botão `Editar` do cabeçalho: conferir formulário preenchido, alterar telefone/objetivo, salvar e confirmar atualização instantânea na ficha, lista e Dashboard.
2. **Objetivos em Listagem Estruturada & Preservação Legada (`US2`)**:
   - Criar novo aluno selecionando `Hipertrofia` + `Condicionamento Físico` + objetivo personalizado `"Preparação corrida 10km"`.
   - Conferir etiquetas estruturadas no cartão de `/students` e no cabeçalho de `/students/:id`.
   - Abrir edição de aluno legado com texto livre e confirmar preservação integral em `customObjective` / etiquetas.
3. **Busca por Objetivo, Filtros, Contagem e Mobile 360px (`US3`)**:
   - Em largura `360px`, filtrar por status (`Ativos` / `Pausados` / `Inativos`), digitar `"hipertrofia"` na busca, conferir visibilidade do botão `⋮` no cartão e rolagem confortável do modal até os botões `Cancelar` / `Atualizar`.
