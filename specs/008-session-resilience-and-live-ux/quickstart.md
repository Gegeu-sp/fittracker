# Quickstart & Guia de Validação: Resiliência da Sessão ao Vivo

**Feature**: `008-session-resilience-and-live-ux`  
**Date**: 2026-12-21

---

## 1. Portões Automatizados (CLI)

1. `npm --prefix flexi-train-reports test` — todos os testes unitários aprovados (incluindo `sessionDraft.test.ts`, novos testes de `findUnrecognizedWorkoutLines`, `adjustRestDuration`, `buildSessionNotes` com `minBpm` e `recentSamples`).
2. `npm --prefix flexi-train-reports run lint` — `0` erros.
3. `npx --prefix flexi-train-reports tsc --noEmit -p flexi-train-reports/tsconfig.app.json` — `0` erros nos arquivos da feature.
4. `npm --prefix flexi-train-reports run build` — build de produção concluído com sucesso.

---

## 2. Roteiros de Validação Ponta a Ponta (`/session`)

1. **Rascunho Persistido & Proteção (`US1`)**:
   - Iniciar cronômetro, selecionar aluno, digitar 2 exercícios + 1 linha inválida (`"3x10 40"` ou `"Leg press"` sem séries).
   - Confirmar alerta visual de linhas não reconhecidas.
   - Recarregar `/session`: confirmar restauração de cronômetro, texto, checklist e aluno.
   - Testar botão **Descartar Rascunho**.
   - Salvar um treino válido e confirmar que cronômetro, BPM, texto, rascunho e seleção do aluno são limpos.
2. **Copiar Último Treino & Checklist (`US2`)**:
   - Selecionar aluno com histórico, clicar **Copiar último treino** e verificar preenchimento com séries/cargas.
   - Ativar **Descanso automático ao concluir série**, marcar uma série no checklist e confirmar contagem regressiva iniciando automaticamente.
3. **Mobile, Descanso `-15s`/`+15s` & BPM (`US3`)**:
   - Clicar `-15s` e `+15s` durante o descanso e confirmar ajuste imediato sem números negativos.
   - Verificar toggle **Manter tela acesa** (degradação limpa se não suportado).
   - Verificar exibição de `Mínima`, `Média`, `Máxima`, `Leituras`, sparkline SVG e botão **Reconectar** após desconexão BLE.
4. **Seleção Qualificada & Acessibilidade (`US4`)**:
   - Conferir alunos `Ativo` listados antes de `Pausado`/`Inativo`, resumo de objetivo exibido abaixo do seletor, aplicação automática do descanso no `onBlur` e `htmlFor`/`id` no seletor de aluno.
