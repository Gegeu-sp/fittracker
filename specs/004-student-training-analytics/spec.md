# Feature Specification: Painel Avançado de Controle de Treino do Aluno e Extração/Parser por Período

**Feature Branch**: `004-student-training-analytics`

**Created**: 2026-12-16

**Status**: Draft

**Input**: User description: "melhorar o controle de treino dos alunos https://fittracker-eta.vercel.app/students quando clico no aluno no exemplo o controle e raso. segue em anexo uma ideia de melhoria e de como pode ser quando eu cliclo no aluno e ter mais dados tudo podendo de extraido e gerando um parser do periodo que eu determina. tudo baseado no treinos realizados. veja uma forma de colocar esta ideia em pratica sem apagar o treino que ja tem registrado e sem mexer no que ja esta funcionando."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Painel de Carga, Tendências e Controle por Período do Aluno (Priority: P1)

Ao selecionar um aluno cadastrado, o personal trainer visualiza um painel completo de monitoramento de carga, tendências e equilíbrio de treinamento calculado diretamente a partir dos treinos já realizados daquele aluno, podendo escolher qualquer período (atalhos ou datas personalizadas) e ajustar parâmetros analíticos ao vivo sem alterar nenhum dado salvo.

**Why this priority**: A ficha atual do aluno mostra apenas três números básicos e um gráfico simples de área. Entregar leitura profunda de carga aguda vs. crônica (ACWR), tendência semanal, distribuição por grupamento/foco e insights automáticos sobre os treinos reais transforma o acompanhamento individual sem exigir recadastro.

**Independent Test**: Pode ser testada abrindo o detalhe de um aluno com treinos já registrados, alternando entre os períodos (28 dias, 56 dias, 84 dias, todo o histórico e intervalo personalizado) e mudando a métrica principal (tonelagem, séries ou repetições), janelas aguda/crônica e método de média móvel para verificar o recálculo imediato de todos os indicadores preservando intactas as sessões e ações existentes.

**Acceptance Scenarios**:

1. **Given** o profissional abre a página de detalhes de um aluno que já possui treinos registrados, **When** o painel carrega, **Then** o cabeçalho do aluno, todas as ações anteriores (`Voltar para Lista`, `Relatório Mensal`, `Novo Treino`, `Repetir`) e 100% dos treinos históricos permanecem intactos, acrescidos de indicadores de carga, medidor de índice agudo:crônico (ACWR) e leitura automática baseada exclusivamente nos treinos reais do aluno.
2. **Given** o profissional está analisando o aluno, **When** seleciona um período rápido (28 dias, 56 dias, 84 dias ou todo o histórico) ou informa uma data inicial e final personalizada, **Then** todos os cartões de resumo, gráficos temporais, distribuição por grupamento muscular e lista de sessões passam a refletir apenas o intervalo selecionado, exibindo comparação percentual em relação ao período anterior equivalente.
3. **Given** o profissional ajusta os controles analíticos (métrica de volume: tonelagem, séries ou repetições; janela aguda; janela crônica; método simples ou ponderado exponencial; crônica desacoplada), **When** altera qualquer parâmetro, **Then** a série diária contínua (com dias de descanso preenchidos como zero), as médias móveis, as zonas do ACWR (`< 0,8`, `0,8–1,3`, `1,3–1,5`, `> 1,5`) e os insights são recalculados instantaneamente, exibindo `—` sempre que a base crônica for insuficiente ou nula.
4. **Given** o painel exibe o gráfico combinado de volume diário com médias móveis, distribuição semanal por grupamento muscular/foco e acúmulo do período, **When** o profissional passa o cursor ou alterna séries visíveis na legenda, **Then** visualiza detalhes por data/semana e aviso descritivo claro de que o ACWR indica variação de carga e não constitui diagnóstico ou previsão de lesão.

---

### User Story 2 - Extração de Dados e Geração de Parser do Período Selecionado (Priority: P2)

Com o período de análise definido na ficha do aluno, o professor gera automaticamente um texto estruturado no formato do Parser Inteligente de Treinos consolidando o que o aluno realizou naquele intervalo, podendo copiá-lo, abri-lo diretamente no Parser de Treinos para criar/ajustar a próxima prescrição ou baixar os dados completos do período para arquivo e análise externa.

**Why this priority**: Além de enxergar métricas, o professor precisa transformar o histórico de um período específico em insumo prático de trabalho (gerar parser do período para evoluir o próximo treino e extrair os dados realizados para controle externo) com um clique e zero retrabalho manual.

