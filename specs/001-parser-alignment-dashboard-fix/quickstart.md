# Quickstart & Validation Guide: Alinhamento Universal do Parser e Estabilidade do Painel Principal

**Feature**: `001-parser-alignment-dashboard-fix` | **Date**: 2026-12-11

Consulte [data-model.md](./data-model.md) para os contratos de dados e [contracts/parser-and-card-contracts.md](./contracts/parser-and-card-contracts.md) para as assinaturas de módulos e componentes.

## Prerequisites

- Node.js >= 18 (ambiente validado em Node 24 + npm 11)
- Arquivo `.env` configurado em `flexi-train-reports/` com `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (ou `VITE_SUPABASE_PUBLISHABLE_KEY`)
- *(Opcional)* Servidor WhatsApp (Evolution API na porta 8082) para testar o envio de mídia

## Setup & Automated Quality Gates

Execute os comandos a partir de `flexi-train-reports/`:

```powershell
cd flexi-train-reports
npm install
npm test
npm run lint
npm run build
```

**Expected outcomes**:
- `npm test`: todos os testes unitários (`workoutParserModel`, `workoutCardLayout`, `weeklyVolume`) passam com 0 falhas.
- `npm run lint`: conclui sem novos erros de ESLint.
- `npm run build`: gera o bundle de produção sem erros de TypeScript ou Vite.

## End-to-End Validation Scenarios

Inicie o servidor local com `npm run dev` (em `flexi-train-reports/`) e valide no navegador:

### Scenario 1 — Alinhamento na Tela e no Cartão Exportado (1, 3, 6, 10, 15 e 20 exercícios)
1. Acesse `/parser` e selecione um aluno (teste também com um nome longo > 24 caracteres).
2. Teste sequencialmente entradas com **1**, **3**, **6**, **10**, **15** e **20** exercícios, incluindo:
   - Nomes longos de exercícios (ex.: `Elevação lateral inclinada unilateral com halteres`).
   - Séries unilaterais (`2x10/10x8kg`) e cargas decimais (`3x12x57,5kg`).
   - Diferença grande de volume entre exercícios (`60 kg` vs `12.400 kg`).
3. Clique em **Processar Treino** e clique em **Story IG** para baixar o PNG de cada cenário.
4. **Expected**:
   - Na tela do Parser, o painel de entrada não fica distorcido, a barra de ações (badge de destino + Story IG + Enviar WhatsApp) não transborda horizontalmente em desktop ou mobile, e todos os exercícios aparecem alinhados.
   - Nas imagens PNG baixadas: colunas de `séries`, `reps` e `kg` ficam perfeitamente alinhadas verticalmente; treinos de 1–10 exercícios respeitam o formato vertical 9:16 (720×1280 mínimo) e treinos de 11–20 exercícios expandem verticalmente sem cortar nenhum exercício, resumo ou rodapé, e sem ícones quebrados.
   - Os totais no cartão (exercícios, séries, repetições e volume) coincidem 100% com a tela do Parser.

### Scenario 2 — Preservação dos Fluxos de Edição, Salvamento e WhatsApp Desacoplado
1. Clique em **Usar Exemplo**, processe, selecione um aluno e clique em **Salvar no Sistema**.
2. Acesse `/workouts`, clique em **Editar** no treino recém-salvo e confirme que aluno, data, tipo e exercícios carregam preenchidos e processados em `/parser`.
3. Altere uma carga, clique em **Processar Treino** e em **Atualizar Treino**.
4. Verifique o badge de destino (`Via WhatsApp` ou fallback `Via Telefone`) e confirme que, mesmo com o servidor Evolution API desligado, o parsing, salvamento e download do Story continuam operando normalmente.

### Scenario 3 — Estabilidade e Atualização Reativa do Painel Principal (`/`)
1. Abra o console do navegador (DevTools) e navegue para `/` (Painel Principal).
2. **Expected**: 0 avisos ou erros de React sobre atualização de estado durante render (`Cannot update a component while rendering`).
3. Registre um novo treino em `/parser` na data de hoje e navegue de volta para `/` (sem recarregar a página com F5).
4. **Expected**: O gráfico **Performance Semanal** atualiza imediatamente o volume do dia atual.
5. Acesse `/workouts`, exclua o treino criado hoje e volte para `/` (sem F5).
6. **Expected**: O gráfico **Performance Semanal** retorna imediatamente ao valor anterior (ou zero), sem manter dados antigos congelados.
