# Feature Specification: Ciclo 1 — Ganhos Rápidos Operacionais sem Alterar o Banco

**Feature Branch**: `012-cycle1-operational-quick-wins`

**Created**: 2026-12-22

**Status**: Draft

**Input**: User description: "vamos começar pelo Ciclo 1 — Ganhos rápidos sem mexer no banco (M1 + M2 + M4 + F7): Filtros/busca/drawer no Histórico (M1), comparativo da última sessão + PSE na Sessão ao Vivo (M2), Relatório Mensal com seletor de mês + PRs + impressão/PDF (M4) e envio rápido via wa.me (F7). e seguir a ordem por ciclos"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Histórico Filtrável, Inspecionável e Acionável (Priority: P1)

Como professor, quero filtrar e pesquisar meus treinos registrados por aluno, período, tipo de treino ou texto livre, visualizar os detalhes completos de uma sessão em um painel lateral sem sair da lista e, se quiser, carregá-la diretamente na Sessão ao Vivo para aplicar novamente com o aluno.

**Why this priority**: O Histórico é a principal consulta diária depois do Dashboard e do Parser. Sem busca, filtro por período/tipo e visualização rápida dos exercícios, o professor perde tempo abrindo o editor de treino toda vez que quer conferir cargas passadas ou repetir uma aula ao vivo.

**Independent Test**: Acessar o Histórico com múltiplos alunos e sessões de datas e tipos variados, aplicar filtros combinados (texto, aluno, período e tipo), conferir que os cartões de resumo refletem exatamente o subconjunto filtrado, abrir o painel lateral de uma sessão e acionar "Carregar na Sessão ao Vivo" verificando que aluno e roteiro chegam preenchidos.

**Acceptance Scenarios**:

1. **Given** existem treinos registrados de vários alunos, datas e tipos, **When** o professor digita um termo na busca textual (nome de exercício, tipo de treino, observação ou nome do aluno), **Then** a lista exibe apenas os treinos correspondentes e os indicadores de resumo (total de treinos, volume total e exercícios distintos) são recalculados para o resultado filtrado.
2. **Given** o professor aplica filtros combinados de aluno, período predefinido (últimos 7 dias, 30 dias, 90 dias, todo o histórico ou intervalo personalizado) e tipo de treino, **When** clica em "Limpar filtros", **Then** todos os filtros retornam ao estado inicial exibindo novamente o histórico completo.
3. **Given** o professor encontra um treino na lista do Histórico, **When** clica para ver os detalhes da sessão, **Then** um painel lateral exibe exercícios, séries, repetições, cargas, volume, duração e frequência cardíaca (quando registrados), percepção de esforço (quando registrada) e observações, sem sair da página do Histórico.
4. **Given** o painel lateral ou card de um treino está visível, **When** o professor seleciona "Carregar na Sessão ao Vivo", **Then** o sistema abre a Sessão ao Vivo já preenchida com o aluno, o tipo de treino e o roteiro daquela sessão na data de hoje, pronto para execução e ajuste em tempo real.

---

### User Story 2 - Sessão ao Vivo com Comparativo Anterior, Ajuste Rápido e PSE (Priority: P1)

Como professor conduzindo uma aula na Sessão ao Vivo, quero ver o que o aluno executou na última vez em cada exercício, ajustar rapidamente carga e repetições por série sem reescrever o texto inteiro e registrar opcionalmente a percepção subjetiva de esforço (PSE) da sessão ao finalizar.

**Why this priority**: Durante o atendimento presencial, velocidade e referência histórica imediata determinam a progressão de carga com segurança. O registro de PSE fecha o ciclo de monitoramento sem exigir nenhuma mudança estrutural no armazenamento atual.

**Independent Test**: Abrir a Sessão ao Vivo, selecionar um aluno que já possua treinos anteriores, inserir ou carregar exercícios em comum, verificar que a referência da última execução aparece ao lado de cada exercício, ajustar carga/repetições pelos botões rápidos conferindo o recálculo instantâneo do volume e do roteiro, definir uma PSE entre 1 e 10, salvar a sessão e confirmar que a PSE aparece nas observações do treino no Histórico e no detalhe do aluno.

**Acceptance Scenarios**:

1. **Given** um aluno com histórico registrado está selecionado na Sessão ao Vivo, **When** o roteiro contém um exercício executado anteriormente (mesmo com diferenças de maiúsculas, minúsculas ou acentuação), **Then** o sistema exibe junto ao exercício a referência da sessão mais recente daquele aluno (data, séries, repetições e carga utilizada).
2. **Given** o roteiro possui séries reconhecidas na Sessão ao Vivo, **When** o professor utiliza os controles rápidos de incremento ou decremento de carga ou repetições em uma série, **Then** o valor da série, o volume total da sessão e o texto estruturado do roteiro são atualizados imediatamente e de forma sincronizada.
3. **Given** a sessão está em andamento, **When** o professor seleciona um nível de Percepção Subjetiva de Esforço (PSE de 1 a 10, acompanhado de descrição clara da intensidade), **Then** a escolha permanece preservada caso a página seja recarregada durante a aula (no rascunho da sessão) e é gravada automaticamente nas observações do treino ao salvar.
4. **Given** uma sessão foi salva com PSE registrada, **When** o professor abre o detalhe dessa sessão no Histórico ou no perfil do aluno, **Then** a PSE aparece claramente identificada junto aos demais dados de acompanhamento da aula.

---

### User Story 3 - Relatórios Mensais Completos com Seletor de Mês, PRs e Exportação (Priority: P2)

Como professor, quero gerar o Relatório Mensal do aluno para qualquer mês (não apenas o mês atual), destacando recordes pessoais (PRs), frequência e distribuição de treinos, além de poder filtrar os Relatórios Gerais por aluno e exportar os resultados em planilha e em versão limpa para impressão ou PDF.

**Why this priority**: Professores precisam prestar contas da evolução ao final de cada mês ou fechamento de ciclo, inclusive olhando meses anteriores. Exportação em impressão/PDF e planilha torna o produto utilizável em reuniões e fechamentos comerciais.

**Independent Test**: Abrir o Relatório Mensal de um aluno com treinos em múltiplos meses, alternar entre o mês atual e meses anteriores, verificar a atualização de totais, frequência, distribuição por tipo e PRs do mês, acionar a impressão/PDF e verificar que a visualização gerada é limpa; em seguida, acessar Relatórios Gerais, filtrar por um aluno específico e exportar a planilha (CSV) e a versão imprimível/PDF.

**Acceptance Scenarios**:

1. **Given** um aluno possui treinos distribuídos em diferentes meses, **When** o professor abre o Relatório Mensal e escolhe um mês/ano diferente do atual, **Then** todos os indicadores (total de sessões, volume total, média por sessão, frequência semanal média, distribuição por tipo de treino e PRs alcançados no mês) são recalculados exclusivamente para o mês escolhido.
2. **Given** no mês selecionado o aluno superou sua maior carga ou seu maior 1RM estimado histórico em algum exercício (considerando o histórico até o final do mês selecionado), **When** o Relatório Mensal é exibido, **Then** esses exercícios aparecem na seção de Recordes Pessoais (PRs) com data, marca anterior e nova marca alcançada.
3. **Given** o Relatório Mensal está aberto para um mês com dados, **When** o professor aciona "Imprimir / Salvar PDF", **Then** é apresentada uma visualização limpa de impressão contendo apenas os dados do relatório do aluno (sem menus laterais, barras de navegação ou botões de ação), pronta para imprimir ou salvar como PDF.
4. **Given** o professor está na página de Relatórios de Performance gerais, **When** seleciona um aluno específico combinado ao período desejado, **Then** todos os indicadores, gráficos e rankings refletem exclusivamente esse recorte, permitindo exportar a lista de sessões/resumo em planilha (CSV) compatível com aplicativos em português e abrir versão imprimível/PDF.

---

### User Story 4 - Compartilhamento Rápido via WhatsApp sem Servidor Externo (Priority: P2)

Como professor, quero enviar o resumo do treino ou do relatório mensal diretamente pelo WhatsApp a partir de um botão nativo "Abrir no WhatsApp", mesmo sem possuir nenhum servidor externo de automação configurado.

**Why this priority**: Hoje o envio direto depende de uma integração externa opcional que nem todos os professores configuram. Um fluxo direto de abertura de conversa com mensagem pré-preenchida faz o compartilhamento funcionar imediatamente para 100% da base.

