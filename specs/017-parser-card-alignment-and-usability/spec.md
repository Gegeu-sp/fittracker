# Feature Specification: Alinhamento do Cartão Exportado do Parser e Pacote Completo de Usabilidade

**Feature Branch**: `017-parser-card-alignment-and-usability`

**Created**: 2026-12-30

**Status**: Draft

**Input**: User description: "/speckit-specify 2 Pacote Completo — Corrigir todo o alinhamento/justificação do cartão PNG do Parser (P1–P6) + U1 (rascunho no Parser + carregar Ficha Ativa/Modelo direto) + U2 (barra inferior mobile) + U3 (atalhos nos cards de Alunos) + U4 (limpar botão WhatsApp API não configurado) + U5 (exercício extra e troca de senha no App do Aluno) + U6 (recorrência semanal na Agenda) + U7 (passo de carga configurável na Sessão)."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Alinhamento, Justificação e Fidelidade do Cartão Exportado do Parser (Priority: P1) 🎯 MVP

Quando o personal gera e baixa a imagem de treino pelo Parser (Story/cartão compartilhável), todos os títulos, cabeçalhos, ícones, nomes de exercícios, colunas numéricas, cartões de resumo e rodapé devem aparecer perfeitamente alinhados, justificados e fiéis à pré-visualização, independentemente da quantidade de exercícios, do tamanho dos nomes ou da posição de rolagem da página.

**Why this priority**: É a correção visual explícita pedida pelo usuário e impacta diretamente a apresentação profissional dos treinos enviados aos alunos.

**Independent Test**: No Parser, carregar um treino com nomes longos (2+ linhas), séries variadas, exercícios unilaterais e volume acima de `10.000 kg` (com assinatura e frase configuradas no perfil profissional), abrir **Pré-visualizar** e baixar a imagem; confirmar que a imagem baixada corresponde fielmente à pré-visualização, sem deslocamento vertical de texto, sem quebra no meio de palavras, com colunas alinhadas sob os cabeçalhos e números em linha única.

**Acceptance Scenarios**:

1. **Given** um treino válido no Parser com 1 a 15+ exercícios, **When** a imagem é gerada e baixada, **Then** os valores de **Séries**, **Reps** e **Volume** ficam exatamente alinhados abaixo dos respectivos cabeçalhos, e o cabeçalho **Exercício** alinha-se ao início dos nomes dos exercícios.
2. **Given** um exercício com nome longo que ocupa 2 ou mais linhas, **When** o cartão é exibido ou baixado, **Then** as palavras quebram apenas entre palavras completas (nunca no meio de uma sílaba) e o ícone de confirmação permanece alinhado à primeira linha do texto.
3. **Given** um exercício com volume alto (ex.: `12.480` ou `8.712,5`), **When** o cartão é exibido em qualquer modo de densidade, **Then** o valor numérico permanece em uma única linha sem estourar nem comprimir a caixa de volume.
4. **Given** etiquetas, pílulas de tipo de treino, data e rodapé do cartão, **When** a imagem é gerada em qualquer tema, **Then** os ícones e textos ficam corretamente centralizados verticalmente sem deslocamento e sem sobreposição.
5. **Given** assinatura ou frase definidas no perfil profissional, **When** o personal abre o modal **Pré-visualizar** e depois baixa a imagem (mesmo com a página rolada), **Then** ambos exibem exatamente os mesmos textos, alinhamentos e blocos, sem cortes ou deslocamentos.

---

### User Story 2 - Produtividade no Parser e na Sessão ao Vivo (Priority: P1)

No dia a dia, o personal precisa não perder um treino digitado no Parser ao consultar outra aba, carregar rapidamente uma divisão da Ficha Ativa do aluno ou qualquer modelo da biblioteca sem sair do Parser ou da Sessão ao Vivo, ver apenas ações de envio que realmente estejam disponíveis e escolher o passo de incremento rápido de carga (`1`, `2`, `2,5` ou `5 kg`) durante a aula.

