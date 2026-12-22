# Feature Specification: Clareza Visual de Evolução de Força (1RM) e Guia de Prilepin

**Feature Branch**: `011-strength-prilepin-chart-clarity`

**Created**: 2026-12-22

**Status**: Draft

**Input**: User description: "Melhorar o entendimento e clareza dos gráficos Evolução Semanal de 1RM Estimado e Tabela de Prilepin · Volume Útil vs. Excedente na aba de análises do aluno (G1–G4 + P1–P4)."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Gráfico de Evolução de Força (1RM) Claro e Sem Mistura de Escalas (Priority: P1)

Ao abrir a aba de força do aluno, o professor e o aluno precisam entender imediatamente se a força está subindo ou caindo sem ver várias linhas achatadas em escalas incompatíveis, sem precisar adivinhar qual cor pertence a qual exercício e vendo datas reais e valores em quilos (`kg`).

**Why this priority**: Corrige a leitura confusa principal da aba de força (`G1`–`G4`), permitindo demonstrar progresso real de força para o aluno em segundos.

**Independent Test**: Abrir a aba de força de um aluno com múltiplos exercícios registrados em semanas distintas; confirmar que apenas 1 exercício vem selecionado inicialmente, que cada chip selecionado exibe a cor correspondente da linha, que o eixo horizontal mostra datas reais (`dd/MM`), que eixo vertical/dicas/tabela mostram `kg` no padrão brasileiro e que clicar em uma linha da tabela foca aquele exercício no gráfico.

**Acceptance Scenarios**:

1. **Given** um aluno com vários exercícios registrados no período, **When** o professor abre a aba de força, **Then** o gráfico inicia exibindo apenas 1 exercício principal (com opção de comparar até 3 simultaneamente) para evitar mistura extrema de escalas.
2. **Given** 1 a 3 exercícios selecionados no gráfico, **When** o professor olha os botões de seleção e a área do gráfico, **Then** cada exercício selecionado mostra um indicador visual com a mesma cor da sua linha e há legenda correspondente visível.
3. **Given** pontos semanais no gráfico de evolução de força, **When** o professor observa os eixos ou passa o cursor sobre um ponto, **Then** o eixo horizontal exibe datas reais de início da semana (`dd/MM`), o eixo vertical e a dica exibem valores em `kg` no padrão brasileiro.
4. **Given** a tabela lateral de progressão no período, **When** o professor consulta ou clica em um exercício, **Then** ela mostra `Início` e `Atual` em `kg`, coluna `Evolução` com diferença absoluta e percentual (ex.: `+4,5 kg (+6,2%)`) e clicar na linha foca o exercício no gráfico.
5. **Given** o cabeçalho do gráfico, **When** lido por um aluno ou professor sem formação acadêmica, **Then** o subtítulo explica em uma frase simples que a estimativa representa a carga máxima para 1 repetição e que a linha subindo indica ganho de força.

---

### User Story 2 - Medidor Visual de Dose de Repetições (Guia de Prilepin) Autoexplicativo (Priority: P2)

Ao selecionar uma sessão e um exercício, o professor precisa entender rapidamente o que o aluno realmente executou naquela aula, em qual faixa de intensidade isso se encaixa e se o total de repetições ficou abaixo, dentro da zona ideal ou acima do teto recomendado — tudo em linguagem prática de treino.

**Why this priority**: Transforma uma barra abstrata sem rótulos em uma ferramenta didática de tomada de decisão prática (`P1`–`P3`).

**Independent Test**: Selecionar diferentes exercícios de uma sessão (incluindo um com carga leve abaixo de 55% do 1RM e outro dentro/acima da faixa), confirmar exibição da execução real (`séries × reps × carga`), rótulos claros nas 3 zonas da barra com marcador `"Feito: X reps"`, diagnóstico direto em português claro e destaque na linha correspondente da tabela lateral de referência.

**Acceptance Scenarios**:

1. **Given** uma sessão e exercício selecionados, **When** o painel de Prilepin é exibido, **Then** logo abaixo dos seletores aparece um resumo direto do que foi executado (séries, repetições e cargas reais) junto ao 1RM de referência e intensidade média.
2. **Given** um exercício com faixa recomendada válida (intensidade `>= 55%` do 1RM), **When** o medidor horizontal é renderizado, **Then** exibe 3 zonas claramente rotuladas (**Abaixo**, **Zona Ideal**, **Excedente**), legenda de cores e marcador destacado com `"Feito: X reps"`.
3. **Given** um exercício com carga leve (`< 55%` do 1RM) ou sem carga de referência, **When** o painel é renderizado, **Then** exibe um veredito claro em linguagem de treino (*"Treino metabólico / carga leve"* ou *"Sem referência de carga"*) explicando o motivo de forma amigável.
4. **Given** a tabela lateral de referência de Prilepin, **When** o exercício analisado cai em uma das faixas (`55–65%`, `70–80%`, `80–90%`, `90%+`), **Then** a linha correspondente é destacada visualmente com indicação de faixa ativa.
5. **Given** o alternador de adaptação para musculação/hipertrofia, **When** visualizado pelo professor, **Then** o rótulo explica claramente que dobra as faixas de repetições para contexto de hipertrofia.

---

### User Story 3 - Tooltips e Legendas Completas em Pareto e Ranking (Priority: P3)

Nos gráficos intermediários de Pareto (80/20) e Ranking por Exercício, o professor precisa ver as unidades corretas (`kg`, `séries`, `reps` ou `%`) ao inspecionar qualquer barra ou curva, além de uma instrução curta de como ler a curva acumulada de 80/20.