**Independent Test**: Sem nenhuma integração externa de WhatsApp configurada, abrir o Parser de Treinos, o Relatório Mensal do Aluno e o painel de detalhe de uma sessão; clicar em "Abrir no WhatsApp" para um aluno com WhatsApp/telefone cadastrado e para um aluno sem telefone cadastrado, verificando o número priorizado, a formatação brasileira dos números e a mensagem pré-preenchida.

**Acceptance Scenarios**:

1. **Given** o professor está no Parser de Treinos (com treino reconhecido), no Relatório Mensal do Aluno ou no painel lateral de detalhe de um treino, **When** visualiza a opção "Abrir no WhatsApp", **Then** o botão fica disponível independentemente da configuração do servidor externo opcional.
2. **Given** o aluno possui número de WhatsApp e/ou telefone cadastrado, **When** o professor aciona "Abrir no WhatsApp", **Then** o sistema prioriza o número de WhatsApp (usando o telefone apenas como alternativa quando não houver WhatsApp), exibe claramente o número de destino e abre a conversa com o resumo formatado em português e numeração brasileira (separador de milhar com ponto e decimal com vírgula).
3. **Given** o aluno não possui nenhum número de WhatsApp ou telefone cadastrado, **When** o professor aciona "Abrir no WhatsApp", **Then** o sistema informa claramente que não há número vinculado, permite copiar o texto se desejar e abre o WhatsApp com a mensagem pré-preenchida para escolha manual do contato.
4. **Given** o servidor externo opcional de envio de imagem está configurado, **When** o professor utiliza o Parser de Treinos, **Then** tanto a opção existente de envio de cartão em imagem quanto a nova opção "Abrir no WhatsApp" (texto rápido) permanecem disponíveis sem interferir uma na outra.

---

### Edge Cases

