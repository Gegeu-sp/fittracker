# Feature Specification: Dashboard Operacional Comercial e Consistência Funcional do Aplicativo

**Feature Branch**: `[006-commercial-dashboard-and-app-consistency]`

**Created**: 2026-12-16

**Status**: Draft

**Input**: User description: "o dash mesmo com os seus erros apontado Corrigir Dashboard & useMetrics.ts: alinhar janela de datas entre gráfico e KPI (ex.: 'Últimos 7 dias' em ambos OU 'Semana atual' em ambos), renomear/corrigir 'Progresso Semanal' vs 'Progresso Mensal', exibir Ativos / Pausados / Inativos corretamente, corrigir formatação 0k, remover avgWorkoutDuration = 65 simulado e tornar Atividades Recentes clicáveis. nao gostei muito pq nao preciso saber o valume total de todos os alunos, ou progressão mensal de todos alunos. quero que tenha informações importantes para um dash que de fato seja util, pensando nele comercial para outros professores"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Dashboard Operacional Comercial para Personal Trainers (Priority: P1) 🎯 MVP

Ao acessar o painel inicial, o personal trainer visualiza imediatamente o panorama operacional real da sua carteira de alunos sem métricas genéricas de vaidade (como soma de carga em quilogramas entre alunos diferentes ou progresso mensal distorcido): saudação personalizada com a data atual e atalhos rápidos (`Sessão ao Vivo`, `Registrar Treino`, `Novo Aluno` abrindo o formulário de cadastro), cartões com carteira real (`Ativos`, `Pausados` e `Inativos` separados corretamente), volume de aulas nos últimos 7 dias com comparativo real contra os 7 dias anteriores, taxa de adesão da carteira ativa nos últimos 7 dias, **Radar de Atenção** priorizando alunos ativos em risco de abandono (sem treino há 7 dias ou mais) ou com pico/queda individual de carga, acompanhamento individual resumido por aluno, gráfico de ritmo diário de aulas realizadas (com lista de alunos atendidos por dia) e lista clicável das últimas sessões levando diretamente à ficha do aluno. Os números resumidos na barra lateral acompanham exatamente os mesmos valores do painel inicial.

**Why this priority**: O painel inicial é a primeira tela após o login e define a utilidade comercial do aplicativo no atendimento diário de alunos reais por professores diferentes.

**Independent Test**: Abrir o painel principal com alunos em diferentes status (`ativo`, `pausado`, `inativo`) e treinos distribuídos nos últimos 28 dias, confirmar separação exata dos status, alinhamento entre o KPI de aulas nos últimos 7 dias e os 7 últimos dias do gráfico de ritmo de aulas, funcionamento do Radar de Atenção para alunos sem treino há 7+ dias ou em risco individual de sobrecarga, e navegação direta ao clicar em um aluno ou sessão recente.

**Acceptance Scenarios**:

1. **Given** que existem alunos cadastrados nos status `Ativo`, `Pausado` e `Inativo`, **When** o professor acessa o painel inicial e observa a barra lateral, **Then** os quantitativos exibem cada status separadamente sem somar pausados como inativos, e sem exibir soma agregada de quilogramas entre alunos diferentes nem duração simulada.
2. **Given** que existem treinos salvos nos últimos 14 dias, **When** o professor compara o cartão de aulas realizadas nos últimos 7 dias com o gráfico de ritmo diário de aulas, **Then** ambos usam exatamente a mesma contagem e janela de datas locais, exibindo no tooltip quantas sessões ocorreram e os nomes dos alunos que treinaram no dia.
3. **Given** que um aluno ativo está há 7 ou mais dias sem treinar, ou apresenta pico individual elevado ou queda acentuada de carga nas últimas semanas, **When** o painel inicial é carregado, **Then** o Radar de Atenção destaca esse aluno com motivo claro e ação rápida para abrir sua ficha ou iniciar sessão ao vivo.

---

### User Story 2 - Correção da Gestão de Alunos, Edição e Experiência Mobile (Priority: P2)

