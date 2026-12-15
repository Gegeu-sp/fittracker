# Feature Specification: Cadastro, Recuperação de Senha e Isolamento de Contas

**Feature Branch**: `003-auth-account-isolation`

**Created**: 2026-12-14

**Status**: Draft

**Input**: User description: "na tela de login criar criar cadastro, esqueci a senha, alem disso, esta acontecendo que independente de qualquer login que faça sempre cai na mesma conta isso nao pode acontecer. cada cadastro tem que ser unico para cada usuario, sem vicular com outra conta."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Isolamento Exclusivo de Dados por Conta (Priority: P1)

Cada profissional que acessa o FitTracker com suas credenciais entra exclusivamente em seu próprio ambiente de trabalho, visualizando e gerenciando apenas seus alunos, treinos, sessões, métricas, relatórios, fotos de alunos e preferências pessoais, sem qualquer vínculo ou mistura com dados de outras contas.

**Why this priority**: A falha em que diferentes logins exibem sempre os mesmos registros compromete gravemente a privacidade dos alunos, mistura treinos de profissionais distintos e impede o uso multiusuário confiável do sistema.

**Independent Test**: Pode ser testada criando ou acessando duas contas distintas no mesmo navegador: ao cadastrar um aluno e um treino na Conta A e fazer logout para entrar na Conta B, a Conta B deve exibir espaço zerado (ou apenas seus próprios registros) e nunca acessar os registros da Conta A, nem mesmo por link direto.

**Acceptance Scenarios**:

1. **Given** um usuário autenticado na Conta A possui alunos, treinos e configurações cadastrados, **When** um segundo usuário entra na Conta B recém-criada no mesmo navegador, **Then** a Conta B inicia totalmente vazia (0 alunos, 0 treinos, métricas zeradas e configurações padrão) e não exibe nenhum registro da Conta A.
2. **Given** a Conta A possui um aluno com endereço direto de detalhes conhecido, **When** a Conta B autenticada tenta acessar esse endereço diretamente ou consultar o histórico e relatórios, **Then** o acesso aos dados da Conta A é bloqueado na origem e nenhum dado de aluno, treino, série ou foto da Conta A é exibido ou alterado.
3. **Given** um usuário estava conectado na Conta A e realiza logout para entrar imediatamente na Conta B no mesmo dispositivo, **When** a sessão da Conta B é iniciada, **Then** todos os dados temporários, listas em memória e preferências da sessão anterior são limpos e a interface identifica claramente a conta ativa atual.
4. **Given** ambas as contas (Conta A e Conta B) possuem seus próprios alunos e treinos registrados, **When** cada usuário acessa o painel principal, lista de alunos, sessão de treino, histórico ou relatórios, **Then** cada conta visualiza, edita e exclui exclusivamente seus próprios registros sem interferência mútua.

---

### User Story 2 - Criação de Cadastro na Tela de Login (Priority: P2)

Um novo profissional acessa a tela inicial de autenticação, alterna para o modo de cadastro ("Criar conta"), informa seu nome, e-mail único, senha e confirmação de senha, e cria sua própria conta isolada diretamente pelo aplicativo.

**Why this priority**: Permite que cada personal trainer ou usuário crie sua própria conta individual com independência, viabilizando a entrada no aplicativo sem depender de criação manual administrativa e garantindo unicidade de identidade por e-mail.

**Independent Test**: Pode ser testada na tela de login alternando para "Criar conta", validando formatos inválidos/senhas divergentes, tentando cadastrar um e-mail já existente e concluindo um cadastro válido com e-mail inédito para confirmar a entrada em um ambiente vazio e exclusivo.

**Acceptance Scenarios**:

1. **Given** o usuário está na tela de login sem sessão ativa, **When** seleciona a opção "Criar conta", **Then** o sistema exibe um formulário com campos para nome completo, e-mail, senha e confirmação de senha, além de uma ação clara para voltar à tela de login.
2. **Given** o usuário preenche o formulário de cadastro com e-mail inválido, senha com menos de 6 caracteres ou confirmação de senha diferente da senha, **When** tenta enviar o cadastro, **Then** o sistema bloqueia o envio e exibe mensagens objetivas em Português indicando exatamente o campo inválido.
3. **Given** o usuário tenta criar uma conta usando um e-mail já pertencente a outro usuário cadastrado, **When** confirma o envio do cadastro, **Then** o sistema recusa a operação informando que o e-mail já está em uso, sem vincular, mesclar ou expor dados da conta existente.
4. **Given** o usuário preenche um nome válido, um e-mail inédito e senhas correspondentes válidas, **When** conclui o cadastro, **Then** uma conta única é criada e o usuário recebe feedback claro em Português — entrando imediatamente em seu painel vazio (quando a política não exigir confirmação prévia) ou recebendo instruções claras para confirmar o e-mail antes do primeiro login.

---

