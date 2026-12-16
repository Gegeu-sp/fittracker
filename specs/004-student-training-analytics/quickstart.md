# Guia de Validação Rápida: Painel Avançado do Aluno e Extração/Parser por Período

**Feature**: `004-student-training-analytics` | **Data**: 2026-12-16 | **Plano**: [plan.md](./plan.md)

## Pré-requisitos

1. Dependências instaladas em `flexi-train-reports/` (`npm install`), sem necessidade de novas bibliotecas nem migrações no Supabase.
2. Contratos e modelo de domínio descritos em [data-model.md](./data-model.md) e [contracts/student-analytics-contracts.md](./contracts/student-analytics-contracts.md).

---

## 1. Portões Automatizados (Vitest, Lint, TypeCheck e Build)

Executar a partir da raiz do repositório:

```powershell
npm --prefix flexi-train-reports test
npm --prefix flexi-train-reports run lint
npm --prefix flexi-train-reports run build
```

**Resultados esperados**:
- `vitest run`: todos os testes anteriores somados às novas suítes `studentAnalytics.test.ts` (calendário contínuo com zeros em dias de descanso, ACWR acoplado/desacoplado e proteção contra divisão por zero, fórmulas de 1RM em séries normais e unilaterais `10/10`, alerta `> 12` reps, classificação muscular + fallback `"Outros / Geral"`, Pareto 80%, Prilepin normal/`×2`, parser de telemetria real sem valores simulados, reconciliação `< 0,01` em 3 caminhos) e `studentPeriodExport.test.ts` (round-trip no `parseWorkoutTextModel`, filtro rigoroso de datas no CSV e resumo analítico) passando sem falhas.
- `eslint .`: 0 erros.
- `vite build`: bundle de produção compilado sem erros.

---

## 2. Validação Manual na Interface (Checklist US1–US4 / SC-001–SC-006)

1. **Preservação e Visão Geral (`US1` / `SC-001`, `SC-002`, `SC-005`)**:
   - Abrir `/students`, clicar em um aluno com histórico registrado e confirmar que cabeçalho, `Voltar para Lista`, `Relatório Mensal`, `Novo Treino` e todos os treinos salvos estão intactos.
   - Alternar período (`28d`, `56d`, `84d`, `Todo o histórico`, `Personalizado`) e controles ao vivo (`Tonelagem`, `Séries`, `Repetições`, janela aguda/crônica, `SMA`/`EWMA`, crônica desacoplada, fórmula `1RM`): confirmar recálculo imediato e ausência de `NaN` / `Infinity`.
   - Testar intervalo personalizado com data inicial posterior à final: confirmar bloqueio e aviso claro em `pt-BR`.
   - Confirmar exibição do aviso descritivo de que o ACWR é um indicador de variação de carga, e nunca previsão de lesão.
2. **Parser e Extração do Período (`US2` / `SC-003`, `SC-004`)**:
   - Definir um período específico na ficha do aluno e acessar a aba **Parser & Extração**.
   - Alternar entre formato **Consolidado** e **Cronológico**, clicar em **Copiar Parser** e em **Abrir no Parser de Treinos**: confirmar que `/parser` abre com o aluno selecionado, texto preenchido e exercícios/séries reconhecidos corretamente, criando novo treino somente se o professor clicar em salvar (sem tocar no histórico).
   - Baixar a planilha CSV do período e conferir que contém apenas séries pertencentes às datas do intervalo filtrado.
3. **Força, Pareto e Prilepin (`US3`)**:
   - Na aba **Força & Prilepin**, alternar fórmulas `Epley`, `Brzycki`, `Lombardi`, conferir tabela `1RM inicial → atual (Δ%)`, aviso em séries `> 12` reps, gráfico de Pareto 80% e analisador de Prilepin (normal e adaptado `×2`, além de `< 55%`).
4. **Pulso Real, Detalhes da Sessão e Auditoria (`US4` / `SC-001`, `SC-006`)**:
   - Em aluno com sessões gravadas na aba `/session`, verificar que duração e FC Bluetooth aparecem na aba **Pulso & Auditoria**; em aluno sem telemetria cardíaca, verificar que nenhum número fictício é inventado e que há estado transparente informando a ausência.
   - Conferir na tabela de **Reconciliação em 3 Caminhos** que Tonelagem, Séries e Repetições coincidem (`confere` / diferença `< 0,01`) nos cálculos série a série, diário e semanal.
   - Na aba **Sessões**, filtrar por texto/foco, abrir o painel lateral detalhado (`Sheet`) de uma sessão e validar o botão **Repetir** sem regressão.
