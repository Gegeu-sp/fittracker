# Feature Specification: Acesso do Aluno com Check-in de Treino e Cronômetro Flutuante na Sessão ao Vivo

**Feature Branch**: `015-student-login-checkin-and-floating-timer`

**Created**: 2026-12-28

**Status**: Draft

**Input**: User description: "/speckit-specify criar a especificação completa (015-student-login-checkin-and-floating-timer), Criação da senha do aluno: prefere a Opção A (Recomendada) — o personal informa e-mail + senha inicial direto na ficha do aluno (via Edge Function do Supabase, aluno já entra na hora sem precisar confirmar e-mail, e o personal pode trocar a senha ou bloquear acesso). Pedidos de origem: cadastrar o aluno para ele ver o treino do dia através de login e senha, onde ele pode ajustar, atualizar e salvar a carga do exercício feito, fazer o check-in do treino com total de séries, repetições e tonelagem seguindo as mesmas regras do parser, salvando o treino no app; além disso, na aba de sessão ao vivo no celular, o cronômetro precisa acompanhar a tela durante a rolagem ou ficar próximo ao Parser Inteligente de Treinos (Sessão) para acionar o descanso sem ficar rolando para cima."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Cadastro e Gestão de Acesso do Aluno pelo Personal (Priority: P1)

O personal trainer precisa conceder ao aluno um acesso próprio com e-mail e senha diretamente na ficha do aluno, permitindo que o aluno entre imediatamente sem precisar confirmar e-mail. O personal também deve poder compartilhar as credenciais iniciais, redefinir a senha ou desativar/reativar o acesso a qualquer momento, mantendo total isolamento de dados entre o espaço do aluno e o painel profissional do personal.

**Why this priority**: Sem a criação controlada de acesso e o isolamento entre contas de personal e de aluno, nenhum fluxo autenticado do aluno pode existir com segurança.

**Independent Test**: Na ficha de um aluno cadastrado, o personal ativa o acesso definindo e-mail e senha inicial (Opção A), copia a mensagem de acesso para envio rápido, entra em uma sessão separada com as credenciais do aluno e confirma que o aluno acessa apenas o próprio espaço — sem ver menu do personal, outros alunos, financeiro, agenda de terceiros ou fotos privadas. Em seguida, o personal redefine a senha e desativa o acesso, confirmando que a credencial antiga e o acesso desativado deixam de funcionar.

**Acceptance Scenarios**:

1. **Given** um aluno cadastrado pelo personal sem acesso criado, **When** o personal abre a seção de acesso na ficha do aluno, confirma o e-mail (pré-preenchido do cadastro), define uma senha inicial válida e confirma a criação, **Then** o acesso do aluno é ativado imediatamente sem exigir confirmação por e-mail e o personal recebe opção de copiar ou enviar as instruções de acesso via WhatsApp.
2. **Given** um aluno com acesso ativo, **When** o personal redefine a senha ou desativa o acesso do aluno, **Then** a nova senha passa a ser exigida no próximo login ou o acesso é bloqueado imediatamente quando desativado (podendo ser reativado depois pelo personal).
3. **Given** um usuário autenticado como aluno, **When** ele entra no aplicativo ou tenta acessar qualquer endereço interno do painel profissional, **Then** o sistema exibe exclusivamente o espaço do aluno e bloqueia acesso ao dashboard profissional, lista de outros alunos, agenda global, financeiro, modelos compartilhados e fotos privadas de avaliação.
4. **Given** um personal autenticado, **When** ele tenta gerenciar o acesso de um aluno, **Then** ele só pode criar, redefinir ou desativar acessos vinculados aos alunos da própria carteira.

---

### User Story 2 - Treino do Dia, Ajuste de Carga e Check-in pelo Aluno (Priority: P1)