**Independent Test**: Pode ser testada selecionando um intervalo de datas na ficha do aluno, gerando a saída em formato de Parser do período (modo por sessão cronológica e modo consolidado por exercício), clicando em enviar ao Parser para confirmar que o texto chega reconhecível pelo Parser de Treinos com o aluno pré-selecionado, e acionando a exportação tabular e o resumo analítico do período.

**Acceptance Scenarios**:

1. **Given** existem treinos registrados dentro do período selecionado para o aluno, **When** o profissional solicita a geração do Parser do período, **Then** o sistema monta o texto estruturado fielmente compatível com o Parser Inteligente (preservando nomes dos exercícios, séries, repetições — incluindo formatos unilaterais — e cargas em kg) oferecendo opção cronológica por sessão ou consolidada por exercício.
2. **Given** o texto do Parser do período foi gerado, **When** o profissional clica em **"Copiar Parser"** ou **"Abrir no Parser de Treinos"**, **Then** o conteúdo é copiado para a área de transferência ou encaminhado diretamente à tela do Parser de Treinos com o aluno e período pré-carregados, pronto para edição ou salvamento como novo treino sem alterar os treinos passados.
3. **Given** o profissional deseja extrair os dados numéricos do intervalo selecionado, **When** aciona **"Exportar Planilha do Período"** ou **"Copiar Resumo Analítico"**, **Then** o sistema gera e baixa uma planilha tabular contendo todas as séries pertencentes exclusivamente ao período filtrado (data, foco, exercício, série, repetições, carga, volume e observações) ou copia um relatório completo pronto para envio ao aluno.
4. **Given** não há treinos dentro do período personalizado escolhido, **When** o profissional tenta gerar o Parser ou exportar dados do intervalo, **Then** o sistema informa claramente que o período está vazio e evita gerar arquivos em branco ou enganosos.

---

### User Story 3 - Evolução de Força (1RM), Pareto de Estímulo e Tabela de Prilepin (Priority: P3)

Na mesma ficha do aluno, o professor acompanha a evolução da força máxima estimada por exercício, identifica quais movimentos concentram a maior parte do estímulo (curva de Pareto) e confere se o volume de repetições por faixa de intensidade respeita a referência da tabela de Prilepin.

**Why this priority**: Complementa a visão de volume bruto com qualidade e eficiência de carga, ajudando o treinador a perceber estagnação de força, excesso de exercícios acessórios ou repetições excedentes sob fadiga.

**Independent Test**: Pode ser testada alternando a fórmula de 1RM estimado (Epley, Brzycki, Lombardi), selecionando exercícios na tabela de progressão (`1RM inicial`, `1RM atual`, `Δ%`), conferindo o gráfico de Pareto 80/20 e avaliando uma sessão/exercício no analisador da tabela de Prilepin com e sem adaptação para hipertrofia.

**Acceptance Scenarios**:

1. **Given** o aluno possui múltiplas sessões com os mesmos exercícios no período, **When** o profissional alterna a fórmula de cálculo (`Epley`, `Brzycki` ou `Lombardi`) e seleciona exercícios para comparação, **Then** o gráfico de tendência semanal de 1RM estimado e a tabela de progressão (`início → atual` e variação percentual) atualizam imediatamente.
2. **Given** alguma série executada pelo aluno ultrapassa 12 repetições, **When** o sistema calcula o 1RM estimado, **Then** apresenta o indicador normalmente e sinaliza com clareza que a estimativa perde precisão acima de 12 repetições.
3. **Given** o período contém vários exercícios realizados, **When** o profissional visualiza o ranking de estímulo e a curva de Pareto, **Then** identifica quais exercícios lideram a métrica escolhida e quantos movimentos concentram 80% do volume total do aluno no período.
4. **Given** o profissional escolhe uma sessão e um exercício no analisador de Prilepin, **When** a intensidade média em relação ao 1RM estimado é de 55% ou superior, **Then** o painel compara o total de repetições executadas com a faixa recomendada (com opção de adaptação `×2` para hipertrofia), indicando se ficou abaixo, na faixa ideal ou em possível excesso; abaixo de 55% informa que está fora da faixa clássica de Prilepin.

---

### User Story 4 - Pulso, Duração Real, Detalhamento de Sessão e Auditoria da Somatória (Priority: P4)

