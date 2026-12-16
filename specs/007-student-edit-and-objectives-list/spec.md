# Feature Specification: Edição Confiável de Alunos e Objetivos em Listagem Estruturada

**Feature Branch**: `[007-student-edit-and-objectives-list]`

**Created**: 2026-12-16

**Status**: Draft

**Input**: User description: "na aba Alunos (/students) — corrigir edição de aluno quando abre vazio, melhorar a parte de objetivo para aparecer em listagem estruturada, manter menu de ações acessível no mobile, filtros por status, contagem de treinos e atualização imediata entre abas."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Edição Confiável de Alunos na Lista e na Ficha do Aluno (Priority: P1) 🎯 MVP

Ao gerenciar seus alunos, o personal trainer consegue abrir o formulário de edição para qualquer aluno cadastrado — tanto pelo menu de ações do cartão na lista de alunos quanto diretamente por um botão **"Editar"** no cabeçalho da ficha individual do aluno — visualizando sempre 100% dos dados atualmente gravados (nome, e-mail, telefone, WhatsApp, status, foto e objetivos) corretamente preenchidos, sem campos em branco indevidos e sem vazar informações de edições anteriores. Ao salvar, todas as telas refletem imediatamente as atualizações sem recarregar o aplicativo.

**Why this priority**: Editar dados de contato, status ou objetivos de um aluno sem perder informações já cadastradas é operação básica e crítica no fluxo comercial diário.

**Independent Test**: Editar o Aluno A (status Pausado com objetivos), salvar ou cancelar, imediatamente abrir a edição do Aluno B (status Ativo com outro telefone e objetivos) e também editar a partir do cabeçalho da ficha individual do Aluno B; confirmar preenchimento fiel em todos os campos e sincronização imediata nas telas.

**Acceptance Scenarios**:

1. **Given** que o professor abre o formulário de edição para um aluno já cadastrado e depois fecha ou cancela, **When** seleciona imediatamente outro aluno para editar, **Then** todos os campos (nome, e-mail, telefone, WhatsApp, status, foto e objetivos) são carregados com os valores reais salvos do segundo aluno, nunca vazios nem com dados do primeiro.
2. **Given** que o professor está visualizando a ficha individual de um aluno, **When** aciona o botão **"Editar"** no cabeçalho da ficha, **Then** o formulário de edição abre já preenchido com os dados completos daquele aluno e, após salvar, o cabeçalho da ficha exibe imediatamente as alterações.
3. **Given** que o professor altera o status ou nome de um aluno na edição, **When** confirma a atualização, **Then** a lista de alunos, o painel inicial, a barra lateral, o histórico e os relatórios exibem os dados atualizados sem exigir recarregamento manual da página.

---

### User Story 2 - Seleção e Exibição de Objetivos em Listagem Estruturada (Priority: P2)

Ao cadastrar ou editar um aluno, em vez de redigir tudo do zero em um campo aberto, o personal trainer escolhe um ou mais objetivos em uma listagem estruturada e clara de objetivos frequentes de treinamento (como *Hipertrofia*, *Emagrecimento*, *Força*, *Condicionamento Físico*, *Definição Muscular*, *Saúde e Bem-Estar*, *Reabilitação / Prevenção de Lesões*, *Mobilidade e Flexibilidade* e *Performance Esportiva*), mantendo também a opção de adicionar um objetivo personalizado quando necessário. Na visualização dos cartões da lista de alunos e do cabeçalho da ficha do aluno, os objetivos aparecem organizados visualmente como itens/etiquetas claras, preservando integralmente objetivos antigos já salvos em formato de texto livre.

**Why this priority**: Padroniza o cadastro de metas dos alunos, agiliza o preenchimento no celular durante a avaliação inicial e torna a leitura nos cartões muito mais profissional e escaneável.

**Independent Test**: Cadastrar um novo aluno selecionando múltiplos objetivos da listagem além de um objetivo personalizado opcional; confirmar exibição organizada em etiquetas no cartão e na ficha; em seguida editar um aluno antigo com objetivo em texto livre confirmando preservação integral sem perda de dados.

**Acceptance Scenarios**:

1. **Given** que o professor está criando ou editando um aluno, **When** visualiza a seção de objetivos, **Then** encontra uma listagem clara de opções comuns selecionáveis (permitindo marcar um ou mais objetivos) e um campo opcional para acrescentar um objetivo personalizado.
2. **Given** que um aluno possui múltiplos objetivos selecionados, **When** é exibido na lista de alunos ou na ficha do aluno, **Then** cada objetivo aparece como um item organizado e legível em listagem/etiquetas estruturadas.
3. **Given** que um aluno cadastrado anteriormente já possui um objetivo salvo em formato livre fora do catálogo padrão, **When** o professor visualiza ou abre a edição desse aluno, **Then** o texto anterior é preservado e exibido intacto para revisão, complementação ou ajuste sem apagamento silencioso.

---

### User Story 3 - Busca, Filtros Rápidos, Contagem de Treinos e Usabilidade Mobile na Lista de Alunos (Priority: P3)

Tanto no computador quanto em smartphones (a partir de 360 px de largura), o personal trainer localiza rapidamente qualquer aluno filtrando por status (*Todos*, *Ativos*, *Pausados*, *Inativos*) ou buscando por nome, e-mail ou objetivo, visualiza em cada cartão a contagem real de treinos salvos daquele aluno e acessa facilmente o menu de ações (*Editar*, *Ver Detalhes*, *Excluir*) com botão visível sem depender de cursor do mouse e com modal de edição rolável e confortável em telas pequenas.

**Why this priority**: Garante que toda a gestão da carteira de alunos funcione com fluidez em movimento na academia, especialmente pelo celular.

**Independent Test**: Em tela de 360 px, filtrar alunos por status, pesquisar pelo texto de um objetivo (por exemplo, *"Hipertrofia"*), validar que a contagem de treinos no cartão corresponde ao histórico real do aluno e abrir o formulário de edição pelo botão visível do cartão verificando rolagem confortável até os botões finais.

**Acceptance Scenarios**:

1. **Given** que a lista possui alunos com diferentes status, objetivos e quantidades de treinos, **When** o professor digita um objetivo na busca ou seleciona um filtro de status, **Then** apenas os alunos correspondentes permanecem visíveis com a contagem atualizada de treinos em cada cartão.
2. **Given** que o professor acessa a aba de alunos em um celular sem mouse, **When** visualiza qualquer cartão de aluno, **Then** o botão do menu de ações (*Editar*, *Ver Detalhes*, *Excluir*) permanece visível e tocável sem exigir passar o mouse.
3. **Given** que o formulário de cadastro/edição é aberto em uma tela com altura reduzida no celular, **When** o professor marca objetivos na listagem e rola até o rodapé, **Then** todo o conteúdo rola suavemente dentro do modal mantendo os botões *Cancelar* e *Criar/Atualizar* acessíveis sem cortes.

---

### Edge Cases