Após entrar com e-mail e senha na mesma tela de login do aplicativo, o aluno cai diretamente no seu espaço exclusivo e encontra o treino do dia sugerido automaticamente (com base na aula agendada para hoje e/ou na sequência da sua ficha ativa), podendo também escolher outra divisão da sua ficha. O aluno visualiza a última carga executada em cada exercício, ajusta cargas, repetições (incluindo formatos unilaterais como `10/10`) e séries em controles visuais simples para celular, marca séries concluídas com opção de descanso, acompanha ao vivo os totais de exercícios, séries, repetições e tonelagem com as mesmas regras de cálculo do parser e finaliza o check-in salvando o treino no aplicativo sem alterar os modelos compartilhados do personal.

**Why this priority**: Entrega o valor principal solicitado pelo usuário — autonomia para o aluno registrar seu próprio treino real com cálculo exato de volume e sem depender de digitação técnica.

**Independent Test**: Com um aluno possuindo ficha ativa (ex.: Treinos A e B) e ao menos um treino anterior registrado, entrar como aluno, validar que a divisão sugerida e as cargas anteriores aparecem corretamente, ajustar a carga de um exercício, concluir séries, verificar que o resumo em tempo real (exercícios, séries, repetições e tonelagem em kg) bate exatamente com o cálculo do parser, finalizar o check-in e confirmar que o treino foi gravado no aplicativo sem alterar a ficha-modelo original.

**Acceptance Scenarios**:

1. **Given** um aluno com acesso ativo e ficha ativa configurada, **When** ele realiza login com seu e-mail e senha, **Then** ele é direcionado automaticamente ao espaço do aluno exibindo o treino sugerido para hoje (considerando o agendamento do dia quando existir e, na ausência dele, a próxima divisão da rotação da ficha ativa), além da opção de trocar para outra divisão disponível na sua ficha.
2. **Given** um treino do dia carregado para o aluno, **When** o aluno visualiza os exercícios, **Then** cada exercício exibe a referência da última execução registrada para aquele aluno (quando houver) e controles visuais táteis para ajustar carga (kg), repetições (aceitando valores simples e unilaterais como `10/10`), número de séries e marcar cada série como concluída.
3. **Given** o aluno está ajustando cargas, repetições ou séries no treino do dia, **When** qualquer valor é alterado, **Then** os totais de exercícios, séries, repetições e tonelagem (kg) são recalculados imediatamente seguindo exatamente as mesmas regras de quantificação do parser do aplicativo, sem alterar o modelo de ficha compartilhado do personal.
4. **Given** o aluno preencheu ao menos uma série válida, **When** ele adiciona esforço percebido opcional (escala 1–10) ou observação e aciona **Fazer Check-in / Salvar Treino**, **Then** o treino completo é salvo atomicamente vinculado ao aluno e ao seu personal, identificado como check-in realizado pelo aluno, e passa a servir como referência de carga para o próximo treino.
5. **Given** o aluno já ajustou parte das cargas e marcou séries no treino do dia, **When** ele fecha a tela ou recarrega a página antes de finalizar o check-in, **Then** o rascunho em andamento é preservado localmente para ele retomar sem perder os dados preenchidos.
6. **Given** o aluno aciona o descanso após concluir uma série, **When** o tempo definido encerra, **Then** ele recebe feedback visual e sonoro/vibratório opcional para iniciar a próxima série.

---

### User Story 3 - Cronômetro e Descanso Acompanhando a Tela na Sessão ao Vivo no Celular (Priority: P1)

Durante o uso da aba de Sessão ao Vivo no celular, o personal precisa acionar, pausar, ajustar ou reiniciar o cronômetro da sessão e o temporizador de descanso enquanto preenche exercícios e marca séries no Parser Inteligente de Treinos (Sessão) ou no Checklist, sem precisar rolar a página inteira até o topo toda vez.

**Why this priority**: Resolve diretamente uma dor real e recorrente no uso prático em academia pelo celular, onde a rolagem constante prejudica o ritmo da aula.

