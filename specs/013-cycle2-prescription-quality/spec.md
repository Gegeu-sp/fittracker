# Feature Specification: Ciclo 2 — Qualidade Técnica de Prescrição e Identidade Profissional

**Feature Branch**: `013-cycle2-prescription-quality`

**Created**: 2026-12-23

**Status**: Draft

**Input**: User description: "/speckit-specify para o Ciclo 2" (sequência do roadmap definido na análise funcional: Ciclo 2 — Qualidade técnica de prescrição: `F1` Biblioteca de Modelos de Treino / Fichas A-B-C, `F4` Catálogo e Padronização de Exercícios + Mapa Muscular e `M5` Perfil Profissional do Personal e preferências em Configurações)

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Biblioteca de Modelos de Treino e Fichas Ativas A/B/C (Priority: P1)

Como professor, quero criar e gerenciar uma biblioteca reutilizável de modelos de treino (por exemplo: Treino A — Empurrar, Treino B — Puxar, Treino C — Pernas, Full Body Iniciante), vincular uma sequência ordenada desses modelos como a **Ficha Ativa** de cada aluno e carregar qualquer divisão em um clique no Parser de Treinos ou na Sessão ao Vivo.

**Why this priority**: Hoje o professor só consegue repetir um treino antigo do próprio aluno. Uma biblioteca de modelos com rotação automática de ficha economiza tempo diário de prescrição e permite escalar o atendimento de dezenas de alunos com consistência técnica.

**Independent Test**: Criar três modelos (A, B e C) na Biblioteca de Modelos, pesquisar/filtrar por categoria e duplicar um deles; em seguida, vincular os três como Ficha Ativa de um aluno, confirmar qual é a próxima divisão sugerida com base no último treino realizado e carregar essa divisão em um clique tanto no Parser de Treinos quanto na Sessão ao Vivo, alterando uma carga antes de salvar sem modificar o modelo original.

**Acceptance Scenarios**:

1. **Given** o professor acessa a Biblioteca de Modelos de Treino, **When** cria um novo modelo informando nome, categoria/divisão (por exemplo: A, B, C, D, Full Body ou foco livre), observação opcional e roteiro estruturado de exercícios, **Then** o sistema valida e exibe imediatamente o resumo estimado (quantidade de exercícios, séries, repetições e volume previsto) e salva o modelo de forma isolada para aquele professor.
2. **Given** existem modelos cadastrados na biblioteca, **When** o professor busca por nome/categoria, edita um modelo, duplica um modelo existente ou exclui um modelo, **Then** a lista é atualizada imediatamente refletindo a operação sem afetar nenhum treino histórico já registrado para alunos.
3. **Given** o professor está no perfil de um aluno, **When** vincula modelos ordenados à **Ficha Ativa** daquele aluno (por exemplo: A → B → C), **Then** o painel do aluno destaca automaticamente qual divisão é a **Próxima sugerida** considerando a divisão do último treino registrado do aluno.
4. **Given** um aluno possui Ficha Ativa configurada (ou o professor escolhe qualquer modelo da biblioteca), **When** clica em **"Usar no Parser"** ou **"Iniciar Sessão ao Vivo"**, **Then** o roteiro completo e o tipo de treino chegam preenchidos para execução e ajuste livre antes de salvar, mantendo o modelo original inalterado.

---

### User Story 2 - Catálogo de Exercícios, Padronização por Apelidos e Mapa Muscular (Priority: P1)

Como professor, quero contar com um catálogo de exercícios de musculação organizado por grupo muscular (primário e secundário opcional), receber sugestões rápidas ao digitar nomes de exercícios e definir apelidos/sinônimos para unificar variações de escrita nas análises sem precisar alterar treinos antigos.

**Why this priority**: Com texto livre, variações como `"Supino reto"`, `"Supino Reto Barra"` e `"supino reto."` acabam fragmentadas em múltiplos exercícios nos gráficos de evolução de 1RM, Pareto e Recordes Pessoais (PRs). A padronização resolve a raiz da precisão analítica e torna o volume por grupo muscular confiável.