- **Histórico sem resultados para os filtros combinados**: exibir estado vazio amigável informando que nenhum treino atende aos critérios, com botão direto para limpar filtros; cartões de resumo mostram `0`.
- **Intervalo personalizado com data inicial maior que a data final**: impedir filtragem inválida ou alertar o professor claramente para corrigir as datas.
- **Aluno sem histórico anterior para determinado exercício na Sessão ao Vivo**: exibir discretamente "Sem registro anterior" (ou omitir badge de comparação com mensagem limpa) sem bloquear o preenchimento ou o ajuste rápido das séries.
- **Ajuste rápido tentando reduzir carga ou repetições abaixo de zero**: manter limite mínimo seguro (carga >= 0 kg; repetições >= 1) evitando valores negativos ou inválidos.
- **Remoção ou edição de PSE no rascunho da Sessão ao Vivo**: permitir limpar a PSE selecionada (deixar sem registro) e salvar normalmente sem texto residual nas observações.
- **Treinos sem carga externa (peso corporal ou repetições zeradas)**: não classificar valores zerados ou inválidos como recordes pessoais (PRs) de carga ou 1RM estimado.
- **Mês selecionado no Relatório Mensal sem nenhum treino**: exibir estado informativo com botão de atalho para voltar ao mês atual ou escolher outro mês; desabilitar ações de cópia/envio sem conteúdo útil ou avisar o professor.
- **Exportação de planilha com caracteres especiais, vírgulas ou quebras de linha em observações/nomes**: preservar integralmente cada campo sem deslocar colunas nem quebrar linhas ao abrir em aplicativos de planilha.
- **Telefones em formatos variados (com máscara, DDD ou já contendo DDI brasileiro)**: normalizar dígitos antes de abrir o WhatsApp, evitando duplicar o código do país.
- **Preservação de dados existentes**: nenhum recurso deste ciclo pode alterar, apagar ou exigir migração dos alunos, treinos, exercícios ou configurações já salvos.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema DEVE disponibilizar no Histórico de Treinos uma busca textual que filtre simultaneamente por nome do aluno, tipo de treino, nomes dos exercícios e observações, sem diferenciar maiúsculas, minúsculas ou acentuação.
- **FR-002**: O sistema DEVE disponibilizar no Histórico de Treinos filtros combináveis por aluno, período (últimos 7 dias, últimos 30 dias, últimos 90 dias, todo o histórico e intervalo personalizado com data inicial e final) e tipo de treino, com opção de limpar todos os filtros de uma só vez.
- **FR-003**: Os cartões de resumo do Histórico de Treinos DEVEM recalcular em tempo real para refletir exclusivamente o conjunto de treinos exibido pelos filtros ativos.
- **FR-004**: O sistema DEVE permitir abrir um painel lateral de detalhes de qualquer treino a partir do Histórico exibindo exercícios, séries, repetições, carga, volume, data, duração, frequência cardíaca, PSE (quando registrados) e observações, sem sair da página.
- **FR-005**: O sistema DEVE oferecer a ação "Carregar na Sessão ao Vivo" para qualquer treino no Histórico (no card e no painel lateral), abrindo a Sessão ao Vivo preenchida com o aluno, tipo de treino e roteiro do treino selecionado para a data atual.
- **FR-006**: Na Sessão ao Vivo, ao selecionar um aluno e possuir exercícios válidos no roteiro, o sistema DEVE exibir para cada exercício a referência da execução mais recente registrada para aquele mesmo aluno (data, séries, repetições e carga), comparando nomes de exercício sem diferenciar maiúsculas, minúsculas ou acentuação.
- **FR-007**: Na Sessão ao Vivo, o sistema DEVE fornecer controles rápidos por série para incrementar e decrementar carga e repetições, sincronizando instantaneamente o roteiro textual, os totais de séries/repetições/volume e o rascunho da sessão sem exigir edição manual do texto.
- **FR-008**: Na Sessão ao Vivo, o sistema DEVE oferecer um seletor opcional de Percepção Subjetiva de Esforço (PSE de 1 a 10 com rótulos descritivos e opção de limpar), persistido no rascunho da aula, gravado nas observações ao salvar o treino e exibido como dado estruturado de telemetria no painel lateral de detalhe da sessão e no Histórico, sem alterar o esquema do banco de dados.
- **FR-009**: O Relatório Mensal do Aluno DEVE permitir selecionar qualquer mês e ano (iniciando no mês atual) e exibir: total de sessões, volume total, média por sessão, frequência semanal média, distribuição por tipo de treino e lista de Recordes Pessoais (PRs — maior carga executada ou maior 1RM estimado) conquistados naquele mês.
- **FR-010**: Os Recordes Pessoais (PRs) de um mês DEVEM comparar cada exercício executado no mês selecionado contra o histórico anterior do aluno até o início daquele mês, exigindo pelo menos um registro prévio ou distinguindo claramente entre "Novo recorde" e "Primeiro registro" sem confundir ausência de histórico com superação de carga.
- **FR-011**: O Relatório Mensal do Aluno DEVE oferecer uma visualização limpa de impressão/PDF que oculte navegação lateral e controles interativos, mantendo cabeçalho do aluno, mês de referência, indicadores, distribuição e PRs legíveis em papel A4/PDF.
- **FR-012**: A tela de Relatórios de Performance gerais DEVE incluir filtro opcional por aluno combinável com o período existente, recalculando todos os indicadores, gráfico semanal e listas com base nesse recorte.
- **FR-013**: A tela de Relatórios de Performance gerais DEVE disponibilizar exportação em planilha (CSV) com formatação compatível com aplicativos de planilha em português e uma ação de impressão/PDF limpa do relatório filtrado.
- **FR-014**: O sistema DEVE disponibilizar a ação "Abrir no WhatsApp" com mensagem pré-preenchida em português (usando formatação numérica brasileira) no Parser de Treinos, no Relatório Mensal do Aluno e no painel lateral de detalhe da sessão, funcionando integralmente sem exigir servidor externo configurado.
- **FR-015**: Ao abrir o WhatsApp, o sistema DEVE priorizar o campo de WhatsApp do aluno com fallback para o telefone cadastrado, normalizar o número brasileiro sem duplicar DDI, exibir o número de destino ao professor antes/junto do acionamento e, quando não houver telefone cadastrado, abrir o WhatsApp com a mensagem pronta para escolha manual do contato informando o motivo ao professor.
- **FR-016**: A funcionalidade existente de envio de cartão de treino em imagem via servidor externo opcional DEVE continuar intacta e coexistir com a opção "Abrir no WhatsApp".
- **FR-017**: Todas as funcionalidades deste ciclo DEVEM operar exclusivamente sobre as estruturas de dados já existentes, preservando integralmente todos os alunos, treinos e configurações já registrados, sem exigir nenhuma migração de banco de dados.