**Why this priority**: Elimina perdas acidentais de digitação, remove cliques desnecessários entre abas e reduz erros durante a prescrição e o atendimento ao vivo.

**Independent Test**: No Parser, digitar parte de um treino, navegar para outra aba e voltar (confirmando restauração automática); selecionar um aluno e usar o seletor **Carregar Modelo / Ficha Ativa**; confirmar ausência do botão de envio via servidor externo quando não configurado; e na Sessão ao Vivo alterar o passo de carga para `2,5 kg` ou `5 kg` verificando que os botões `- / +` aplicam o incremento escolhido.

**Acceptance Scenarios**:

1. **Given** o personal começou a digitar um novo treino no Parser, **When** ele navega para outra aba ou recarrega a página e retorna, **Then** o rascunho (aluno, data, tipo e texto) é restaurado automaticamente com aviso discreto e botão **Limpar rascunho** (sem interferir quando estiver editando um treino já salvo).
2. **Given** o personal está no Parser ou na Sessão ao Vivo, **When** ele aciona **Carregar Modelo / Ficha Ativa**, **Then** pode escolher qualquer divisão da ficha ativa do aluno selecionado ou qualquer modelo salvo da biblioteca para preencher os exercícios (com confirmação caso já haja texto diferente digitado) sem alterar o modelo original.
3. **Given** a integração automática externa de envio de imagens não está configurada na conta, **When** o personal visualiza a barra de ações do resultado no Parser, **Then** o botão de envio automático externo fica oculto, mantendo limpos e claros os botões **Pré-visualizar**, **Story IG**, **Copiar texto** e **Abrir no WhatsApp**.
4. **Given** o personal está no checklist da Sessão ao Vivo, **When** ele seleciona um incremento rápido de carga (`1`, `2`, `2,5` ou `5 kg`), **Then** os botões `- / +` de carga em todos os exercícios passam a ajustar exatamente esse valor e a preferência permanece lembrada para as próximas séries.

---

### User Story 3 - Navegação Mobile com Uma Mão e Ações Rápidas nos Alunos (Priority: P1)

No celular, o personal precisa transitar entre as principais telas do app com uma mão sem abrir repetidamente o menu no topo, e precisa ver rapidamente há quanto tempo cada aluno treinou e iniciar uma sessão, criar treino ou abrir o WhatsApp direto do card do aluno.

**Why this priority**: Melhora substancialmente a agilidade em pé na academia, onde o app é mais utilizado pelo celular.

**Independent Test**: Em tela de celular, navegar entre Início, Alunos, Sessão, Agenda e Menu pela barra inferior fixa (validando convivência sem sobreposição com a barra flutuante do cronômetro em Sessão ao Vivo). Na lista de alunos, conferir o indicador de último treino e acionar os atalhos diretos de Sessão, Treino e WhatsApp.

**Acceptance Scenarios**:

1. **Given** o personal acessa o painel em tela de celular, **When** navega pelas telas do sistema, **Then** uma barra inferior fixa exibe os 5 acessos diários (**Início**, **Alunos**, **Sessão**, **Agenda** e **Menu**) destacando a seção atual e mantendo espaçamento inferior suficiente para não cobrir botões finais.
2. **Given** o personal está na tela de Sessão ao Vivo no celular com a barra flutuante do cronômetro ativa, **When** ele rola a página, **Then** a barra flutuante posiciona-se imediatamente acima da barra inferior de navegação sem sobreposição nem bloqueio de toque.
3. **Given** a lista de alunos carregada, **When** o personal visualiza cada card de aluno, **Then** vê há quanto tempo ocorreu o último treino (**Hoje**, **Há Xd** ou **Sem treinos**) e atalhos de 1 toque para **Sessão**, **Treino** e **WhatsApp** (desabilitado com aviso claro quando não houver telefone cadastrado).

---