### User Story 3 - Recuperação de Senha ("Esqueci a senha") (Priority: P3)

Um usuário que esqueceu suas credenciais solicita a redefinição de senha diretamente na tela de login, recebe o link de recuperação em seu e-mail e define uma nova senha em uma tela dedicada antes de acessar novamente sua própria conta.

**Why this priority**: Garante autonomia para o usuário recuperar o acesso à própria conta sem perder dados ou precisar criar uma conta duplicada, mantendo a segurança da autenticação.

**Independent Test**: Pode ser testada clicando em "Esqueci minha senha" na tela de login, enviando um e-mail válido para verificar a confirmação segura, abrindo um link de recuperação válido para cadastrar uma nova senha e validando o comportamento com link expirado ou inválido.

**Acceptance Scenarios**:

1. **Given** o usuário está na tela de login, **When** clica em "Esqueci minha senha", **Then** é exibido o fluxo de recuperação solicitando o e-mail cadastrado e uma opção clara para retornar ao login.
2. **Given** o usuário informa um e-mail em formato válido no fluxo de recuperação e solicita o envio, **When** a solicitação é processada, **Then** o sistema envia o link de recuperação e exibe uma confirmação segura em Português orientando o usuário a verificar sua caixa de entrada (sem expor se um e-mail existe ou não na base).
3. **Given** o usuário acessa o aplicativo por meio de um link de recuperação válido, **When** a tela dedicada de redefinição de senha é aberta, **Then** o usuário informa a nova senha e a confirmação de senha, conclui a atualização com sucesso e passa a entrar com a nova senha mantendo seu ambiente isolado intacto.
4. **Given** o usuário abre um link de recuperação expirado ou inválido, **When** a página processa o retorno da recuperação, **Then** o sistema exibe mensagem clara informando que o link não é mais válido e oferece acesso direto para solicitar um novo e-mail de recuperação.

---

### Edge Cases

- O sistema deve tratar espaços extras e diferença entre maiúsculas e minúsculas no e-mail (por exemplo, `Usuario@Exemplo.com` e `usuario@exemplo.com`) como a mesma identidade única, evitando duplicidade ambígua ou falhas de reconhecimento.
- Trocas rápidas de conta no mesmo navegador ou uso em múltiplas abas abertas não podem manter visíveis listas de alunos, gráficos, métricas ou configurações de mensageria da conta anterior após logout ou troca de sessão.
- Falhas de rede ou indisponibilidade temporária do servidor durante login, cadastro ou recuperação de senha devem exibir erro amigável em Português sem travar botões em estado de carregamento contínuo nem deixar a tela em branco.
- Solicitações repetidas em curto intervalo para envio de cadastro ou redefinição de senha devem tratar limites de frequência com mensagem clara orientando o usuário a aguardar antes de tentar novamente.
- Tentativa de login com conta cujo e-mail ainda aguarda confirmação deve informar objetivamente que é necessário confirmar o e-mail cadastrado, sem confundir o usuário com erro genérico ou logá-lo em outra conta.
- Registros legados pré-existentes criados antes do isolamento por conta devem permanecer atribuídos exclusivamente à conta proprietária original durante a transição, nunca ficando visíveis para novas contas cadastradas após a mudança.
- O encerramento de sessão deve remover o rótulo provisório "Sair (Teste)" e garantir limpeza integral da sessão ativa antes de retornar à tela de login.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: A tela de autenticação DEVE disponibilizar três fluxos navegáveis com clareza: **Entrar** (login existente), **Criar conta** (novo cadastro) e **Esqueci minha senha** (recuperação de acesso).
- **FR-002**: O fluxo de **Criar conta** DEVE coletar nome completo, e-mail, senha e confirmação de senha, validando formato de e-mail, comprimento mínimo de 6 caracteres para a senha e correspondência exata entre senha e confirmação antes de concluir o envio.
- **FR-003**: O sistema DEVE garantir unicidade por e-mail em cada cadastro, recusando tentativas com e-mail já registrado sem vincular, mesclar ou expor dados de qualquer outra conta.
- **FR-004**: Após concluir o cadastro com sucesso, o sistema DEVE informar claramente ao usuário o próximo passo em Português, seja direcionando-o imediatamente ao seu ambiente pessoal vazio ou exibindo instruções claras para confirmação do e-mail cadastrado.
- **FR-005**: O fluxo **Esqueci minha senha** DEVE permitir que o usuário informe seu e-mail para solicitar o envio de link de redefinição de senha, retornando confirmação segura e opção de retorno imediato ao login.
- **FR-006**: Ao acessar o aplicativo por meio de um link de recuperação válido, o sistema DEVE apresentar uma tela dedicada para definição de nova senha e confirmação de senha, respeitando os mesmos critérios mínimos de segurança antes de concluir a troca.
- **FR-007**: Ao acessar o aplicativo com um link de recuperação inválido ou expirado, o sistema DEVE exibir mensagem explicativa clara e oferecer atalho direto para solicitar uma nova recuperação de senha.
- **FR-008**: Cada conta autenticada DEVE possuir um ambiente exclusivo e isolado, associando alunos, treinos, sessões de treino, exercícios, séries, fotos de perfil dos alunos, relatórios, métricas e configurações pessoais exclusivamente ao respectivo usuário proprietário.
- **FR-009**: O isolamento entre contas DEVE ser imposto no controle de acesso aos dados — e não apenas ocultado visualmente na interface — impedindo listagem, leitura por endereço direto, alteração ou exclusão de registros pertencentes a outro usuário.
- **FR-010**: Toda nova conta criada DEVE iniciar com ambiente completamente vazio (sem alunos, sem treinos, sem métricas acumuladas e sem configurações herdadas de outros usuários).
- **FR-011**: Ao encerrar a sessão ou trocar de conta no mesmo dispositivo, o sistema DEVE descartar integralmente caches em memória e dados temporários locais da conta anterior antes de carregar os dados da nova conta autenticada.
- **FR-012**: Enquanto autenticado, o aplicativo DEVE exibir de forma visível a identificação da conta ativa (nome ou e-mail do usuário conectado) para evitar confusão sobre qual perfil está em uso.
- **FR-013**: A ação de saída do sistema DEVE utilizar rótulo definitivo de produção ("Sair", removendo o texto provisório "Sair (Teste)") e encerrar completamente a sessão ativa retornando à tela de login.
- **FR-014**: Todas as mensagens de validação, sucesso, erro de credenciais, confirmação pendente, conectividade e recuperação de senha DEVEM ser apresentadas em Português claro (pt-BR).

