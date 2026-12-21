# Quickstart & Guia de Validação: Cartão Moderno e Integridade do Parser

**Feature**: `009-parser-modern-card-and-ux`  
**Date**: 2026-12-21

---

## 1. Portões Automatizados (CLI)

1. `npm --prefix flexi-train-reports test` — todos os testes aprovados (incluindo `workoutCardTheme.test.ts`, novos testes de `computeSafeExportScale` e `workoutCardLayout.test.ts`).
2. `npm --prefix flexi-train-reports run lint` — `0` erros.
3. `npx --prefix flexi-train-reports tsc --noEmit -p flexi-train-reports/tsconfig.app.json` — **`0` erros em TODO o projeto** após remoção do arquivo legado `WorkoutParserModel.tsx`.
4. `npm --prefix flexi-train-reports run build` — build de produção concluído com sucesso.

---

## 2. Roteiros de Validação Ponta a Ponta (`/parser`)

1. **Sincronização em Tempo Real & Linhas Inválidas (`US1`)**:
   - Digitar ou colar um treino e editar a carga de uma série: confirmar que os totais no painel direito atualizam imediatamente sem permitir divergência.
   - Inserir uma linha inválida (ex.: `"linha @ invalida"` ou exercício sem séries): confirmar alerta visual listando número, texto e motivo.
2. **Cartão Moderno, Temas, Assinatura & Preview (`US2`)**:
   - Abrir **Pré-visualizar** no painel direito.
   - Confirmar ausência de `@argeurodrigueslpo` fixo; definir assinatura própria e frase motivacional, recarregar a página e confirmar persistência isolada por conta.
   - Alternar entre os 4 temas (*Dark Emerald Pro*, *Midnight Slate & Gold*, *Clean Light Editorial*, *Ocean Blue Refined*) e entre **Compacto** e **Detalhado**.
   - Testar exportação com 4 exercícios e com 20 exercícios verificando cabeçalhos de coluna, `tipoTreino`, margens seguras e zero corte.
3. **Edição, Último Treino & Compartilhamento (`US3`)**:
   - Abrir um treino do histórico para edição, validar banner de modo edição e acionar **Cancelar edição**.
   - Conferir ordenação de alunos (`ativo` primeiro), resumo de status/objetivos e ação **Copiar último treino**.
   - Testar **Copiar texto** e confirmação antes do envio via WhatsApp.
4. **Remoção do Legado (`US4`)**:
   - Confirmar que `WorkoutParserModel.tsx` foi removido sem referências quebradas e que `tsc --noEmit` termina com código `0`.