**Independent Test**: Abrir o Catálogo de Exercícios, verificar os exercícios pré-cadastrados com seus grupos musculares, criar um exercício personalizado, configurar um apelido unificando duas variações existentes no histórico de um aluno e confirmar que: (a) ao digitar no Parser ou na Sessão ao Vivo aparecem sugestões do catálogo; (b) na análise do aluno as duas variações aparecem consolidadas sob o nome canônico e sob o grupo muscular escolhido, preservando o registro histórico original intacto.

**Acceptance Scenarios**:

1. **Given** o professor abre o Catálogo de Exercícios pela primeira vez, **When** visualiza a lista, **Then** encontra uma base inicial dos principais exercícios de musculação em português com grupo muscular primário (e secundário quando aplicável), podendo buscar por nome ou filtrar por grupo muscular.
2. **Given** o professor quer adaptar a nomenclatura ao seu método, **When** cadastra um exercício personalizado, altera o grupo muscular de um exercício existente ou associa apelidos/sinônimos (por exemplo: `"Supino Reto Barra"` → `"Supino Reto"`), **Then** o sistema impede apelidos duplicados ou circulares e salva a padronização apenas para a conta daquele professor.
3. **Given** o professor está digitando um roteiro no Parser de Treinos ou na Sessão ao Vivo, **When** inicia a digitação do nome de um exercício, **Then** o sistema exibe sugestões rápidas do catálogo (incluindo correspondências por apelidos, ignorando maiúsculas e acentos) para inserção em um clique, sem bloquear a digitação livre de nomes fora do catálogo.
4. **Given** um aluno possui treinos antigos com grafias diferentes do mesmo exercício, **When** o professor consulta as análises (Evolução de 1RM, Pareto, Recordes Pessoais e distribuição de volume por grupo muscular), **Then** o sistema agrupa automaticamente as variações sob o nome canônico e contabiliza o volume no grupo muscular configurado, sem alterar nem apagar os treinos históricos salvos.

---

### User Story 3 - Perfil Profissional do Personal e Preferências em Configurações (Priority: P2)

Como professor, quero cadastrar meus dados profissionais (nome de exibição, registro CREF, rede social/Instagram, frase/assinatura padrão e tempo de descanso padrão para novas aulas) e consultar o status real da integração opcional de WhatsApp diretamente em Configurações.

**Why this priority**: Para uso comercial por diferentes profissionais, os cartões exportáveis e relatórios em PDF precisam refletir a identidade de quem prescreve o treino (nome e CREF), além de dar autonomia sobre padrões operacionais e diagnóstico claro da conexão opcional de mensageria.

**Independent Test**: Acessar Configurações, preencher nome profissional, CREF, Instagram, frase de assinatura e descanso padrão (por exemplo: 90 segundos) e salvar; em seguida: (a) abrir uma nova Sessão ao Vivo e verificar que o descanso inicia com 90 segundos; (b) gerar a prévia de cartão de treino no Parser e a impressão/PDF do Relatório Mensal verificando a exibição limpa de nome, CREF e assinatura; (c) verificar que a seção opcional de WhatsApp exibe o status real de conexão quando configurada, com ações de atualizar status/reconectar ou desconectar.

**Acceptance Scenarios**:

1. **Given** o professor acessa Configurações, **When** preenche e salva o **Perfil Profissional** (nome profissional, registro CREF, identificador social/Instagram, frase/assinatura padrão e tempo de descanso padrão entre 5 e 3.600 segundos), **Then** os dados ficam persistidos para a conta do professor com confirmação visual clara.
2. **Given** o professor possui dados preenchidos no Perfil Profissional, **When** visualiza/exporta um cartão de treino ou gera um Relatório Mensal ou Relatório Geral em impressão/PDF, **Then** os dados preenchidos (nome, CREF, rede social e assinatura) são exibidos de forma limpa e legível, omitindo automaticamente campos deixados em branco.
3. **Given** o professor alterou o tempo de descanso padrão em Configurações, **When** inicia uma nova Sessão ao Vivo sem rascunho em andamento, **Then** o cronômetro de descanso já vem configurado com esse novo padrão, sem alterar nem interromper uma sessão que já estava em execução.
4. **Given** a integração externa opcional de WhatsApp está configurada no ambiente, **When** o professor abre Configurações, **Then** visualiza o status real da instância (conectada, aguardando leitura de QR Code ou desconectada), podendo atualizar o status, gerar novo QR Code ou desconectar; caso não esteja configurada, o aviso informativo existente permanece claro e não interfere no envio rápido nativo.

---

### Edge Cases