Quando as sessões registradas pelo aluno incluírem telemetria real salva em aula (como duração e frequência cardíaca capturadas na Sessão de Treino), o painel extrai e exibe esses dados com transparência, oferece inspeção completa de cada sessão na tabela filtrável e apresenta uma auditoria automática que reconcilia todas as somas.

**Why this priority**: Conecta as gravações reais vindas da aba de Sessão de Treino ao histórico do aluno sem inventar telemetria quando inexistente, além de garantir total confiança matemática por meio da auditoria em três caminhos independentes.

**Independent Test**: Pode ser testada inspecionando um aluno com e sem registros de frequência cardíaca/duração, abrindo o painel lateral de detalhes de uma sessão na tabela filtrável, e conferindo a seção de auditoria para confirmar reconciliação idêntica entre somatória série a série, diária e semanal.

**Acceptance Scenarios**:

1. **Given** existem sessões no período com dados reais de duração ou frequência cardíaca registrados nas observações da sessão, **When** o profissional consulta a seção de Pulso e Duração, **Then** visualiza duração média, frequência cardíaca média/máxima por sessão, carga cardiovascular relativa e aviso claro de limitações sobre estimativas em treino de força; caso nenhuma sessão do período possua telemetria cardíaca, a seção informa claramente a ausência sem inventar valores fictícios.
2. **Given** o profissional busca por exercício/foco ou filtra o histórico de sessões do aluno, **When** clica em qualquer sessão da tabela, **Then** abre um painel detalhado exibindo todos os exercícios daquela aula, séries com repetições e cargas, volume, 1RM estimado da sessão, duração/FC (quando houver) e atalho para repetir aquele treino.
3. **Given** o aluno possui treinos salvos no período, **When** o profissional abre a seção **Auditoria da Somatória**, **Then** visualiza a tabela de reconciliação comparando os totais de tonelagem, séries e repetições calculados por três caminhos independentes (série a série, agregação diária e agregação semanal) indicando conformidade.
4. **Given** o painel executa as verificações automáticas de qualidade de dados, **When** há dias de descanso preenchidos com zero, séries acima de 12 repetições, histórico menor que a janela crônica ou sessões repetidas na mesma data/foco, **Then** cada verificação exibe status claro (`ok` ou `aviso`) e explicação em Português sobre o impacto nos indicadores.

---

### Edge Cases