Ao acessar a tela de Alunos, o personal trainer consegue cadastrar, filtrar por status (`Todos`, `Ativo`, `Pausado`, `Inativo`), buscar por nome ou e-mail e **editar qualquer aluno existente** com todos os campos atuais (incluindo o status correto) devidamente preenchidos no formulário, além de acessar facilmente o menu de ações (Editar, Ver Detalhes, Excluir) também em telas de celular e tablet sem depender de passar o mouse. Ao acionar `"Novo Aluno"` pelo painel inicial, a tela de Alunos abre automaticamente o formulário de cadastro pronto para preenchimento.

**Why this priority**: Atualmente a edição de aluno pode abrir vazia ou com valores de outro aluno, e o menu de ações do cartão fica invisível em dispositivos móveis.

**Independent Test**: Abrir a lista de alunos, clicar para editar o Aluno A (status Pausado), fechar e clicar para editar o Aluno B (status Ativo), confirmar que todos os campos correspondem exatamente a cada aluno; testar os filtros por status e confirmar em tela estreita (mobile) que o menu de ações permanece visível e utilizável.

**Acceptance Scenarios**:

1. **Given** que o professor seleciona um aluno já cadastrado para edição e depois edita outro aluno diferente, **When** o formulário abre para cada um, **Then** todos os campos (nome, e-mail, contatos, status, foto e objetivo) refletem exatamente os dados atuais do aluno selecionado.
2. **Given** que o professor utiliza o sistema em um smartphone ou tablet sem mouse, **When** visualiza os cartões de alunos, **Then** o botão de ações (`Editar`, `Ver Detalhes`, `Excluir`) permanece visível e tocável, junto aos filtros por status.
3. **Given** que o professor clica no atalho `"Novo Aluno"` no painel inicial, **When** é direcionado para a área de alunos, **Then** o formulário de novo cadastro já aparece aberto e pronto para uso.

---

### User Story 3 - Consistência Total em Histórico, Relatórios, Sessão ao Vivo e Parser (Priority: P3)

Ao navegar por Histórico, Relatórios, Sessão ao Vivo, Parser e Ficha do Aluno, todas as métricas e ações seguem o mesmo padrão de verdade e fuso horário local: no Histórico, a contagem de exercícios distintos é real e os três cartões de resumo respondem ao aluno filtrado (com botão rápido de repetir treino e acesso à ficha do aluno); em Relatórios, o aviso de seção em desenvolvimento é substituído por um gráfico real de tendência semanal de aulas, com filtro de datas no fuso horário local, contagem honesta de alunos que treinaram no período e agrupamento normalizado de exercícios populares; na Sessão ao Vivo, o aluno pode vir pré-selecionado da ficha/dashboard e, após salvar uma aula, o cronômetro, descanso e leituras de frequência cardíaca são zerados automaticamente para não misturar com o próximo aluno; e na Ficha/Parser, datas padrão respeitam o dia local mesmo após 21h e anotações anteriores são preservadas na edição.

**Why this priority**: Elimina divergências numéricas visíveis entre abas, remove um placeholder inacabado em produção e evita contaminação de tempo/BPM entre atendimentos consecutivos.

**Independent Test**: Filtrar um aluno específico no Histórico e conferir se os cartões mudam e contam nomes distintos de exercícios; abrir Relatórios confirmando gráfico real de tendência semanal e exclusão de alunos sem treino no ranking de mais ativos; salvar uma sessão ao vivo e confirmar zeramento automático de cronômetro e BPM; repetir um treino após as 21h verificando data de hoje local.

**Acceptance Scenarios**:

1. **Given** que o professor seleciona um aluno no Histórico de Treinos, **When** observa os três cartões do topo, **Then** os valores de treinos, volume e exercícios distintos refletem apenas os treinos exibidos daquele aluno, sem contar exercícios repetidos como únicos.
2. **Given** que o professor abre Relatórios e escolhe um período de análise, **When** a tela é renderizada, **Then** exibe gráfico funcional de aulas por semana (sem avisos de "em desenvolvimento"), rotula corretamente quantos alunos treinaram no período e lista apenas alunos com ao menos uma sessão registrada.
3. **Given** que o professor concluiu e salvou uma Sessão de Treino ao Vivo para um aluno, **When** o salvamento é confirmado, **Then** cronômetro da sessão, descanso e histórico de batimentos cardíacos são reiniciados para evitar mistura com o próximo atendimento, mantendo a opção de pré-selecionar o aluno ao iniciar a sessão pela ficha ou dashboard.

