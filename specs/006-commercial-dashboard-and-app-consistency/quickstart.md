# Quickstart & Guia de Validação: Dashboard Comercial e Consistência

**Feature**: `006-commercial-dashboard-and-app-consistency`  
**Date**: 2026-12-16

---

## 1. Portões Automatizados (CLI)

1. `npm --prefix flexi-train-reports test` -> todas as suítes (incluindo `dashboardMetrics.test.ts`) aprovadas sem falhas.
2. `npm --prefix flexi-train-reports run lint` -> `0` erros.
3. `npx --prefix flexi-train-reports tsc --noEmit -p flexi-train-reports/tsconfig.app.json` -> `0` erros nos arquivos novos/modificados desta entrega.
4. `npm --prefix flexi-train-reports run build` -> bundle de produção gerado sem falhas.

---

## 2. Roteiros de Validação Ponta a Ponta

1. **Dashboard Comercial & Sidebar (`US1`)**:
   - Verificar separação real de `Ativos`, `Pausados` e `Inativos` no card de carteira e na Sidebar.
   - Somar as 7 barras mais recentes de **Ritmo de Aulas (14 dias)** e confirmar igualdade exata com o KPI **Aulas (Últimos 7 dias)**.
   - Confirmar presença de alunos ativos sem treino há 7+ dias (ou ACWR em risco/baixo) no **Radar de Atenção** e testar clique na linha de **Últimas Sessões** / **Acompanhamento Individual** abrindo `/students/:id` e `/session`.
2. **Edição & Mobile em Alunos (`US2`)**:
   - Editar dois alunos distintos em sequência sem fechar/recarregar e verificar preenchimento exato (inclusive `status`).
   - Em largura `360px`, confirmar menu `⋮` visível nos cards e filtro funcional por status (`Todos`, `Ativo`, `Pausado`, `Inativo`).
   - Clicar em `"Novo Aluno"` no Dashboard e confirmar abertura automática do modal de cadastro em `/students`.
3. **Histórico, Relatórios, Sessão & Parser (`US3`)**:
   - Filtrar um aluno em `/workouts` e confirmar atualização dos 3 KPIs + contagem real de exercícios distintos.
   - Abrir `/reports`, confirmar ausência de aviso *"em desenvolvimento"*, presença do gráfico semanal real, rótulo `"Alunos que Treinaram"` e exclusão de alunos com 0 treinos no ranking.
   - Salvar treino em `/session` e confirmar zeramento imediato de cronômetro e BPM; testar `"Repetir"` após 21h confirmando data local de hoje e edição preservando `observacoes` no Parser.
4. **Cache & Blindagem (`US4`)**:
   - Criar/editar/excluir aluno ou treino e navegar imediatamente para Dashboard / Ficha do Aluno confirmando atualização imediata.
   - Confirmar em build de produção que `/dev/parser-tester` cai em `NotFound` e `/settings` informa claramente o estado da integração WhatsApp sem erro de `localhost`.