- Quando um aluno ainda não tem treinos ou possui um intervalo personalizado sem registros, gráficos, auditoria e área de extração exibem estados vazios orientativos sem erros visuais nem números inválidos (`NaN` ou infinito).
- Quando a data inicial informada no filtro personalizado for posterior à data final, o sistema bloqueia a aplicação do intervalo inválido e orienta o ajuste das datas em Português.
- Quando a quantidade de dias no histórico for menor que a janela crônica configurada ou a média crônica for igual a zero, o índice ACWR exibe `—` em vez de dividir por zero ou forjar uma linha de base.
- Exercícios com repetições unilaterais (`10/10`) ou em faixas compostas somam corretamente repetições, séries, carga e volume em todos os três caminhos da auditoria sem perda de compatibilidade com treinos legados.
- Exercícios históricos com nomes variados que não correspondam exatamente ao catálogo principal ainda são contabilizados integralmente na tonelagem, séries, repetições, ranking, auditoria e Parser gerado, sendo agrupados na categoria neutra `"Outros / Geral"` no gráfico por grupamento muscular.
- Sessões cadastradas anteriormente sem registro de duração ou frequência cardíaca nunca recebem valores simulados; o módulo de pulso destaca exatamente quantas sessões têm telemetria disponível.
- Alterar controles analíticos (métrica, janelas, fórmula de 1RM, período) nunca dispara gravação, alteração ou exclusão de treinos persistidos no banco de dados.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Ao acessar a página de detalhes de um aluno, o sistema DEVE carregar todos os treinos reais já registrados desse aluno sem alterar ou remover nenhum registro existente e preservando plenamente operacionais o cabeçalho do aluno e os botões atuais (`Voltar para Lista`, `Relatório Mensal`, `Novo Treino` e `Repetir`).
- **FR-002**: O painel do aluno DEVE disponibilizar seleção de período por atalhos rápidos (`28 dias`, `56 dias`, `84 dias`, `Todo o histórico`) e por intervalo personalizado (`Data inicial` e `Data final`), aplicando o filtro sobre os treinos do aluno sem modificar os dados originais.
- **FR-003**: O painel DEVE disponibilizar controles ao vivo para: métrica principal (`Tonelagem (kg)`, `Séries`, `Repetições`), janela aguda (`3` a `14` dias, padrão `7`), janela crônica (`14` a `42` dias, padrão `28`), método de média móvel (`Simples` ou `Exponencial ponderada`), opção de crônica desacoplada, sobreposição de ACWR no gráfico de volume e fórmula de 1RM (`Epley`, `Brzycki`, `Lombardi`).
- **FR-004**: O cálculo de série temporal diária DEVE gerar calendário contínuo dentro do intervalo analisado preenchendo dias sem treino com valor zero e retornar `null` / `—` para médias incompletas ou ACWR quando a base crônica for insuficiente ou igual a zero.
- **FR-005**: O sistema DEVE calcular e exibir o índice ACWR com classificação visual em quatro faixas (`< 0,8` destreino/deload, `0,8–1,3` zona ideal, `1,3–1,5` alerta moderado, `> 1,5` pico de risco), acompanhado de aviso educativo informando que se trata de descritor de variação de carga e não de diagnóstico médico ou previsão de lesão.
- **FR-006**: O painel DEVE exibir cartões de indicadores do período filtrado (volume total e variação percentual frente ao período imediatamente anterior de mesma duração, média aguda, base crônica, ACWR, total de sessões/séries/repetições e resumo de pulso/duração real quando existente) além de cartões de leitura automática com insights gerados a partir dos dados reais do aluno.
- **FR-007**: O painel DEVE apresentar visualizações de carga para o período: gráfico combinado de volume diário com médias móveis (e linha opcional de ACWR), gráfico de ACWR dia a dia com bandas de zona, distribuição semanal por grupamento muscular estimado (com metas configuráveis) e curva de acúmulo de volume do período.
- **FR-008**: O painel DEVE apresentar análise de força e concentração de estímulo: evolução semanal do 1RM estimado para os principais exercícios do aluno, tabela de variação (`1RM inicial`, `1RM atual`, `Δ%`), ranking horizontal por exercício e gráfico de Pareto mostrando a concentração de 80% do estímulo.
- **FR-009**: O painel DEVE incluir um analisador da tabela de Prilepin por sessão e exercício (faixas `55–70%`, `70–80%`, `80–90%` e `90%+`, com alternância opcional de adaptação para hipertrofia `×2`), sinalizando se as repetições ficaram abaixo, dentro ou acima da faixa recomendada e explicando quando o exercício está abaixo de 55% ou acima de 12 repetições.
- **FR-010**: Quando houver registros reais de duração ou frequência cardíaca armazenados nas sessões do período (como os gravados pela Sessão de Treino ao vivo), o painel DEVE extrair e exibir o resumo de pulso e duração sem jamais fabricar dados simulados para sessões sem telemetria.
- **FR-011**: O painel DEVE conter módulo de auditoria exibindo reconciliação em três caminhos independentes (cálculo direto série a série, agregação diária e agregação semanal) para tonelagem, séries e repetições, além de verificações automáticas de continuidade temporal, séries > 12 repetições, aquecimento de janela crônica, presença de telemetria e detecção de sessões na mesma data e foco.
- **FR-012**: O histórico de sessões do aluno DEVE oferecer busca textual por exercício/foco/observação, filtro coerente com o período selecionado, ordenação por data/métrica e abertura de visualização detalhada da sessão (exercícios, séries detalhadas, cargas, 1RM estimado e observações), mantendo a ação existente de repetir o treino.
- **FR-013**: O painel DEVE possuir área dedicada para **Extração & Parser do Período**, gerando automaticamente texto estruturado no formato do Parser Inteligente a partir apenas das sessões dentro do período selecionado, com alternância entre formato **Cronológico por Sessão** (separado por aula/data) e **Consolidado por Exercício** (última/melhor referência de execução no período).
- **FR-014**: O professor DEVE conseguir copiar o texto do Parser do período com um clique ou enviá-lo diretamente para a tela do Parser de Treinos já com o aluno selecionado e o texto preenchido para eventual ajuste e salvamento de um novo treino, sem alterar treinos antigos.
- **FR-015**: O professor DEVE conseguir exportar os dados detalhados do período selecionado em arquivo tabular de séries e copiar um resumo analítico estruturado do período para compartilhamento com o aluno.
- **FR-016**: Toda a interface, gráficos, tabelas, avisos e arquivos extraídos DEVEM utilizar Português claro (`pt-BR`), respeitar o layout responsivo em desktop e mobile e preservar intactas todas as rotas e funcionalidades existentes do aplicativo.