---

### User Story 4 - Sincronização Instantânea entre Abas e Blindagem de Produção (Priority: P4)

Ao criar, editar ou excluir um aluno ou treino em qualquer aba, todas as demais telas (Dashboard, Barra Lateral, Lista de Alunos, Ficha do Aluno, Histórico e Relatórios) passam a refletir a mudança imediatamente sem precisar recarregar a página. Além disso, oscilações momentâneas de rede não escondem dados já válidos como listas vazias silenciosas, ferramentas exclusivas de desenvolvimento ficam ocultas no ambiente de produção e a tela de Configurações exibe o status claro da integração WhatsApp sem credenciais fixas nem tentativas falhas contra servidor local em produção.

**Why this priority**: Garante experiência confiável multi-abas sem dados fantasmas/atrasados e fecha pendências críticas de segurança e maturidade comercial antes do lançamento.

**Independent Test**: Cadastrar um aluno em Alunos e imediatamente abrir o Dashboard confirmando contagem atualizada; editar/excluir um treino e abrir imediatamente a Ficha do Aluno verificando atualização instantânea; confirmar em build de produção que rota de desenvolvimento não está exposta e Configurações informa claramente quando a integração WhatsApp precisa ser configurada em ambiente externo.

**Acceptance Scenarios**:

1. **Given** que um aluno ou treino acaba de ser criado, atualizado ou removido em qualquer tela, **When** o usuário navega para o Dashboard, Ficha do Aluno, Histórico ou Relatórios, **Then** os dados e gráficos exibem o estado atualizado na hora sem aguardar expiração de cache ou recarregar o navegador.
2. **Given** que o aplicativo está rodando em ambiente de produção, **When** um usuário tenta acessar ferramentas internas de teste de desenvolvimento ou abre Configurações sem integração WhatsApp configurada, **Then** a rota interna não está disponível em produção e a tela de Configurações informa de forma clara o estado de configuração sem expor chaves fixas.
3. **Given** que ocorre uma falha passageira de rede ao checar conectividade enquanto existem dados carregados, **When** o sistema exibe o aviso de conexão, **Then** o professor não perde imediatamente a visibilidade dos dados em cache enquanto estiver online novamente.

---

### Edge Cases

