# Quickstart & Validation Guide: Barra Lateral e Aba de Sessão de Treino ao Vivo

**Feature**: `002-sidebar-fix-workout-session` | **Date**: 2026-12-14

Consulte [data-model.md](./data-model.md) para os modelos de estado e [contracts/sidebar-and-session-contracts.md](./contracts/sidebar-and-session-contracts.md) para os contratos de módulos, hooks e componentes.

## Prerequisites

- Node.js >= 18 (`flexi-train-reports/` com dependências instaladas via `npm install`)
- Arquivo `.env` em `flexi-train-reports/` (para testar salvamento no Supabase em desenvolvimento local) ou ambiente publicado HTTPS na Vercel (recomendado para testar Web Bluetooth)
- *(Opcional)* Cinta/sensor cardíaco Bluetooth BLE padrão (`0x180D`) e navegador Chrome/Edge (desktop ou Android) para testar o pareamento real

## Automated Quality Gates

Execute a partir de `flexi-train-reports/`:

```powershell
cd flexi-train-reports
npm test
npm run lint
npm run build
```

**Expected outcomes**:
- `npm test`: todos os testes unitários passam (incluindo `sessionTimers.test.ts`, `heartRateBluetooth.test.ts` e os testes pré-existentes de `workoutParserModel`, `workoutCardLayout` e `weeklyVolume`).
- `npm run lint`: 0 erros de ESLint.
- `npm run build`: build de produção concluído sem erros.

## End-to-End Validation Scenarios

### Scenario 1 — Barra Lateral em Desktop (Expandida e Recolhida) e Mobile
1. Em desktop (`>= 1024px`), verifique todos os 7 itens da barra lateral (Dashboard, Alunos, Sessão de Treino, Parser de Treinos, Histórico, Relatórios, Configurações): títulos e descrições devem ficar totalmente visíveis sem cortes.
2. Clique no botão de recolher a barra lateral (ou pressione `Ctrl+B`): confirme que marca textual, "Resumo Rápido" e texto do rodapé somem de forma limpa, os ícones ficam centralizados com tooltips ao passar o mouse e clicar novamente restaura a barra expandida.
3. Redimensione para mobile (`375px` de largura): confirme que o botão de abrir o menu lateral está visível no topo da tela, abre a gaveta corretamente e fecha automaticamente após clicar em **Sessão de Treino** ou qualquer outra aba.

### Scenario 2 — Cronômetro da Sessão e Temporizador de Descanso Editável
1. Acesse `/session` (**Sessão de Treino**).
2. Clique em **Iniciar** no cronômetro da sessão e verifique avanço segundo a segundo (`HH:MM:SS`); teste **Pausar**, **Retomar** e **Zerar**.
3. No temporizador de descanso, edite manualmente para `15` (ou `0:15`), teste também um atalho rápido (`60s`, `90s`) e valores inválidos (`0`, `-5`, `abc` — deve manter valor seguro válido).
4. Inicie um descanso curto (`5s`) e confirme a contagem regressiva até `00:00` com alerta visual (e sonoro se habilitado).
5. Enquanto os relógios correm, digite vários exercícios na área do Parser integrado e confirme que o cursor não perde foco nem apaga o texto.

### Scenario 3 — Parser Integrado, Quantificação de Volume e Salvamento por Aluno
1. Selecione um aluno cadastrado, confirme a data local e informe um tipo opcional de treino.
2. Cole ou digite exercícios nos formatos suportados (ex.: unilateral `2x10/10x8kg` e decimal `3x12x57,5kg`) e confirme que os totais de exercícios, séries, repetições e volume (kg) coincidem 100% com a aba `/parser`.
3. Tente salvar sem aluno selecionado ou sem exercícios válidos e verifique o bloqueio com mensagem clara.
4. Com aluno selecionado e exercícios válidos, clique em **Salvar Treino da Sessão**.
5. Navegue para `/workouts` e `/` (sem F5) e confirme que o novo treino aparece imediatamente vinculado ao aluno, com o resumo da sessão nas observações e o volume refletido no gráfico semanal do Dashboard.
6. Acesse `/parser` e confirme que a aba independente continua funcionando normalmente sem regressões.

### Scenario 4 — Monitor Cardíaco via Bluetooth (Com e Sem Suporte)
1. Em navegador compatível (Chrome/Edge sobre HTTPS ou `localhost`), clique em **Conectar Sensor** e cancele a janela de pareamento: confirme retorno limpo ao estado **Desconectado** sem erro alarmante.
2. *(Com sensor BLE disponível)* Pareie o sensor e confirme atualização em tempo real do BPM, nome do dispositivo, BPM médio e BPM máximo; teste desconexão manual e reconexão.
3. Em navegador sem suporte (ex.: Firefox ou Safari), confirme exibição imediata de aviso informativo claro e funcionamento integral de cronômetro, descanso, parser e salvamento.