### Key Entities

- **Configuração de Análise do Período**: Conjunto de filtros e parâmetros ajustados em tela pelo treinador (período inicial/final, métrica de volume, janelas aguda/crônica, método de média, crônica desacoplada, fórmula de 1RM, metas semanais e modo de adaptação de Prilepin).
- **Série Temporal Diária e Semanal do Aluno**: Consolidação cronológica contínua (com dias sem treino preenchidos com zero) derivada das sessões reais do aluno no intervalo, contendo volume, médias móveis, ACWR e volume por grupamento.
- **Perfil de Força e Prilepin por Exercício**: Registro consolidado por exercício com estimativa semanal de 1RM, progresso percentual, participação percentual no volume total e classificação na faixa ótima de repetições.
- **Telemetria Real da Sessão**: Metadados opcionais de duração real da sessão, frequência cardíaca média, frequência cardíaca máxima e quantidade de leituras extraídos das observações quando disponíveis.
- **Relatório de Auditoria do Período**: Resultado da reconciliação em três caminhos e lista de verificações de consistência dos dados do período.
- **Pacote de Extração e Parser do Período**: Representação textual formatada para o Parser Inteligente de Treinos, resumo analítico em texto e planilha tabular por série gerados exclusivamente para o intervalo escolhido.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% dos treinos já registrados para qualquer aluno permanecem inalterados e os totais de tonelagem, séries e repetições apresentam diferença inferior a `0,01` entre os cálculos série a série, diário e semanal na auditoria do período.
- **SC-002**: Alterar o período ou qualquer controle analítico recalcula todos os cartões, gráficos, auditoria e prévia do Parser em menos de 1 segundo para históricos de até 200 sessões do aluno.
- **SC-003**: O professor consegue definir um período, gerar o texto do Parser correspondente e copiá-lo ou enviá-lo para a tela do Parser em menos de 30 segundos, produzindo entrada válida que preserva 100% dos exercícios, séries, repetições e cargas das sessões selecionadas.
- **SC-004**: A exportação tabular do período inclui 100% das séries registradas dentro das datas selecionadas e 0 séries fora do intervalo definido.
- **SC-005**: 0 valores inválidos (`NaN`, infinito ou frequências cardíacas fictícias) são exibidos para alunos sem treinos, com janela crônica incompleta ou com sessões históricas sem monitoramento cardíaco.
- **SC-006**: 100% dos fluxos já existentes no sistema (`Relatório Mensal`, `Novo Treino`, `Repetir`, `Sessão de Treino`, `Parser de Treinos`, `Histórico`, `Relatórios` e `Dashboard`) continuam funcionando sem regressões.

## Assumptions

- Todos os cálculos analíticos operam em modo somente leitura sobre a estrutura de treinos já persistida para o aluno (sessões, exercícios, séries com repetições simples ou unilaterais como `10/10`, peso e observações), sem exigir alteração destrutiva de schema nem migração que apague ou altere treinos históricos.
- Como os treinos existentes não possuem coluna dedicada de grupamento muscular ou percepção subjetiva de esforço (PSE) obrigatória, a categorização muscular será derivada de forma determinística pelo nome do exercício com fallback para `"Outros / Geral"`, mantendo visibilidade de foco pelo campo de tipo/foco do treino sem exigir preenchimento manual retroativo.
- Recursos do painel de referência que dependem de dados inexistentes nos registros antigos (como PSE por série, série indireta personalizada por exercício no banco ou frequência cardíaca detalhada por exercício) não serão simulados com valores inventados; telemetria real de duração e frequência cardíaca será aproveitada automaticamente sempre que existir nas observações gravadas pela Sessão de Treino ao vivo.
- Ações destrutivas ou sintéticas presentes no protótipo de referência (como gerar histórico aleatório fictício, restaurar dados de demonstração ou importar arquivo que sobrescreva o histórico real do aluno) ficam de fora desta funcionalidade para preservar a integridade dos dados reais de produção.
- A paleta, tipografia e componentes seguem a identidade visual atual do aplicativo em tema escuro responsivo, incorporando a clareza analítica e organização em abas/seções inspirada no painel de referência.