- Conta recém-criada com **0 alunos** ou alunos cadastrados com **0 treinos**: o Dashboard e Relatórios devem exibir estados vazios orientativos (sem divisões por zero, `NaN`, `Infinity` ou `0k` enganoso).
- Todos os alunos marcados como **Pausado** ou **Inativo**: taxa de adesão da carteira ativa deve assumir `0%` com explicação clara em vez de divisão por zero.
- Aluno com menos de 28 dias de histórico no Radar de Atenção: alertas de ACWR só devem aparecer quando o aluno já tiver janela crônica aquecida (sem falsos alertas em alunos novos); alertas de inatividade aplicam-se normalmente a alunos ativos sem sessão há 7+ dias ou sem nenhuma sessão.
- Treinos registrados após as **21h no horário de Brasília (UTC-3)**: repetição de treino, sessão ao vivo, filtro de 7 dias e filtro de Relatórios devem permanecer no dia local correto sem pular para o dia seguinte.
- Mesmos exercícios salvos com variações de capitalização ou espaços extras (ex.: `"Supino Reto"` vs `"supino reto "`): devem ser consolidados no ranking de exercícios populares em Relatórios e na contagem de exercícios distintos no Histórico.
- Professor clicando em `"Editar"` sucessivamente em dois alunos distintos sem recarregar a página: o formulário deve sempre carregar o aluno clicado, nunca o anterior.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O painel inicial DEVE substituir métricas globais entre alunos diferentes (soma de volume total em quilogramas entre carteiras e "Progresso Mensal" genérico) e frases motivacionais aleatórias por indicadores operacionais úteis ao trabalho comercial do personal trainer: saudação personalizada com data atual, **Carteira Ativa** (Ativos, Pausados e Inativos separados), **Aulas nos Últimos 7 Dias** (com comparativo vs 7 dias anteriores), **Adesão da Carteira Ativa (7 dias)** e **Radar de Atenção**.
- **FR-002**: O cartão de **Aulas nos Últimos 7 Dias** e o gráfico de **Ritmo de Aulas** no painel inicial DEVEM compartilhar exatamente a mesma definição de datas locais e refletir a quantidade diária de sessões e os alunos atendidos por dia.
- **FR-003**: O **Radar de Atenção** DEVE identificar exclusivamente alunos com status **Ativo** que apresentem ausência de treino há **7 dias ou mais** (destacando nível de atenção crescente para **14 dias ou mais** ou nenhum treino registrado) ou alerta individual de carga elevada (`ACWR > 1,5`) ou baixa consistência (`ACWR < 0,8`), sempre com cálculo individual por aluno e ação rápida para abrir a ficha ou iniciar sessão.
- **FR-004**: O painel inicial DEVE exibir um resumo individual por aluno (último treino, frequência semanal nos últimos 28 dias, zona individual de carga e acessos diretos para ficha e sessão ao vivo) e uma lista de últimas sessões **clicáveis** exibindo apenas dados individuais daquela aula (incluindo duração real quando registrada, sem valores fictícios ou simulados).
- **FR-005**: Qualquer métrica simulada ou fixa hardcoded (como duração média fixa de sessão) DEVE ser removida de todo o aplicativo.
- **FR-006**: A barra lateral DEVE exibir os mesmos números operacionais do painel inicial (**Alunos Ativos**, **Aulas nos Últimos 7 Dias** e **Em Atenção**), mantendo consistência absoluta entre as telas.
- **FR-007**: A edição de alunos DEVE preencher corretamente todos os campos e o status do aluno selecionado toda vez que o formulário for aberto para edição, evitando reter valores vazios ou do aluno editado anteriormente.
- **FR-008**: A lista de alunos DEVE oferecer filtro rápido por status (`Todos`, `Ativo`, `Pausado`, `Inativo`), manter o menu de ações visível em dispositivos touch/mobile e abrir automaticamente o modal de cadastro quando acessada via atalho `"Novo Aluno"` do painel inicial.
- **FR-009**: O Histórico de Treinos DEVE calcular a contagem real de exercícios distintos (normalizando maiúsculas/espaços) e atualizar os três cartões de resumo conforme o aluno selecionado no filtro, além de oferecer ação rápida para repetir o treino e acesso à ficha do aluno.
- **FR-010**: A página de Relatórios DEVE substituir a seção inacabada ("em desenvolvimento") por um gráfico real de tendência semanal de sessões no período escolhido, filtrar datas no fuso horário local, rotular claramente quantos alunos treinaram no período (distinto de alunos ativos cadastrados), listar apenas alunos com ao menos um treino no ranking de mais ativos e consolidar exercícios populares ignorando diferenças de caixa/espaços.
- **FR-011**: A Sessão de Treino ao Vivo DEVE suportar pré-seleção de aluno vinda do painel inicial ou da ficha do aluno e reiniciar cronômetro geral, descanso e leituras de frequência cardíaca automaticamente após salvar uma sessão, evitando vazamento de telemetria para o atendimento seguinte.
- **FR-012**: A edição e reutilização ("Repetir") de treinos via Parser Inteligente ou Ficha do Aluno DEVEM utilizar a data local atual do usuário (sem deslocamento de fuso horário após 21h) e preservar eventuais observações/telemetria previamente registradas ao editar um treino existente.
- **FR-013**: Toda criação, edição ou exclusão de aluno ou treino DEVE atualizar automaticamente o cache compartilhado entre todas as telas (`Dashboard`, `Barra Lateral`, `Alunos`, `Ficha do Aluno`, `Histórico` e `Relatórios`) sem exigir recarregamento manual da página.
- **FR-014**: O monitoramento de conectividade NÃO DEVE ocultar listas já carregadas diante de uma falha pontual enquanto o dispositivo estiver online, recuperando o estado normal automaticamente assim que a conexão responder.
- **FR-015**: Ferramentas exclusivas de diagnóstico interno de desenvolvimento NÃO DEVEM ficar acessíveis em builds de produção.
- **FR-016**: A integração opcional de WhatsApp NÃO DEVE conter chaves secretas ou endereços locais fixos no código-fonte distribuído e DEVE informar claramente na tela de Configurações quando não estiver configurada para o ambiente atual, sem travar nenhuma outra funcionalidade do sistema.
- **FR-017**: Todas as correções e melhorias DEVEM preservar integralmente os registros já existentes de alunos e treinos no banco de dados, sem alterações destrutivas de estrutura nem perda de histórico.
- **FR-018**: Todo texto visível, alertas, datas (`dd/MM/yyyy`) e rótulos DEVEM permanecer em Português do Brasil (`pt-BR`).