### Key Entities *(include if feature involves data)*

- **Sessão de Treino (Workout)**: Registro histórico de uma aula vinculada a um aluno, contendo data, tipo de treino, exercícios, séries, repetições, cargas, volume total e observações (nas quais duração, frequência cardíaca e PSE são registradas em formato legível e recuperável).
- **Referência de Execução Anterior**: Resumo da última ocorrência de um exercício específico no histórico do mesmo aluno, exibido durante a Sessão ao Vivo para orientar progressão de carga.
- **Registro de PSE (Percepção Subjetiva de Esforço)**: Valor inteiro opcional de 1 a 10 com rótulo descritivo da intensidade percebida da sessão.
- **Recorde Pessoal (PR)**: Marco histórico de desempenho por exercício para um aluno em um mês específico (maior carga registrada ou maior 1RM estimado), comparado ao histórico anterior ao período.
- **Resumo de Compartilhamento WhatsApp**: Mensagem textual formatada em português com formatação numérica brasileira pronta para envio direto ao contato do aluno ou escolha manual.
- **Relatório Filtrado / Exportável**: Visão consolidada por mês (no perfil do aluno) ou por período e aluno (em Relatórios Gerais), pronta para leitura, cópia, planilha ou impressão/PDF.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Professores conseguem localizar qualquer treino específico no Histórico usando busca ou filtros combinados e inspecionar seus exercícios em menos de 10 segundos sem sair da página.
- **SC-002**: Durante a Sessão ao Vivo, 100% dos exercícios com histórico prévio do aluno exibem a referência da última sessão e permitem ajuste rápido de carga/repetições com recálculo imediato do volume e do roteiro, sem exigir reescrita manual do texto.
- **SC-003**: Quando selecionada na Sessão ao Vivo, a PSE (1–10) é preservada em 100% dos recarregamentos de rascunho da aula e recuperada corretamente após salvar no detalhe da sessão.
- **SC-004**: O Relatório Mensal do Aluno permite alternar entre qualquer mês com histórico e gerar uma impressão/PDF limpa em até 2 cliques, sem elementos de navegação da interface na saída impressa.
- **SC-005**: A ação "Abrir no WhatsApp" funciona imediatamente para 100% dos professores (com ou sem servidor externo configurado), produzindo mensagem formatada no padrão brasileiro e priorizando corretamente o WhatsApp sobre o telefone.
- **SC-006**: Zero alterações no esquema do banco de dados e 100% de preservação dos alunos e treinos previamente registrados após a entrega do Ciclo 1.

## Assumptions

- Todos os indicadores deste ciclo (filtros, busca, comparativo anterior, PSE em observações, PRs mensais e exportações) são derivados dos dados já armazenados por usuário autenticado, respeitando o isolamento existente entre contas.
- A escala de PSE adotada é a escala padrão de 1 a 10 (Borg adaptada CR-10), amplamente conhecida por profissionais de educação física no Brasil.
- O ajuste rápido de carga na Sessão ao Vivo usa passo padrão prático (ex.: 2 kg ou 2,5 kg / 5 kg configurável ou consistente por toque, com opção de incremento/decremento simples de 1 repetição) e respeita arredondamento e formatação brasileira na exibição.
- A comparação de nomes de exercício entre a sessão atual e o histórico anterior usa normalização básica (sem diferenciar maiúsculas, minúsculas, espaços extras ou acentuação). A padronização completa por catálogo e aliases permanece planejada para o Ciclo 2.
- A impressão/PDF utiliza o recurso nativo de impressão do navegador com layout otimizado para folha limpa, evitando novas dependências pesadas no aplicativo.
- A opção "Abrir no WhatsApp" usa link universal de conversa com texto pré-preenchido (compatível com desktop e mobile), sem armazenar nem trafegar dados por servidores de terceiros além do próprio WhatsApp acionado pelo professor.
- Os ciclos seguintes (Ciclo 2: Templates/Fichas A-B-C, Catálogo de Exercícios e Perfil do Personal; Ciclo 3: Avaliação Física, Agenda/Presença, Financeiro e Portal do Aluno) serão especificados separadamente em suas respectivas etapas após a conclusão deste Ciclo 1.