**Independent Test**: Abrir a aba de Sessão ao Vivo em tela de celular (largura mobile), iniciar o cronômetro e rolar até o Parser e o Checklist; confirmar que uma barra flutuante compacta aparece automaticamente assim que o cartão principal de cronômetro sai da área visível, permitindo visualizar o tempo da sessão e o descanso, usar `-15s` / `+15s`, iniciar/pausar/reiniciar o descanso e recolher/expandir a barra sem cobrir o campo de texto nem o botão de salvar. Confirmar também que há um botão rápido de descanso junto ao Parser/Checklist e que o monitor cardíaco desconectado ocupa espaço compacto no celular.

**Acceptance Scenarios**:

1. **Given** o personal está na aba de Sessão ao Vivo em tela de celular ou rolou a página em desktop, **When** o cartão principal de cronômetro sai da área visível, **Then** uma barra flutuante compacta permanece acessível na parte inferior exibindo tempo decorrido da sessão, contagem regressiva do descanso com barra de progresso, botões `-15s` e `+15s`, controle de iniciar/pausar/retomar descanso e opção de reiniciar.
2. **Given** a barra flutuante está visível durante a rolagem, **When** o personal rola de volta até o topo onde o cartão principal de cronômetro está visível, **Then** a barra flutuante se oculta automaticamente para evitar duplicidade visual de controles.
3. **Given** o personal precisa digitar no campo do Parser ou clicar em salvar no celular, **When** ele toca na opção de recolher a barra flutuante (ou quando o campo de texto exige espaço), **Then** a barra pode ser reduzida a um botão/indicador mínimo discreto e reexpandida em um toque, sem perder a contagem em andamento nem bloquear o salvamento.
4. **Given** o personal está no bloco do Parser Inteligente de Treinos (Sessão) ou no Checklist de Quantificação, **When** ele aciona o atalho rápido **Descanso** diretamente nesse bloco, **Then** o temporizador de descanso inicia ou reinicia imediatamente com o tempo configurado, mesmo sem marcar uma série no checklist.
5. **Given** o personal acessa a Sessão ao Vivo no celular sem nenhum monitor cardíaco conectado, **When** a tela carrega, **Then** o bloco de monitor cardíaco aparece em formato compacto recolhível (reduzindo a rolagem vertical até o Parser) e expande normalmente ao conectar ou ao tocar para abrir.

---

### User Story 4 - Histórico de Check-ins do Aluno e Visibilidade Imediata para o Personal (Priority: P2)

Após registrar treinos por check-in, o aluno precisa acompanhar seus últimos check-ins e sua consistência recente, enquanto o personal deve ver imediatamente cada treino salvo pelo aluno refletido no dashboard, no histórico, na ficha analítica e nos relatórios — claramente identificado como check-in do aluno.

**Why this priority**: Fecha o ciclo de acompanhamento e engajamento entre personal e aluno, permitindo validar adesão e evolução real de cargas.

**Independent Test**: Após um aluno realizar um check-in (US2), verificar que (a) o aluno visualiza esse treino na sua lista de check-ins recentes com data, foco, séries, repetições e tonelagem e (b) o personal vê o mesmo treino no histórico, na ficha do aluno, nos gráficos de carga/força e no dashboard com identificação clara de origem "Check-in do Aluno".

**Acceptance Scenarios**:

1. **Given** um aluno salvou um ou mais check-ins, **When** ele consulta a área de histórico no próprio espaço, **Then** ele vê a lista dos seus últimos treinos realizados (data, divisão/foco, exercícios, séries, repetições e tonelagem total) e o resumo de sessões nos últimos 30 dias.
2. **Given** um aluno finalizou um check-in, **When** o personal abre o painel profissional (Dashboard, Histórico, Ficha do Aluno ou Relatórios), **Then** o treino salvo pelo aluno aparece imediatamente nos totais, métricas e histórico do personal, identificado como check-in realizado pelo aluno.

---

### Edge Cases