### Key Entities

- **Panorama Operacional da Carteira**: Visão consolidada por professor contendo distribuição real de status (`ativo`, `pausado`, `inativo`), sessões dos últimos 7 dias vs 7 dias anteriores, adesão da carteira ativa, série diária de sessões dos últimos 14 dias, resumo individual por aluno e lista priorizada de alertas do Radar de Atenção.
- **Resumo Individual do Aluno no Painel**: Conjunto de indicadores isolados por aluno (`última sessão`, `dias sem treinar`, `frequência semanal em 28 dias` e `zona individual de carga`), sem misturar quilogramas ou séries de alunos distintos.
- **Resumo de Relatórios por Período**: Consolidação filtrada por intervalo local de dias contendo total de sessões, total de exercícios/séries, alunos que treinaram, média semanal de aulas, série semanal de sessões e rankings normalizados.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% dos números exibidos no Dashboard, na Barra Lateral, no Histórico e em Relatórios reconciliam exatamente entre si (zero discrepância de janelas de datas entre gráfico e KPI de 7 dias, zero status `Pausado` somado em `Inativos`, e zero métricas simuladas).
- **SC-002**: 100% dos alertas no Radar de Atenção correspondem a critérios auditáveis e verificados por testes automatizados (inatividade `>= 7` dias para ativos e zonas individuais de carga com aquecimento válido).
- **SC-003**: A edição consecutiva de diferentes alunos abre em 100% dos casos com os campos e status exatos do aluno selecionado, e o menu de ações dos cartões permanece acessível em telas a partir de 360 px de largura.
- **SC-004**: Após criar, editar ou excluir qualquer aluno ou treino, 100% das demais abas refletem a mudança imediatamente ao navegar, sem recarregar o navegador.
- **SC-005**: Nenhuma página exibe avisos de *"em desenvolvimento"*, rotas de diagnóstico interno em produção ou segredos fixos de API no código do cliente.
- **SC-006**: 100% dos treinos salvos, relatórios e fluxos existentes (Autenticação isolada, Sessão ao Vivo com Bluetooth, Parser, Extração por Período da Ficha do Aluno e Modo Claro/Escuro) continuam operando sem regressões e com toda a suíte de testes automatizados aprovada.
- **SC-007**: Ações realizadas após as 21h no horário de Brasília (UTC-3) registram e filtram sempre a data local correta (`dd/MM/yyyy` / `YYYY-MM-DD`).

## Assumptions

- Todas as melhorias operam sobre as tabelas e dados reais já existentes de alunos, treinos, exercícios e séries, sem necessidade de criar novas tabelas ou alterar políticas do banco.
- A contagem de frequência e alertas no Radar de Atenção considera o status de cadastro (`ativo` vs `pausado`/`inativo`), de modo que alunos deliberadamente pausados ou inativos não gerem falsos alarmes de abandono no painel diário.
- A integração de WhatsApp via Evolution API permanece opcional e desacoplada: quando variáveis de ambiente externas não estiverem definidas em produção, a tela de Configurações orienta o usuário de forma transparente mantendo todo o restante do sistema 100% funcional.
- O envio de notificações push/WhatsApp automático em massa não faz parte desta entrega; o Radar de Atenção fornece visibilidade e atalho rápido para ação do professor.
