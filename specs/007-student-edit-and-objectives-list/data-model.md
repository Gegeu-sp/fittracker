# Data Model: Edição Confiável de Alunos e Objetivos em Listagem Estruturada

**Feature**: `007-student-edit-and-objectives-list`  
**Date**: 2026-12-16  
**Scope**: Catálogo puro de objetivos e modelo de parsing/serialização compatível com `alunos.objetivo` (zero migrações SQL).

---

## 1. Catálogo Padrão (`STUDENT_OBJECTIVE_OPTIONS`)

Lista ordenada e padronizada em Português (`pt-BR`):

1. `"Hipertrofia"`
2. `"Emagrecimento"`
3. `"Força"`
4. `"Condicionamento Físico"`
5. `"Definição Muscular"`
6. `"Saúde e Bem-Estar"`
7. `"Reabilitação / Prevenção de Lesões"`
8. `"Mobilidade e Flexibilidade"`
9. `"Performance Esportiva"`

---

## 2. Entidade `ParsedObjectives`

Resultado do parsing determinístico sobre `alunos.objetivo` (`string | null | undefined`):

| Campo | Tipo | Descrição |
|---|---|---|
| `selected` | `string[]` | Itens canônicos do catálogo reconhecidos no texto salvo (na ordem do catálogo, sem duplicatas) |
| `customText` | `string` | Texto personalizado não pertencente ao catálogo (preservado integralmente em edições) |
| `allItems` | `string[]` | Lista completa de exibição (`[...selected, ...(customTokens)]`) para renderização em etiquetas |

### Regras de Compatibilidade e Validação
1. `alunos.objetivo` vazio, `null` ou só espaços -> `{ selected: [], customText: "", allItems: [] }`.
2. Tokens separados por `" • "`, `","`, `";"` ou quebra de linha são comparados ignorando acentuação e caixa contra `STUDENT_OBJECTIVE_OPTIONS`.
3. Tokens reconhecidos entram em `selected`; trechos fora do catálogo são preservados em `customText` (unidos com `", "` quando múltiplos fragmentos customizados).
4. Serialização `serializeStudentObjectives(selected, customText)` retorna `null` se nenhum item estiver preenchido; caso contrário une itens únicos com `" • "`.