- **Acesso desativado antes ou durante o uso**: Se o personal desativar o acesso do aluno, novas tentativas de login e tentativas de salvar check-in são bloqueadas com mensagem clara orientando o aluno a falar com o personal.
- **E-mail já utilizado por outra conta**: Se o personal tentar criar acesso usando um e-mail já pertencente a outro personal ou a outro aluno, o sistema exibe mensagem explicativa clara e não sobrescreve nem vincula contas incorretamente.
- **Aluno sem ficha ativa configurada**: Quando o aluno entra sem nenhuma divisão vinculada pelo personal, o espaço do aluno exibe uma orientação amigável informando que o personal ainda não configurou a ficha ativa, sem mensagens de erro técnicas, mantendo o histórico anterior visível caso exista.
- **Dois check-ins no mesmo dia**: Se o aluno já registrou um check-in hoje e tentar enviar outro na mesma data, o sistema exibe um aviso amigável de confirmação antes de salvar (permitindo confirmar caso ele tenha treinado em dois períodos).
- **Carga zero ou repetições unilaterais**: Exercícios com peso corporal (`0 kg`) e repetições unilaterais (`10/10`) devem ser aceitos e contabilizados exatamente como no parser do aplicativo; o envio é bloqueado com feedback claro se não houver nenhuma série válida.
- **Isolamento de modelos compartilhados**: Ajustar carga, repetições ou séries no check-in do aluno nunca modifica o modelo de ficha compartilhado do personal nem a prescrição de outros alunos que usam o mesmo modelo.
- **Conflito de espaço com teclado virtual no celular**: Na aba de Sessão ao Vivo em telas pequenas, o espaço inferior da página garante que o último controle e o botão **Salvar Treino da Sessão** fiquem totalmente acessíveis acima da barra flutuante, e o usuário pode recolher a barra em um toque.
- **Falha de conexão ao salvar check-in**: Se a internet falhar durante o envio do check-in, o sistema exibe aviso claro e mantém todas as cargas e séries ajustadas preservadas localmente para o aluno tentar novamente sem perda de dados.
- **Independência do link público existente**: O link público somente-leitura já existente (`/portal/:token`) continua funcionando normalmente e de forma independente do novo acesso autenticado do aluno.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema DEVE permitir que o personal crie um acesso individual para cada aluno diretamente na ficha do aluno, informando e-mail (pré-preenchido com o e-mail cadastrado do aluno) e senha inicial, ativando o login imediatamente sem exigir confirmação prévia de e-mail (Opção A aprovada).
- **FR-002**: O sistema DEVE permitir que o personal copie ou compartilhe as instruções de acesso inicial via WhatsApp, redefina a senha do aluno e desative/reative o acesso do aluno a qualquer momento.
- **FR-003**: O sistema DEVE impedir a criação de acesso com e-mail já associado a outra conta existente e impedir que um personal gerencie acessos de alunos pertencentes a outro personal.
- **FR-004**: O sistema DEVE autenticar alunos e personais pela mesma tela de entrada (e-mail e senha), direcionando automaticamente cada perfil ao seu próprio espaço exclusivo após o login.
- **FR-005**: O sistema DEVE isolar estritamente o acesso do aluno, impedindo visualização ou alteração de dados do painel do personal, de outros alunos, da agenda global, do financeiro, de modelos compartilhados e de fotos privadas de avaliação.
- **FR-006**: O espaço do aluno DEVE exibir o treino sugerido do dia considerando a aula agendada para hoje (quando houver) e, na ausência dela, a próxima divisão prevista na rotação da ficha ativa do aluno.
- **FR-007**: O espaço do aluno DEVE permitir que o aluno alterne livremente entre todas as divisões disponíveis na sua ficha ativa para registrar o treino que está realmente executando no dia.
- **FR-008**: Para cada exercício do treino do dia, o sistema DEVE exibir a referência da última execução registrada para aquele aluno (quando existente) e pré-carregar as cargas de forma a facilitar a progressão individual sem alterar modelos compartilhados.
- **FR-009**: O espaço do aluno DEVE oferecer controles visuais simples e responsivos para ajustar carga (kg), repetições (incluindo formatos unilaterais como `10/10`), número de séries e marcar cada série como concluída, além de adicionar ou remover séries quando necessário, sem exigir que o aluno digite texto técnico no formato do parser.
- **FR-010**: O sistema DEVE calcular e exibir em tempo real, no treino do dia do aluno, os totais de exercícios, séries, repetições e tonelagem/volume total (kg) utilizando exatamente as mesmas regras de cálculo e formatação numérica brasileira do parser do aplicativo.
- **FR-011**: O espaço do aluno DEVE oferecer temporizador de descanso opcional acionável manualmente ou ao marcar uma série como concluída, com opção de alerta sonoro/vibratório e ajuste rápido de tempo.
- **FR-012**: O aluno DEVE poder informar opcionalmente a percepção subjetiva de esforço (PSE 1–10) e observações antes de confirmar o check-in do treino.
- **FR-013**: Ao finalizar o check-in, o sistema DEVE validar que existe ao menos uma série válida, alertar (sem bloquear) caso já exista check-in do aluno na mesma data e persistir o treino completo de forma íntegra e atômica vinculado ao aluno e ao personal, identificando sua origem como check-in do aluno.
- **FR-014**: O check-in salvo pelo aluno NÃO DEVE alterar nenhum modelo de ficha compartilhado e DEVE ficar imediatamente visível para o personal no dashboard, histórico, ficha analítica e relatórios, além de atualizar a referência de carga para o próximo treino do aluno.
- **FR-015**: O sistema DEVE preservar localmente o rascunho em andamento do treino do aluno até a conclusão ou descarte do check-in, e também preservar os dados preenchidos caso ocorra falha de conexão durante o envio.
- **FR-016**: O espaço do aluno DEVE exibir o histórico recente dos próprios treinos/check-ins (data, foco, exercícios, séries, repetições e tonelagem) e contagem de sessões nos últimos 30 dias, sem expor dados financeiros, anotações internas privadas do personal ou fotos de avaliação.
- **FR-017**: Na aba de Sessão ao Vivo (`/session`), o sistema DEVE exibir uma barra flutuante compacta de cronômetro e descanso sempre que o cartão principal de controle de tempo sair da área visível da tela, ocultando-a automaticamente quando o cartão principal voltar a ficar visível.
- **FR-018**: A barra flutuante da Sessão ao Vivo DEVE exibir tempo decorrido da sessão, contagem regressiva do descanso com indicador visual de progresso, botões `-15s` e `+15s`, iniciar/pausar/retomar descanso e reiniciar, mantendo precisão contínua sincronizada com o cartão principal e sem prejudicar a digitação no parser.
- **FR-019**: A barra flutuante da Sessão ao Vivo DEVE permitir recolher e reexpandir em um toque para um formato mínimo discreto e garantir margem inferior suficiente para nunca impedir o acesso aos campos finais ou ao botão de salvar treino no celular.
- **FR-020**: Na aba de Sessão ao Vivo, os blocos de Parser Inteligente de Treinos (Sessão) e Quantificação & Checklist DEVEM incluir um atalho rápido visível para iniciar ou reiniciar o temporizador de descanso com o tempo configurado sem exigir marcação no checklist.
- **FR-021**: Na aba de Sessão ao Vivo em telas pequenas (mobile), o bloco de monitor cardíaco Bluetooth desconectado DEVE ser exibido em formato compacto recolhível para reduzir a rolagem vertical até o Parser, expandindo ao conectar ou ao toque do usuário.
- **FR-022**: Todos os cadastros, treinos, modelos, avaliações, agenda, finanças e links públicos existentes de personais e alunos DEVEM permanecer intactos e funcionando normalmente após a entrega.

