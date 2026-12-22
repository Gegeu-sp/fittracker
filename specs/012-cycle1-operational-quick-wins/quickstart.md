# Quickstart de Validação: Ciclo 1 — Ganhos Rápidos Operacionais

**Feature**: `012-cycle1-operational-quick-wins`  
**Date**: 2026-12-22

## Pré-requisitos
- Dependências já instaladas em `flexi-train-reports/`.
- Nenhuma migração de banco de dados necessária.

## Portões Automatizados
Executar a partir da raiz do repositório:

```powershell
npm --prefix flexi-train-reports test
npm --prefix flexi-train-reports run lint
npx --prefix flexi-train-reports tsc --noEmit -p flexi-train-reports/tsconfig.app.json
npm --prefix flexi-train-reports run build
```

Critérios esperados:
- Todos os testes unitários passam (incluindo as 4 novas suítes: `historyFiltering.test.ts`, `sessionLiveHelpers.test.ts`, `monthlyReportExport.test.ts` e `whatsappShare.test.ts`, além dos casos de PSE em `sessionTimers.test.ts`, `sessionDraft.test.ts` e `studentAnalytics.test.ts`).
- `lint` com `0` erros.
- `tsc --noEmit` exit `0`.
- `vite build` exit `0`.

## Validação Funcional Ponta a Ponta

1. **Histórico (`M1`) — `/workouts`**:
   - Digitar nome de exercício com e sem acento na busca textual e confirmar filtro imediato e recálculo dos 3 cards de resumo.
   - Combinar aluno + período (`7d`, `30d`, `custom`) + tipo de treino; testar intervalo inválido (`início > fim`); clicar em **Limpar filtros**.
   - Abrir o painel lateral (**Ver detalhes**) de um treino e conferir exercícios, séries, volume, duração, FC e PSE.
   - Acionar **Carregar na Sessão ao Vivo** e confirmar abertura de `/session` com aluno, tipo e roteiro preenchidos.

2. **Sessão ao Vivo (`M2`) — `/session`**:
   - Selecionar aluno com histórico anterior e carregar/digitar exercício existente (testando diferença de maiúsculas/acentos) → conferir badge **"Última vez: ..."**.
   - Clicar nos botões `−2 kg`/`+2 kg` e `−1`/`+1 rep` de uma série → conferir atualização imediata do texto do roteiro e do volume total (inclusive em série unilateral `10/10` e sem descer abaixo de `0 kg` / `1 rep`).
   - Selecionar uma PSE (ex.: `8`), recarregar a página e confirmar restauração do rascunho com `PSE 8`.
   - Salvar a sessão, abrir o detalhe no Histórico e confirmar a PSE exibida nas observações e como badge estruturado.

3. **Relatórios & Exportação (`M4`) — `/students/:id` e `/reports`**:
   - Abrir **Relatório Mensal** em `/students/:id`, alternar para um mês anterior com treinos e confirmar atualização de sessões, volume, frequência, distribuição por tipo e PRs (`Novo Recorde` vs `Primeiro Registro`).
   - Acionar **Imprimir / PDF** e verificar na pré-visualização que sidebar, header e botões ficam ocultos.
   - Em `/reports`, selecionar um aluno específico combinado ao período, exportar **CSV** (abrindo com acentuação e colunas intactas no Excel) e testar **Imprimir / PDF**.

4. **WhatsApp Rápido (`F7`) — `/parser`, `/students/:id`, `/workouts`**:
   - Sem Evolution API configurada, confirmar que o botão **Abrir no WhatsApp** aparece nos três fluxos.
   - Para aluno com `whatsapp` e `telefone`, confirmar que prioriza `whatsapp` e exibe o número formatado.
   - Para aluno sem telefone, confirmar aviso informativo e link `https://wa.me/?text=...` pronto para escolha manual.
   - Confirmar que todos os números na mensagem seguem o padrão brasileiro (ex.: `1.250 kg`).