**Why this priority**: Completa a consistência analítica da mesma tela sem alterar dados (`P4`).

**Independent Test**: Passar o cursor nas barras e na linha rosa do gráfico de Pareto e no gráfico de Ranking, verificando unidades corretas em padrão brasileiro e presença da legenda explicativa da curva.

**Acceptance Scenarios**:

1. **Given** os gráficos de Pareto 80/20 e Ranking de Exercícios, **When** o usuário passa o cursor sobre qualquer barra ou ponto, **Then** a dica exibe o valor formatado com a unidade correspondente à métrica ativa (`kg`, `séries`, `reps`) e `%` na curva acumulada.
2. **Given** o gráfico de Pareto 80/20, **When** exibido, **Then** traz uma explicação curta indicando que a curva acumulada mostra o percentual total de estímulo somado até aquele exercício.

---

### Edge Cases

- O que acontece quando um aluno tem apenas 1 exercício ou nenhuma sessão com carga válida no período? O gráfico e o painel exibem mensagens amigáveis sem quebrar nem tentar selecionar índices inexistentes.
- O que acontece quando o total de repetições ultrapassa muito o teto da faixa de Prilepin? O marcador permanece contido dentro dos limites visuais da barra sem cortar o rótulo `"Feito: X reps"`.
- O que acontece quando o exercício tem `0%` de variação entre início e atual na tabela de progressão? Exibe `0 kg (0,0%)` com estilo neutro.
- O que acontece quando um exercício tem séries de repetições altas (`> 12`), onde o cálculo de 1RM é menos preciso? O aviso discreto de precisão reduzida permanece visível.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001** (`G1`): O gráfico de evolução de força MUST iniciar selecionando apenas 1 exercício principal por padrão e permitir comparar no máximo 3 exercícios simultaneamente.
- **FR-002** (`G2`): Cada chip/botão de exercício selecionado MUST exibir a cor correspondente da sua linha no gráfico, acompanhado de legenda visível.
- **FR-003** (`G3`): O eixo horizontal do gráfico de evolução de força MUST exibir datas reais de início da semana (`dd/MM`), e o eixo vertical, dicas e tabela lateral MUST exibir valores em `kg` no padrão numérico brasileiro.
- **FR-004** (`G3`): A tabela lateral de progressão MUST exibir colunas claras (`Exercício`, `Início`, `Atual`, `Evolução` com diferença em `kg` e percentual) e permitir clicar na linha para focar aquele exercício no gráfico.
- **FR-005** (`G4`): O cabeçalho do gráfico de evolução de força MUST explicar em linguagem simples o significado da curva de 1RM estimado.
- **FR-006** (`P1`): O medidor visual de Prilepin MUST exibir 3 zonas claramente rotuladas (**Abaixo**, **Zona Ideal**, **Excedente**), legenda de cores e marcador destacado indicando `"Feito: X reps"` sem ultrapassar os limites do componente.
- **FR-007** (`P2`): O painel de Prilepin MUST apresentar um resumo direto da execução real do exercício na sessão selecionada (séries, repetições e cargas reais) junto ao 1RM de referência e intensidade média.
- **FR-008** (`P3`): O painel de Prilepin MUST usar linguagem prática de treino nos títulos, no alternador de modo musculação/hipertrofia e nos vereditos (incluindo explicação clara para cargas leves `<55% 1RM` e ausência de carga).
- **FR-009** (`P3`): A tabela lateral de referência de Prilepin MUST destacar visualmente a linha da faixa de intensidade correspondente ao exercício selecionado.
- **FR-010** (`P4`): Os gráficos de Pareto 80/20 e Ranking por Exercício MUST exibir dicas com unidade correspondente à métrica ativa no padrão brasileiro (`kg`, `séries`, `reps`, `%`) e legenda curta explicando a leitura da curva acumulada.
- **FR-011**: Todas as melhorias MUST ser puramente de apresentação e interpretação, sem alterar valores salvos nem exigir migrações de banco de dados.

### Key Entities

- **Resumo de Execução do Exercício**: Descrição textual compacta das séries, repetições e cargas realmente realizadas pelo aluno em um exercício da sessão.
- **Veredito de Dose (Prilepin)**: Diagnóstico legível composto por selo de status, tom visual, título curto, orientação prática e identificador da faixa ativa na tabela de referência.
- **Segmentos do Medidor de Prilepin**: Proporções visuais normalizadas (`Abaixo`, `Zona Ideal`, `Excedente`) e posição segura do marcador de repetições realizadas.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Na abertura inicial da aba de força, apenas `1` exercício é exibido no gráfico (reduzindo a mistura de escalas em 100% dos acessos iniciais), com limite máximo de `3` para comparação opcional.
- **SC-002**: `100%` dos pontos no gráfico de força e da tabela lateral exibem datas reais (`dd/MM`) e valores em `kg` no padrão brasileiro.
- **SC-003**: `100%` dos 5 estados de diagnóstico de Prilepin (`optimal`, `under`, `excess`, `below_55`, `no_ref`) produzem vereditos legíveis em linguagem prática e destacam corretamente a linha ativa quando aplicável.
- **SC-004**: Todos os testes automatizados, verificação de estilo, verificação de tipos e compilação final concluem com `0` erros e `0` alterações nos dados salvos.

## Assumptions

- O comportamento das fórmulas matemáticas de cálculo de 1RM e das faixas clássicas da tabela de Prilepin permanece intacto; apenas sua apresentação, clareza textual e visualização são aprimoradas.
- Nenhuma nova biblioteca gráfica externa ou migração de banco é necessária.