### Key Entities *(include if feature involves data)*

- **Conta de Acesso do Aluno**: Vincula exclusivamente um aluno cadastrado pelo personal a uma credencial de login própria, registrando o personal responsável, o status de ativação (ativo/desativado) e datas de criação/atualização.
- **Treino do Dia (Workspace de Check-in)**: Visão personalizada e temporária montada para o aluno autenticado a partir da agenda do dia (quando presente) e das divisões da sua ficha ativa, combinada com as últimas cargas realizadas pelo próprio aluno.
- **Série Ajustada de Check-in**: Unidade de execução editável pelo aluno contendo número de séries, repetições (simples ou unilaterais), carga em kg, marcação de concluída e volume calculado em tempo real.
- **Check-in de Treino Registrado**: Registro definitivo de treino salvo após confirmação do aluno, contendo exercícios, séries, totais agregados (exercícios, séries, repetições e tonelagem), PSE opcional, observações e identificação explícita de origem "Check-in do Aluno".
- **Controle Flutuante de Tempo da Sessão**: Estado compartilhado e contínuo do cronômetro da sessão e do temporizador de descanso exibido de forma alternada entre o cartão principal e a barra flutuante compacta na tela de Sessão ao Vivo.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: O personal consegue criar e ativar o acesso com login e senha de um aluno (Opção A) em menos de 1 minuto diretamente na ficha do aluno, sem etapas de confirmação por e-mail.
- **SC-002**: 100% dos usuários autenticados com perfil de aluno são restritos exclusivamente ao próprio espaço, com zero exposição de dados de outros alunos, painel profissional, financeiro, agenda global ou fotos privadas.
- **SC-003**: O cálculo de total de séries, repetições (incluindo formatos unilaterais) e tonelagem no check-in do aluno apresenta 0% de divergência em relação ao parser oficial do aplicativo nos mesmos conjuntos de séries.
- **SC-004**: O aluno consegue abrir o treino do dia, ajustar cargas de seus exercícios e finalizar o check-in no celular em menos de 2 minutos após o login, sem digitar sintaxe textual técnica.
- **SC-005**: 100% dos check-ins confirmados pelo aluno aparecem imediatamente no histórico, dashboard, ficha analítica e relatórios do personal com identificação clara de origem e sem alterar nenhum modelo de ficha compartilhado.
- **SC-006**: Na aba de Sessão ao Vivo em telas de celular, o personal consegue iniciar, pausar ou ajustar o descanso (`-15s` / `+15s`) em 1 toque a partir de qualquer ponto de rolagem do Parser ou Checklist, reduzindo a zero a necessidade de rolar até o topo da página.
- **SC-007**: A introdução da barra flutuante não causa travamentos ou atraso perceptível durante a digitação no Parser nem impede o clique no botão de salvar treino em telas pequenas.

## Assumptions

- O personal já cadastra previamente os alunos e configura a ficha ativa de cada aluno (recurso existente no aplicativo) para que o aluno tenha treinos sugeridos ao entrar; alunos sem ficha ativa recebem orientação amigável.
- A Opção A foi explicitamente escolhida pelo usuário: o personal define e-mail e senha inicial diretamente na ficha do aluno, com ativação imediata sem confirmação de e-mail, mantendo controle de troca de senha e desativação de acesso.
- O botão de compartilhar credenciais via WhatsApp reutiliza o fluxo opcional já existente (sem exigir integração externa ativa).
- O link público somente-leitura já existente (`/portal/:token`) permanece operando de forma independente e não é substituído nem removido.
- A língua da interface, validações e mensagens segue o padrão do aplicativo (Português pt-BR), com datas exibidas em `dd/MM/yyyy` e números em padrão brasileiro (`8.712 kg`, `10,5 kg`).
- As regras atuais de cálculo de volume/tonelagem (incluindo exercícios unilaterais `10/10`) são preservadas como fonte única de verdade entre Parser, Sessão ao Vivo e Check-in do Aluno.