### User Story 4 - Exercício Extra e Troca de Senha no Espaço do Aluno (Priority: P2)

Durante o treino, o aluno pode encontrar um aparelho ocupado e precisar registrar um exercício substituto ou extra no check-in do dia, além de poder alterar sua própria senha de acesso diretamente dentro do aplicativo.

**Why this priority**: Completa a autonomia prática do aluno sem exigir intervenção do personal para trocas pontuais de aparelho ou atualização de senha.

**Independent Test**: Logado como aluno, tocar em **+ Adicionar exercício**, informar nome, séries, repetições e carga (incluindo `0 kg` ou unilateral `10/10`), conferir que os totais ao vivo incluem o exercício extra e finalizar o check-in (confirmando que o modelo original do personal não mudou). Em seguida, usar **Alterar minha senha**, definir uma nova senha válida e confirmar login com a nova senha.

**Acceptance Scenarios**:

1. **Given** o aluno está no treino do dia, **When** ele toca em **+ Adicionar exercício**, preenche nome, séries, repetições e carga e confirma, **Then** o exercício entra na lista editável com marcação **Extra**, recalcula imediatamente séries/repetições/tonelagem e é salvo junto no check-in sem alterar a ficha-modelo do personal.
2. **Given** o aluno está logado no próprio espaço, **When** ele abre **Alterar minha senha**, informa uma nova senha válida (mínimo 6 caracteres) e confirmação idêntica e confirma, **Then** a senha é atualizada com feedback claro de sucesso e passa a valer imediatamente nos próximos logins.

---

### User Story 5 - Agendamento Semanal Recorrente na Agenda (Priority: P2)

Para alunos com horários fixos (ex.: segunda, quarta e sexta às 08h), o personal precisa criar várias aulas semanais de uma única vez na Agenda, em vez de cadastrar aula por aula manualmente.

**Why this priority**: Reduz drasticamente o trabalho repetitivo semanal de cadastro na Agenda.

**Independent Test**: Na Agenda, abrir **Agendar Aula**, ativar **Repetir semanalmente**, marcar os dias desejados (ex.: Seg/Qua/Sex) e escolher o número de semanas (ex.: 4 semanas); confirmar que todas as ocorrências são criadas de uma só vez mantendo avisos de conflito sem bloqueio.

**Acceptance Scenarios**:

1. **Given** o modal de nova aula na Agenda, **When** o personal ativa **Repetir semanalmente**, seleciona um ou mais dias da semana e define entre 1 e 12 semanas (padrão 4), **Then** o sistema gera uma prévia da quantidade de aulas a criar e registra todas as ocorrências com o mesmo aluno, horário, duração, foco e observações.
2. **Given** uma ou mais datas geradas pela recorrência coincidem com outra aula já agendada, **When** o personal confirma o agendamento, **Then** o sistema salva todas as aulas sem bloquear e mantém o alerta visual de conflito nos horários sobrepostos.

---

### Edge Cases