- **Exclusão de modelo presente na Ficha Ativa de um aluno**: remover automaticamente o vínculo dessa divisão na ficha ativa sem apagar nenhum treino já realizado, exibindo aviso claro antes de confirmar a exclusão.
- **Aluno com Ficha Ativa que nunca treinou ou cujo último treino não pertence à ficha**: sugerir automaticamente a primeira divisão da sequência (por exemplo: Treino A) como próxima aula.
- **Alteração de roteiro após carregar um modelo no Parser ou na Sessão ao Vivo**: mudanças feitas durante o atendimento ou prescrição individual não podem modificar o modelo original da biblioteca.
- **Apelido (alias) duplicado, vazio ou circular**: impedir que um apelido seja salvo vazio, que aponte para o próprio nome canônico, que crie ciclo (A → B → A) ou que o mesmo apelido seja atribuído a dois exercícios diferentes.
- **Exercício digitado livremente fora do catálogo**: continuar sendo aceito normalmente no Parser, na Sessão ao Vivo e nos relatórios, usando a classificação automática de grupo muscular como alternativa segura.
- **Unificação retroativa de nomes sem perda de dados**: os treinos históricos já salvos preservam seus textos e registros originais; a consolidação sob o nome canônico e o grupo muscular personalizado acontece apenas na leitura/análise.
- **Perfil profissional incompleto ou totalmente em branco**: cartões PNG, textos compartilhados e impressões/PDF devem continuar funcionando perfeitamente com layout limpo, sem rótulos órfãos (por exemplo: nunca mostrar `"CREF: "` vazio).
- **Intervalo inválido no tempo de descanso padrão**: limitar o valor aceito ao intervalo seguro de 5 a 3.600 segundos, exibindo feedback claro se fora do limite.
- **Indisponibilidade da integração externa opcional de WhatsApp**: falhas ao consultar status ou desconectar nunca devem travar a tela de Configurações nem afetar o salvamento do Perfil Profissional ou do Tema.
- **Isolamento entre contas**: modelos de treino, fichas ativas, exercícios/apelidos personalizados e perfil profissional de um professor nunca podem ficar visíveis ou interferir na conta de outro professor.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema DEVE disponibilizar uma área dedicada de **Modelos de Treino** (acessível pela navegação principal) permitindo criar, visualizar, pesquisar por nome ou categoria/divisão, editar, duplicar e excluir modelos reutilizáveis isolados por professor.
- **FR-002**: Cada modelo de treino DEVE aceitar nome obrigatório, categoria/divisão opcional (por exemplo: A, B, C, D, Full Body ou rótulo livre), descrição/orientação opcional e roteiro estruturado de exercícios, exibindo automaticamente a contagem de exercícios, séries, repetições e volume estimado calculados pelas mesmas regras do Parser.
- **FR-003**: O sistema DEVE permitir vincular uma lista ordenada de modelos como **Ficha Ativa** de cada aluno (no perfil do aluno), podendo reordenar, adicionar ou remover divisões sem alterar os modelos originais nem o histórico de treinos.
- **FR-004**: Quando um aluno possuir Ficha Ativa, o sistema DEVE indicar automaticamente qual é a **Próxima divisão sugerida** na rotação com base no último treino registrado do aluno (avançando para o próximo item da sequência ou retornando ao primeiro após o último item ou quando não houver correspondência).
- **FR-005**: O sistema DEVE oferecer ações de 1 clique **"Usar no Parser"** e **"Iniciar Sessão ao Vivo"** tanto em cada modelo da Biblioteca quanto nas divisões da Ficha Ativa do aluno, carregando o roteiro e a divisão sem modificar o modelo original ao editar ou salvar.
- **FR-006**: O sistema DEVE disponibilizar um **Catálogo de Exercícios** pré-populado com os principais exercícios de musculação em português, contendo nome canônico, grupo muscular primário (Peito, Costas, Quadríceps, Posterior, Ombros, Braços, Panturrilha, Core ou Outros/Geral), grupo muscular secundário opcional e lista de apelidos/sinônimos.
- **FR-007**: O professor DEVE poder buscar exercícios no catálogo, filtrar por grupo muscular, adicionar exercícios personalizados, editar o grupo muscular (primário/secundário) de qualquer exercício e gerenciar apelidos/sinônimos (excluir exercícios apenas personalizados, preservando a base inicial ou permitindo personalizá-la).
- **FR-008**: O sistema DEVE validar os apelidos impedindo valores vazios, autorreferência, duplicidade entre exercícios diferentes (sem diferenciar maiúsculas, minúsculas ou acentuação) e referências circulares.
- **FR-009**: Ao digitar nomes de exercícios no Parser de Treinos e na Sessão ao Vivo, o sistema DEVE oferecer sugestões rápidas de preenchimento (autocompletar) baseadas no catálogo e em seus apelidos, sem impedir o uso de nomes livres fora do catálogo.
- **FR-010**: As análises de treinamento do aluno (Evolução de 1RM, Pareto de Estímulo, Recordes Pessoais mensais e distribuição de volume por grupo muscular) e a comparação com a última execução na Sessão ao Vivo DEVEM aplicar automaticamente o mapeamento canônico e os grupos musculares definidos no catálogo do professor, preservando intactos os registros originais salvos no histórico.
- **FR-011**: O sistema DEVE incluir na análise do aluno uma visualização clara de **Volume por Grupo Muscular** consolidando séries/volume segundo o grupo muscular primário (e indicando secundários quando aplicável) resolvido pelo catálogo e pela classificação automática de apoio.
- **FR-012**: A tela de Configurações DEVE disponibilizar o formulário de **Perfil Profissional** com: nome profissional de exibição, registro CREF opcional, identificador social/Instagram opcional, frase/assinatura padrão opcional e tempo de descanso padrão em segundos (entre 5 e 3.600 segundos, padrão inicial 60 segundos), salvos por conta de professor.
- **FR-013**: Os dados preenchidos no Perfil Profissional (nome, CREF, Instagram e frase/assinatura) DEVEM ser aplicados automaticamente nos cartões de treino exportáveis, nos relatórios mensais e gerais em impressão/PDF e nos resumos textuais compartilhados, omitindo campos vazios sem deixar rótulos soltos.
- **FR-014**: O tempo de descanso padrão definido em Configurações DEVE ser aplicado automaticamente ao iniciar uma nova Sessão ao Vivo (sem rascunho em andamento), sem interromper nem sobrescrever uma sessão já ativa.
- **FR-015**: Quando a integração externa opcional de WhatsApp estiver configurada no ambiente, a tela de Configurações DEVE exibir o status real da instância (conectada, aguardando QR Code ou desconectada) e oferecer ações para verificar status novamente, conectar/gerar QR Code ou desconectar, tratando falhas de rede de forma graciosa sem afetar o restante do aplicativo.
- **FR-016**: Todos os dados novos deste ciclo (modelos de treino, fichas ativas, personalizações/apelidos do catálogo de exercícios e perfil profissional) DEVEM ser estritamente isolados por conta de professor e NÃO DEVEM modificar nem apagar alunos ou treinos históricos já cadastrados.

