# Pesquisa Técnica e Decisões Arquiteturais: Painel Avançado de Controle de Treino do Aluno e Extração/Parser por Período

**Feature**: `004-student-training-analytics` | **Data**: 2026-12-16 | **Spec**: [spec.md](./spec.md)

## D1 — Preservação Total do Banco de Dados e Modo Somente Leitura

**Decision**: Operar integralmente em modo somente leitura sobre o esquema existente (`alunos`, `workouts`, `exercises`, `exercise_sets`), sem adicionar migrações de tabela, colunas obrigatórias nem alterar treinos já persistidos.

**Rationale**:
- O pedido explícito exige implementar a evolução *"sem apagar o treino que já tem registrado e sem mexer no que já está funcionando"*.
- `getWorkoutsByAluno(id)` já retorna a árvore completa (`workouts` → `exercises` → `exercise_sets`, ordenados por `ordem`), isolada por RLS por `user_id` desde a entrega `003`.
- Todos os cálculos de carga, médias móveis, ACWR, 1RM, Prilepin, Pareto, auditoria, parser do período e exportação CSV derivam em memória a partir dessa estrutura sem mutação no banco.

**Alternatives considered**:
- *Criar novas colunas obrigatórias (`muscle_group`, `rpe`, `hr_avg`) no Postgres e migrar histórico*: rejeitado para esta entrega porque treinos antigos não possuem esses metadados e exigiria edição retroativa pelo usuário ou inferência persistida arriscada; pode ser adicionado futuramente de forma opcional.

---

## D2 — Stack Visual (Recharts + shadcn/ui + SVG Gauge vs. Chart.js Externo)

**Decision**: Implementar todos os gráficos com `recharts` (`2.15.4`), os controles com componentes `shadcn/ui` + Radix (`Tabs`, `Sheet`, `Slider`, `Switch`, `Select`, `Table`, `Badge`, `Alert`, `Dialog`, `Card`), e o medidor semicircular de ACWR com SVG leve controlado diretamente por props React.

**Rationale**:
- `recharts` e todos os primitivos Radix/shadcn já fazem parte de `flexi-train-reports/package.json`, preservando consistência visual em tema escuro (`card-fitness`, `btn-fitness`, `primary` laranja) e evitando duplicidade de biblioteca de gráficos ou dependências de CDN externo usadas apenas no protótipo HTML estático.
- Atende diretamente ao Princípio VI da Constituição (simplicidade, consistência visual Tailwind/shadcn/Recharts e zero novas dependências não justificadas).

**Alternatives considered**:
- *Instalar `chart.js` / `react-chartjs-2` para replicar literalmente o protótipo HTML*: rejeitado por violar YAGNI e duplicar bibliotecas de gráficos no bundle.

---

## D3 — Motor Analítico Puro e Continuidade Temporal de Séries (`studentAnalytics.ts`)

**Decision**: Concentrar toda a matemática de carga, médias móveis, ACWR, força, Prilepin, telemetria e auditoria em funções puras e determinísticas em `flexi-train-reports/src/lib/studentAnalytics.ts`, reutilizando `parseEffectiveReps` (`workoutParserModel.ts`) e `formatLocalIsoDate` (`weeklyVolume.ts`).

**Rationale**:
- **Fonte única de verdade (Princípio I)**: o cálculo de volume de cada série usa o peso persistido `set.volume` (ou `series * parseEffectiveReps(repeticoes) * peso` quando necessário na reconciliação) e garante reconciliação `< 0,01` entre somatória série a série, diária e semanal — inclusive para séries unilaterais como `10/10`.
- **Calendário contínuo sem buracos**: a série diária preenche **todos** os dias corridos sem treino com `0` antes de calcular médias móveis simples (`SMA`) ou exponenciais (`EWMA`: $\alpha = 2 / (n + 1)$).
- **Aquecimento sobre histórico completo antes do recorte**: quando o professor seleciona janela rápida (`28d` ou `56d`) tendo histórico mais longo registrado, `SMA`/`EWMA` e `ACWR` são calculados sobre a linha contínua completa até a data final do filtro e só depois fatiados para o período de exibição; quando o histórico anterior não cobre a janela crônica (ou quando o denominador crônico é $\le 0{,}0001$), `ACWR` retorna `null` (exibido como `—`, nunca `0` ou `Infinity`).
- **Crônica desacoplada opcional**: quando ativada (`uncoupledChronic = true`), o denominador crônico considera a janela `[i - chronicWindow + 1, i - acuteWindow]` em vez de incluir os últimos `acuteWindow` dias, expondo explicitamente o impacto do acoplamento matemático.

**Alternatives considered**:
- *Calcular médias apenas sobre dias em que houve treino*: rejeitado porque infla artificialmente a carga crônica e mascara quedas ou pausas entre sessões.

---

## D4 — Estimativa de 1RM em Séries Unilaterais, Classificação Muscular e Prilepin

**Decision**:
- Para 1RM (`Epley`, `Brzycki`, `Lombardi`), extrair repetições **por membro/execução** em formatos unilaterais (`parseSingleSideReps("10/10") = 10`), preservando `parseEffectiveReps("10/10") = 20` para contagem total de repetições e auditoria.
- Sinalizar séries com mais de 12 repetições como estimativa de precisão reduzida (`hasHighRepWarning = true`).
- Classificar nomes livres de exercícios via mapa determinístico de palavras-chave normalizadas (`Peito`, `Costas`, `Quadríceps`, `Posterior`, `Ombros`, `Braços`, `Panturrilha`, `Core`) com fallback transparente para `"Outros / Geral"` (nunca descartando exercícios).
- Calcular a tabela de Prilepin (`55–70%`, `70–80%`, `80–90%`, `90%+`) contra o melhor 1RM estimado do exercício no histórico analisado, com interruptor de adaptação `×2` para hipertrofia e indicação explícita de que intensidades `< 55%` ficam fora das faixas clássicas.