- **Nomes longos e volumes altos no cartão exportado**: Exercícios com mais de 40 caracteres e volumes acima de `10.000,5 kg` não devem cortar letras nem invadir colunas vizinhas no cartão baixado.
- **Rascunho no Parser em modo edição**: Abrir um treino existente do histórico para edição nunca deve ser sobrescrito pelo rascunho de um treino novo salvo anteriormente.
- **Carregar modelo/ficha quando já há texto**: Tanto no Parser quanto na Sessão ao Vivo, se o campo de texto já possuir exercícios diferentes do modelo selecionado, o sistema deve pedir confirmação antes de substituir.
- **Convivência das duas barras fixas no celular**: Na tela de Sessão ao Vivo em telas pequenas, a barra flutuante de cronômetro/descanso nunca deve ficar atrás nem em cima da barra inferior de navegação.
- **Aluno sem telefone/WhatsApp na lista de alunos**: O atalho rápido de WhatsApp no card deve abrir o compartilhamento apenas quando houver número válido (ou ficar visualmente desabilitado indicando ausência de contato).
- **Exercício extra inválido ou com carga zero**: O nome do exercício extra é obrigatório e repetições devem seguir formato válido (`12` ou `10/10`); carga `0 kg` (peso corporal) é aceita.
- **Recorrência na Agenda sem dias selecionados**: Se o personal ativar a repetição semanal e desmarcar todos os dias, o botão de confirmar permanece desabilitado com orientação clara.
- **Troca de senha com campos divergentes ou curtos**: Se a nova senha tiver menos de 6 caracteres ou a confirmação não coincidir, o sistema bloqueia o envio com mensagem explicativa em português.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O cartão gerado e baixado pelo Parser DEVE alinhar verticalmente cada coluna numérica (**Séries**, **Reps**, **Volume**) diretamente sob seu respectivo cabeçalho e alinhar o cabeçalho **Exercício** com o início do texto dos exercícios.
- **FR-002**: O cartão exportado DEVE quebrar textos longos exclusivamente entre palavras completas (sem cortar sílabas no meio), alinhar ícones à primeira linha em nomes de múltiplas linhas e impedir que números de volume quebrem em duas linhas.
- **FR-003**: Etiquetas, badges, data e rodapé do cartão exportado DEVEM manter alinhamento vertical centralizado e fiel ao baixar a imagem, independentemente da posição de rolagem da página.
- **FR-004**: O modal **Pré-visualizar** do cartão DEVE receber e exibir exatamente a mesma assinatura, frase e preferências efetivas utilizadas na geração da imagem baixada.
- **FR-005**: O Parser DEVE salvar automaticamente o rascunho de novos treinos (aluno, data, tipo e texto), restaurá-lo ao retornar à tela e oferecer opção de limpar o rascunho sem interferir no modo de edição de treinos salvos.
- **FR-006**: Tanto o Parser quanto a Sessão ao Vivo DEVEM oferecer um seletor direto para carregar divisões da Ficha Ativa do aluno selecionado ou qualquer modelo da biblioteca (com confirmação caso exista texto diferente digitado) sem alterar o modelo original.
- **FR-007**: O botão de envio automático de imagem via servidor externo de WhatsApp no Parser DEVE ser exibido apenas quando essa integração estiver configurada na conta.
- **FR-008**: A Sessão ao Vivo DEVE oferecer um seletor de passo de carga configurável (`1`, `2`, `2,5` ou `5 kg`) aplicado aos botões rápidos `- / +` de ajuste de carga no checklist, persistindo a preferência do usuário.
- **FR-009**: Em telas de celular, o painel do personal DEVE exibir uma barra de navegação inferior fixa com 5 atalhos principais (**Início**, **Alunos**, **Sessão**, **Agenda** e **Menu**), indicando claramente a seção ativa e garantindo espaço inferior livre no conteúdo.
- **FR-010**: Na tela de Sessão ao Vivo em telas de celular, a barra flutuante de cronômetro e descanso DEVE posicionar-se acima da barra inferior fixa de navegação sem sobreposição.
- **FR-011**: Os cards da lista de alunos DEVEM exibir o tempo desde o último treino registrado (**Hoje**, **Há Xd** ou **Sem treinos**) e atalhos de 1 toque para **Sessão**, **Treino** (Parser com aluno pré-selecionado) e **WhatsApp**.
- **FR-012**: O espaço do aluno DEVE permitir adicionar exercícios extras/substitutos durante o treino do dia (nome, séries, repetições simples ou unilaterais e carga `>= 0 kg`), atualizando os totais em tempo real e incluindo-os no check-in sem alterar modelos compartilhados do personal.
- **FR-013**: O espaço do aluno DEVE permitir remover um exercício extra adicionado por engano antes de finalizar o check-in.
- **FR-014**: O espaço do aluno DEVE oferecer uma opção **Alterar minha senha** validando tamanho mínimo de 6 caracteres e confirmação idêntica.
- **FR-015**: O modal de nova aula na Agenda DEVE permitir ativar **Repetir semanalmente**, escolhendo um ou mais dias da semana e a duração de 1 a 12 semanas (padrão 4 semanas), exibindo o total de aulas que serão agendadas.
- **FR-016**: O agendamento recorrente DEVE criar todas as ocorrências em lote preservando aluno, horário, duração, foco e observações, mantendo o alerta visual de conflito sem bloqueio.
- **FR-017**: A pré-seleção de aluno vinda do card da lista de alunos para o Parser DEVE preencher o aluno automaticamente ao abrir o Parser.
- **FR-018**: Todos os rascunhos e preferências de passo de carga DEVEM permanecer isolados por usuário autenticado.
- **FR-019**: A alteração da senha pelo aluno DEVE manter o isolamento de papéis e não afetar a conta do personal nem de outros alunos.
- **FR-020**: Nenhuma melhoria desta entrega DEVE alterar ou apagar dados existentes de alunos, treinos, modelos, avaliações, agenda, finanças ou acessos já criados.