### Key Entities *(include if feature involves data)*

- **Modelo de Treino (Template)**: Prescrição reutilizável criada pelo professor, com nome, categoria/divisão, orientação opcional, roteiro estruturado de exercícios e resumo estimado (exercícios, séries, repetições e volume).
- **Ficha Ativa do Aluno**: Sequência ordenada de referências a modelos de treino vinculada a um aluno específico, permitindo acompanhar a rotação de divisões (ex.: A → B → C) e sugerir a próxima sessão.
- **Exercício do Catálogo**: Item de referência contendo nome canônico, grupo muscular primário, grupo muscular secundário opcional, indicador de origem (padrão do sistema ou personalizado pelo professor) e lista de apelidos/sinônimos.
- **Apelido / Alias de Exercício**: Variação textual vinculada a um único nome canônico do catálogo para consolidar histórico e análises sem alterar registros originais.
- **Perfil Profissional e Preferências**: Conjunto de informações da marca do professor (nome de exibição, registro CREF, rede social/Instagram, frase/assinatura padrão e tempo de descanso padrão para novas sessões).
- **Status da Instância de Mensageria Opcional**: Estado atual da conexão externa opcional de WhatsApp (não configurada, desconectada, aguardando QR Code ou conectada).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um professor consegue criar um modelo de treino reutilizável, vinculá-lo à Ficha Ativa de um aluno e carregá-lo pronto na Sessão ao Vivo ou no Parser em menos de 30 segundos (e em 1 clique após configurado).
- **SC-002**: 100% dos alunos com Ficha Ativa e histórico compatível recebem a sugestão correta da próxima divisão na rotação (incluindo retorno automático para a primeira divisão ao fechar o ciclo).
- **SC-003**: Ao cadastrar um apelido para duas ou mais variações de nome no catálogo, 100% das execuções correspondentes aparecem unificadas sob o nome canônico nos gráficos de 1RM, Pareto, Recordes Pessoais, volume por grupo muscular e referência da última sessão, sem alterar nenhum treino original salvo.
- **SC-004**: 100% das sugestões de autocompletar no Parser e na Sessão ao Vivo respondem instantaneamente ao digitar (com e sem acentuação), permitindo inserção rápida ou digitação livre sem bloqueios.
- **SC-005**: Alterações salvas no Perfil Profissional (nome, CREF, Instagram, assinatura e descanso padrão) passam a refletir imediatamente em 100% das novas exportações de cartão, impressões/PDF de relatórios e novas sessões ao vivo, omitindo campos vazios.
- **SC-006**: Zero perda ou alteração de alunos e treinos históricos existentes e 100% de isolamento entre contas de professores diferentes.

## Assumptions

- Todas as entidades deste ciclo pertencem exclusivamente ao professor autenticado (multi-tenant), mantendo o isolamento já estabelecido na aplicação.
- O catálogo inicial de exercícios cobre os principais movimentos de musculação em português (aproximadamente 60–80 exercícios clássicos cobrindo Peito, Costas, Quadríceps, Posterior, Ombros, Braços, Panturrilha, Core), suficiente para valor imediato sem exigir cadastro do zero.
- Os exercícios personalizados, apelidos e grupos musculares editados pelo professor complementam ou sobrepõem a classificação automática por palavras-chave já existente, sem quebrar análises de exercícios ainda não catalogados.
- O tempo de descanso padrão continua dentro dos mesmos limites operacionais já adotados na Sessão ao Vivo (5 a 3.600 segundos, padrão 60 segundos).
- O uso de uma Ficha Ativa sugere a próxima divisão comparando o rótulo da divisão do último treino registrado do aluno com a lista ordenada de divisões da ficha (sem exigir mudança no fluxo normal de salvamento de treinos).
- Os recursos de Avaliação Física, Agenda/Presença, Financeiro e Link/Portal Público do Aluno permanecem escopo exclusivo do Ciclo 3.