**Rationale**:
- Usar `20` reps em `2x10/10x10kg` para estimar 1RM de rosca unilateral superestimaria artificialmente o 1RM (`10 * (1 + 20/30)` vs real `10 * (1 + 10/30)`), enquanto para volume total de repetições realizadas os dois lados somam `20` por série conforme `workoutParserModel.ts`. Separar claramente `parseSingleSideReps` e `parseEffectiveReps` resolve os dois domínios com exatidão.

**Alternatives considered**:
- *Ignorar exercícios cujo nome não esteja em catálogo fixo*: rejeitado porque alunos antigos têm nomes customizados livres (`"Supino máquina"`, `"Puxada neutra"`); o fallback `"Outros / Geral"` garante soma 100% fiel.

---

## D5 — Telemetria Real de Duração e Frequência Cardíaca (Sem Simulação)

**Decision**: Extrair duração real (`HH:MM:SS`) e frequência cardíaca Bluetooth (`média X bpm | máx Y bpm (N leituras)`) exclusivamente por parsing determinístico do campo `observacoes` salvo pela aba `Sessão de Treino` (`buildSessionNotes` em `sessionTimers.ts`), exibindo aviso informativo claro quando o período não contiver telemetria real.

**Rationale**:
- Cumpre integralmente o Princípio I da Constituição (*"valores fictícios hardcoded NÃO DEVEM ser introduzidos"*).
- Sessões gravadas pela aba `/session` já trazem `Duração da sessão: HH:MM:SS` e/ou `FC Bluetooth: média X bpm | máx Y bpm (N leituras)`; sessões antigas criadas no `/parser` sem esses dados não recebem números inventados nem fórmulas calóricas com peso/idade/sexo inventados no banco.

**Alternatives considered**:
- *Gerar FC ou duração média padrão hardcoded (ex.: 65 min / 120 bpm) como fallback*: rejeitado por violação direta do Princípio I da Constituição.

---

## D6 — Gerador de Parser por Período, Exportação CSV e Integração Segura com `WorkoutParser.tsx`

**Decision**: Criar módulo puro `src/lib/studentPeriodExport.ts` com 4 geradores determinísticos sobre o conjunto filtrado de sessões do período:
1. `buildPeriodParserText(sessions, { mode })`:
   - `consolidated`: consolida os exercícios realizados no período (preservando séries, repetições e cargas da última execução ou referência consolidada) em texto **100% reconhecível por `parseWorkoutTextModel`**.
   - `chronological`: gera bloco cronológico por data/foco com resumo de exercícios e séries executadas no período (preservando blocos parseáveis por sessão).
2. `buildPeriodCsv(sessions)`: planilha UTF-8 com BOM (`\uFEFF`) e separador `;` contendo uma linha por `exercise_set` dentro do período (`data_treino;tipo_treino;exercicio;grupamento;serie_num;series;repeticoes;peso_kg;volume_kg;duracao_min;fc_media_bpm;fc_max_bpm;observacoes`).
3. `buildPeriodAnalyticalSummary(studentName, analytics, periodLabel)`: resumo textual pronto para área de transferência / WhatsApp.
4. Estender `WorkoutParser.tsx` de maneira aditiva para aceitar `location.state.prefillParser?: PrefillParserState` (`{ alunoId, workoutText, tipoTreino?, dataTreino? }`), mantendo `editingId = null` para criar novo treino sem alterar nenhum histórico e preservando intacto `location.state.editWorkout`.

**Rationale**:
- Reutilizar o mesmo formato textual validado por `parseWorkoutTextModel` garante aderência ao Princípio I e integração instantânea ao clicar em **"Abrir no Parser de Treinos"**.

**Alternatives considered**:
- *Criar rota separada de salvamento de treino dentro de `/students/:id`*: rejeitado por duplicar a lógica madura de parsing, preview PNG e envio WhatsApp de `WorkoutParser.tsx`.

---

## D7 — Decomposição Modular de `StudentDetails.tsx`

**Decision**: Substituir o padrão legado `useEffect` + `setChartData` em `StudentDetails.tsx` por `useMemo` sobre `computeStudentAnalytics`, decompondo a UI em subcomponentes coesos sob `flexi-train-reports/src/components/student-analytics/` e mantendo preservados o cabeçalho do aluno e todos os botões existentes (`Voltar para Lista`, `Relatório Mensal`, `Novo Treino`, `Repetir`).

**Rationale**:
- Mantém `StudentDetails.tsx` limpo, modular e alinhado ao Princípio III (sem `setState` redundante derivado, componentes pequenos, tipagem estrita sem `any`).
- Organizar as visualizações em barra de controles fixa (`AnalyticsControlBar`) + abas (`Visão Geral & Carga`, `Força & Prilepin`, `Pulso & Auditoria`, `Parser & Extração`, `Histórico de Sessões`) evita página excessivamente longa em mobile e desktop mantendo tudo sincronizado ao período selecionado.