### Key Entities *(include if feature involves data)*

- **Rascunho do Parser**: Estado temporário do novo treino em digitação (aluno selecionado, data, tipo/foco e texto de exercícios), isolado por usuário.
- **Preferência de Passo de Carga**: Incremento rápido escolhido pelo personal (`1`, `2`, `2,5` ou `5 kg`) para ajuste ágil de cargas durante a Sessão ao Vivo.
- **Exercício Extra de Check-in**: Exercício adicionado pelo aluno apenas para a sessão atual, contabilizado nos totais e salvo no histórico sem modificar modelos compartilhados.
- **Regra de Recorrência Semanal**: Conjunto de dias da semana e quantidade de semanas (1 a 12) usado para expandir um único agendamento em múltiplas aulas.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% dos cartões baixados pelo Parser com 1 a 15+ exercícios, nomes longos e volumes acima de `10.000 kg` exibem colunas alinhadas, zero palavras cortadas no meio e fidelidade visual completa em relação ao modal **Pré-visualizar**.
- **SC-002**: O personal recupera 100% do texto e campos de um novo treino no Parser ao sair e voltar da aba ou recarregar a página antes de salvar.
- **SC-003**: O personal carrega uma divisão da Ficha Ativa ou Modelo da biblioteca diretamente no Parser ou na Sessão ao Vivo em até 2 toques, sem trocar de tela.
- **SC-004**: No celular, 100% da navegação entre as 5 áreas diárias (**Início**, **Alunos**, **Sessão**, **Agenda**, **Menu**) é feita em 1 toque pela barra inferior fixa, sem sobreposição com o cronômetro flutuante.
- **SC-005**: O aluno consegue adicionar um exercício substituto ao treino do dia ou trocar a própria senha em menos de 30 segundos pelo celular.
- **SC-006**: O personal agenda 1 mês inteiro de aulas fixas (ex.: 12 aulas em Seg/Qua/Sex por 4 semanas) em um único envio na Agenda.
- **SC-007**: Zero erros ou regressões nos fluxos existentes de dashboard, histórico, relatórios, avaliações, financeiro e portal do aluno.

## Assumptions

- Todas as melhorias reutilizam integralmente a estrutura de dados atual, sem necessidade de alterações estruturais no banco de dados nem novas dependências externas.
- A verificação de disponibilidade do envio automático externo de WhatsApp segue a configuração de ambiente já existente no aplicativo.
- A barra inferior de navegação aparece exclusivamente em viewports mobile (largura reduzida) no painel do personal; em desktop permanece a barra lateral existente.
- Textos, mensagens de validação, datas (`dd/MM/yyyy`) e números (`8.712 kg`, `2,5 kg`) seguem o padrão Português (pt-BR) do aplicativo.