### Key Entities

- **Conta de Usuário (Profissional)**: Representa o personal trainer autenticado com identificador único imutável, nome completo, e-mail único normalizado, estado de confirmação de e-mail e credenciais próprias.
- **Aluno**: Cadastro de cliente pertencente exclusivamente a uma única Conta de Usuário proprietária, incluindo dados pessoais, contato, objetivo, status e foto associada.
- **Treino (com Exercícios e Séries)**: Registro de treinamento vinculado a um Aluno específico e pertencente ao mesmo usuário proprietário, preservando totais de séries, repetições, volume e observações dentro do mesmo limite de isolamento.
- **Configurações da Conta**: Preferências individuais do usuário conectado (como parâmetros opcionais de mensageria), isoladas por conta proprietária para impedir compartilhamento entre usuários distintos.
- **Solicitação de Recuperação de Senha**: Fluxo temporário de validação associado a uma única Conta de Usuário por meio de link com validade limitada que autoriza exclusivamente a definição de uma nova senha.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% dos alunos, treinos, fotos, métricas, relatórios e configurações criados por uma conta permanecem invisíveis e inacessíveis (inclusive por endereço direto da página) para qualquer outra conta autenticada.
- **SC-002**: 100% das contas recém-cadastradas iniciam seu primeiro acesso com exatamente 0 alunos, 0 treinos e todas as métricas do painel zeradas.
- **SC-003**: Um novo usuário consegue alternar para "Criar conta", preencher seus dados válidos e concluir o envio do cadastro em menos de 1 minuto, recebendo feedback imediato em Português sobre qualquer erro de preenchimento.
- **SC-004**: Um usuário consegue solicitar a recuperação de senha a partir da tela de login em menos de 30 segundos e concluir a definição da nova senha em menos de 1 minuto após abrir o link válido.
- **SC-005**: 100% das trocas de conta realizadas no mesmo navegador exibem exclusivamente a identidade e os dados da nova conta imediatamente após o login, sem exigir limpeza manual de navegador ou recarregamento forçado.
- **SC-006**: 0 rótulos provisórios de teste permanecem visíveis na ação de logout e 100% das telas autenticadas permitem identificar qual conta está conectada no momento.

## Assumptions

- Cada conta representa um profissional individual gerenciando sua própria carteira de alunos; compartilhamento de alunos entre múltiplos treinadores ou equipes em uma mesma clínica/academia está fora do escopo desta entrega.
- A autenticação e o cadastro utilizam e-mail e senha como método padrão; provedores externos de login social (como login com Google ou Apple) não fazem parte desta entrega.
- O envio dos e-mails de confirmação de cadastro (quando habilitado no ambiente) e de recuperação de senha depende do serviço de e-mail configurado no provedor de autenticação do projeto.
- Os registros pré-existentes criados antes da introdução do isolamento por conta serão preservados e vinculados exclusivamente à conta proprietária original durante a transição, garantindo que usuários já ativos não percam histórico enquanto contas novas permanecem totalmente isoladas.
- O isolamento contempla também imagens enviadas de perfil dos alunos e configurações locais/remotas da integração opcional de mensagens, mantendo a aplicação operacional mesmo sem servidor de mensagens conectado.