- Edição de aluno legado cujo objetivo contém texto livre não listado no catálogo padrão ou múltiplos itens separados por vírgula/quebra de linha: os itens antigos devem permanecer legíveis e preservados no formulário sem serem descartados ao salvar.
- Edição de aluno sem objetivo cadastrado, sem telefone, sem WhatsApp ou sem URL de foto: campos opcionais permanecem vazios sem gerar erros falsos de validação.
- Professor edita campos, seleciona novos objetivos, clica em *Cancelar* (ou fecha o modal) e reabre a edição do mesmo aluno ou de outro: o formulário deve recarregar exatamente o estado salvo atual, descartando alterações não confirmadas.
- Múltiplos objetivos marcados em um cartão estreito no celular: as etiquetas devem quebrar linha naturalmente sem causar rolagem horizontal na página.
- Mudança de status de um aluno (ex.: *Ativo* → *Pausado*): contadores da lista, filtros rápidos, painel inicial e barra lateral devem atualizar imediatamente.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O formulário de edição de aluno DEVE preencher integralmente todos os dados salvos do aluno selecionado (nome, e-mail, telefone, WhatsApp, status, foto e objetivos) toda vez que for aberto, sem abrir campos vazios nem reter dados de outro aluno ou de edições canceladas anteriormente.
- **FR-002**: O usuário DEVE poder iniciar a edição de um aluno tanto a partir do menu de ações do cartão na lista de alunos quanto diretamente a partir de um botão **"Editar"** no cabeçalho da ficha individual do aluno.
- **FR-003**: O campo de **Objetivos** no cadastro e na edição de alunos DEVE apresentar uma listagem estruturada e selecionável com objetivos comuns de treinamento físico (permitindo selecionar um ou mais objetivos), além de um campo opcional para informar um objetivo personalizado quando necessário.
- **FR-004**: Objetivos já salvos em formato de texto livre em alunos existentes DEVEM ser preservados integralmente na visualização e na edição, permitindo ao professor mantê-los, complementá-los com opções da listagem ou substituí-los sem perda silenciosa de dados.
- **FR-005**: Os cartões na lista de alunos e o cabeçalho da ficha do aluno DEVEM exibir os objetivos do aluno organizados visualmente em listagem/etiquetas claras em vez de um bloco de texto genérico.
- **FR-006**: A lista de alunos DEVE suportar busca por nome, e-mail ou objetivo, combinada com filtros rápidos por status (*Todos*, *Ativos*, *Pausados*, *Inativos*), exibindo em cada cartão a contagem real de treinos registrados para aquele aluno.
- **FR-007**: O botão de ações do cartão (*Editar*, *Ver Detalhes*, *Excluir*) DEVE permanecer visível e acessível em dispositivos móveis e sensíveis ao toque (a partir de 360 px de largura), sem depender de passagem do mouse.
- **FR-008**: O formulário modal de cadastro/edição DEVE adaptar-se a telas pequenas com rolagem interna confortável para que toda a listagem de objetivos e os botões de confirmação fiquem sempre acessíveis.
- **FR-009**: Toda criação, edição ou exclusão de aluno DEVE sincronizar automaticamente os dados exibidos na lista de alunos, na ficha do aluno, no painel inicial, na barra lateral, no histórico e nos relatórios sem exigir recarregamento manual da página.
- **FR-010**: Nenhuma alteração estrutural ou destrutiva DEVE ser aplicada aos registros existentes de alunos ou treinos; os objetivos em listagem devem manter compatibilidade total com os dados já gravados.
- **FR-011**: Todo o texto de interface, opções da listagem de objetivos e mensagens de validação DEVEM permanecer em Português do Brasil (`pt-BR`).

### Key Entities

- **Catálogo de Objetivos de Treino**: Conjunto padronizado de objetivos frequentes em acompanhamento de personal trainer (como *Hipertrofia*, *Emagrecimento*, *Força*, *Condicionamento Físico*, *Definição Muscular*, *Saúde e Bem-Estar*, *Reabilitação / Prevenção de Lesões*, *Mobilidade e Flexibilidade* e *Performance Esportiva*) utilizado para seleção consistente e leitura rápida.
- **Lista de Objetivos do Aluno**: Conjunto de objetivos atribuídos a um aluno específico (podendo combinar itens do catálogo e objetivo personalizado), mantendo leitura e gravação compatíveis com o armazenamento existente.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% das tentativas consecutivas de edição de diferentes alunos (pela lista ou diretamente pela ficha do aluno) exibem todos os campos e status preenchidos corretamente, com zero ocorrências de formulário abrindo vazio ou com dados defasados.
- **SC-002**: Professores conseguem marcar um ou mais objetivos na listagem estruturada ao cadastrar ou editar um aluno em poucos toques, com visualização clara em etiquetas organizadas nos cartões e na ficha.
- **SC-003**: 100% dos alunos já cadastrados com objetivos antigos em texto livre mantêm seus dados legíveis e preservados ao visualizar e ao editar.
- **SC-004**: Em telas móveis a partir de 360 px de largura, 100% dos cartões mantêm o menu de ações acessível e o modal de cadastro/edição rolável sem corte de botões.
- **SC-005**: 100% das alterações feitas em qualquer aluno atualizam imediatamente a lista de alunos, a ficha do aluno, o painel inicial, a barra lateral, o histórico e os relatórios sem recarregar o navegador.
- **SC-006**: 100% dos testes automatizados existentes e novos (cobrindo serialização, leitura e preservação de objetivos estruturados e legados) são aprovados sem regressões.

## Assumptions

- A listagem estruturada de objetivos será persistida de modo compatível com o campo de objetivo já existente no cadastro de alunos, dispensando criação de novas tabelas ou migrações destrutivas no banco de dados.
- Um aluno pode ter zero, um ou múltiplos objetivos ativos simultaneamente.
- O catálogo predefinido de objetivos cobre os cenários mais comuns da prática de personal trainer em Português (`pt-BR`), complementado por opção aberta de objetivo personalizado.
