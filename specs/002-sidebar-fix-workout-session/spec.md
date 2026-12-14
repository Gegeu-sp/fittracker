# Feature Specification: Correção da Barra Lateral e Aba de Sessão de Treino ao Vivo

**Feature Branch**: `002-sidebar-fix-workout-session`

**Created**: 2026-12-14

**Status**: Draft

**Input**: User description: "arrumar sidebar lateral verificar erro e deixar funcional. alem, disso sem quabrar o app, criar uma aba de sessão de treino onde tera cronometro da sessão, tempo de descanso editavel, monitor cardiaco via bluetooth, um local para Parser Inteligente de Treinos, salvar o treino de acordo com a aluno, quantificar o volume do treino seguindo os parametros do Parser, esta aba é para o professor controlar a sessão e ja salvar de acordo com o aluno ja cadastrado"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Barra Lateral Funcional, Alinhada e Acessível em Desktop e Mobile (Priority: P1)

Como personal trainer, ao navegar pelo aplicativo no computador ou no celular, quero que a barra lateral funcione sem cortes, sobreposições ou elementos quebrados — tanto aberta quanto recolhida —, permitindo abrir e fechar o menu facilmente em qualquer tamanho de tela e acessar todas as abas existentes mais a nova aba "Sessão de Treino".

**Why this priority**: A barra lateral é o ponto central de navegação do sistema; erros visuais no modo recolhido, textos cortados nos itens de menu e ausência de controle para abrir o menu em telas menores bloqueiam diretamente o uso diário do aplicativo.

**Independent Test**: Pode ser testado independentemente navegando entre todas as abas em desktop (alternando entre barra expandida e recolhida) e em tela móvel (abrindo a gaveta de navegação, clicando em uma aba e verificando o fechamento automático e o destaque correto do item ativo).

**Acceptance Scenarios**:

1. **Given** o personal trainer está em uma tela desktop com a barra lateral expandida, **When** visualiza os itens do menu principal e o resumo rápido, **Then** todos os títulos, descrições e ícones ficam completamente visíveis, alinhados e sem corte vertical ou horizontal, com destaque claro para a página atual.
2. **Given** o personal trainer aciona o botão para recolher a barra lateral em desktop, **When** a barra entra no modo recolhido, **Then** os blocos textuais extensos (título da marca, resumo rápido e rodapé textual) são ocultados de forma limpa, permanecendo ícones centralizados com identificação ao passar o cursor e o controle para expandir novamente sem deformação visual.
3. **Given** o personal trainer acessa o sistema em uma tela móvel ou estreita, **When** visualiza qualquer página autenticada, **Then** existe um botão visível e acessível no topo da área principal para abrir o menu lateral, e ao selecionar qualquer aba a gaveta fecha automaticamente exibindo a página escolhida.
4. **Given** a barra lateral atualizada está em funcionamento, **When** o personal trainer clica em cada uma das abas existentes (Dashboard, Alunos, Sessão de Treino, Parser de Treinos, Histórico, Relatórios e Configurações), **Then** todas abrem corretamente sem quebrar fluxos ou rotas já existentes.

---

### User Story 2 - Controle de Tempo da Sessão: Cronômetro Geral e Descanso Editável (Priority: P1)

Como personal trainer conduzindo um atendimento presencial ou online, quero abrir a aba "Sessão de Treino" para controlar o tempo total da aula em um cronômetro contínuo e gerenciar intervalos de descanso editáveis entre séries com alertas claros ao finalizar cada descanso.

**Why this priority**: Controlar a duração total da aula e os intervalos de descanso entre séries é a rotina operacional imediata durante o treino do aluno, agregando agilidade prática ao acompanhamento.

**Independent Test**: Pode ser testado independentemente abrindo a aba "Sessão de Treino", iniciando/pausando/retomando/zerando o cronômetro geral da sessão e configurando tempos personalizados de descanso (por exemplo, 45s, 60s, 90s e 120s), verificando a contagem regressiva, edição rápida e notificação ao término do intervalo.

**Acceptance Scenarios**:

1. **Given** o personal trainer abre a aba "Sessão de Treino", **When** inicia o cronômetro da sessão, **Then** o tempo decorrido avança continuamente segundo a segundo (formato horas, minutos e segundos), podendo ser pausado, retomado e zerado a qualquer momento sem perder o texto do treino digitado.
2. **Given** o personal trainer deseja controlar o intervalo entre séries, **When** edita manualmente o tempo de descanso desejado (em segundos ou minutos e segundos) ou seleciona um atalho rápido de tempo e inicia a contagem regressiva, **Then** o temporizador exibe o tempo restante de forma clara, permite pausar, retomar ou reiniciar e notifica visualmente (e com alerta sonoro opcional) quando o descanso chega a zero.
3. **Given** o temporizador de descanso terminou ou foi pausado, **When** o personal trainer ajusta o valor para um novo tempo de descanso (por exemplo, de 60s para 90s), **Then** o próximo ciclo de descanso utiliza imediatamente o novo tempo configurado.

---

### User Story 3 - Parser Inteligente Integrado, Quantificação de Volume e Salvamento por Aluno (Priority: P1)

Como personal trainer, dentro da própria aba "Sessão de Treino", quero selecionar um aluno já cadastrado, anotar os exercícios executados usando os mesmos padrões do Parser Inteligente de Treinos, visualizar a quantificação exata do volume da sessão (exercícios, séries, repetições e carga total em kg) e salvar o treino diretamente no histórico desse aluno sem precisar alternar de aba.

**Why this priority**: Centraliza a condução da aula e o registro estruturado do treino em um único lugar, garantindo precisão no cálculo de volume conforme os parâmetros do Parser e atualização imediata do histórico e do Painel Principal.

**Independent Test**: Pode ser testado independentemente selecionando um aluno cadastrado na aba "Sessão de Treino", inserindo exercícios nos formatos suportados (incluindo unilaterais como `10/10` e decimais com vírgula), conferindo que a quantificação de exercícios, séries, repetições e volume total coincide 100% com o Parser Inteligente de Treinos e salvando a sessão para verificar sua aparição imediata no Histórico do aluno e no Painel Principal.

**Acceptance Scenarios**:

1. **Given** o personal trainer está na aba "Sessão de Treino", **When** seleciona um aluno já cadastrado, define data (padrão data atual) e tipo opcional de treino e digita os exercícios executados nos formatos suportados pelo Parser, **Then** o sistema estrutura os exercícios e quantifica com exatidão total de exercícios, total de séries, total de repetições (inclusive unilaterais como `10/10`) e volume total em kg seguindo exatamente os mesmos parâmetros do Parser Inteligente de Treinos.
2. **Given** o treino da sessão foi quantificado e há um aluno cadastrado selecionado, **When** o personal trainer aciona "Salvar Treino", **Then** o treino completo (exercícios, séries, repetições, volume e resumo opcional da sessão nas observações) é salvo vinculado àquele aluno, recebe confirmação clara de sucesso e passa a refletir imediatamente no Histórico de Treinos e no Painel Principal.
3. **Given** o personal trainer tenta salvar a sessão sem aluno selecionado ou sem exercícios reconhecidos, **When** aciona "Salvar Treino", **Then** o sistema impede o salvamento incompleto e informa claramente qual dado precisa ser preenchido.
4. **Given** a nova aba "Sessão de Treino" está disponível, **When** o personal trainer utiliza a aba independente "Parser de Treinos", **Then** ela continua operando integralmente com todos os seus recursos (incluindo visualização alinhada, edição, Story e WhatsApp) sem regressões.

---

### User Story 4 - Monitor Cardíaco via Bluetooth durante a Sessão (Priority: P2)

Como personal trainer, durante a sessão de treino na aba "Sessão de Treino", quero conectar um sensor/cinta de frequência cardíaca via Bluetooth compatível para acompanhar os batimentos por minuto (BPM) do aluno em tempo real, visualizar estatísticas básicas da sessão (BPM atual, médio e máximo) e desconectar com segurança ao encerrar, sem que a ausência de sensor ou de suporte Bluetooth no navegador impeça o uso da aba.

**Why this priority**: Complementa o controle ao vivo da sessão de força com feedback imediato de esforço/recuperação entre séries, permanecendo completamente opcional para não bloquear o fluxo principal de registro de treino.

**Independent Test**: Pode ser testado independentemente clicando em conectar monitor cardíaco em um navegador compatível com Bluetooth (pareando um sensor cardíaco padrão ou validando o estado conectado/desconectado com leituras em BPM) e também abrindo a aba em um navegador sem suporte a Bluetooth para confirmar mensagem orientativa clara e funcionamento integral dos demais controles da sessão.

**Acceptance Scenarios**:

1. **Given** o personal trainer utiliza um navegador com suporte a Bluetooth e possui um sensor cardíaco ligado por perto, **When** clica em conectar monitor cardíaco e seleciona o dispositivo, **Then** o sistema exibe o status conectado, o nome do sensor, o valor de BPM atualizado em tempo real e os indicadores de BPM médio e máximo da sessão atual.
2. **Given** o monitor cardíaco está conectado durante a sessão, **When** o personal trainer clica em desconectar ou o sensor perde sinal/sai de alcance, **Then** o status muda claramente para desconectado com aviso amigável e opção de reconectar, sem travar o cronômetro nem perder os exercícios digitados.
3. **Given** o personal trainer acessa a aba em um navegador ou dispositivo sem suporte a conexão Bluetooth direta, **When** visualiza o painel do monitor cardíaco, **Then** vê uma mensagem clara explicando a indisponibilidade do recurso naquele navegador enquanto cronômetro, descanso, parser, quantificação de volume e salvamento funcionam normalmente.

---

### Edge Cases

- **Alternância rápida entre recolher/expandir na barra lateral**: os rótulos, ícones e o espaçamento da área principal ajustam-se sem deixar áreas sobrepostas nem cortes de texto.
- **Navegação em mobile com menu aberto**: ao tocar em qualquer link da barra lateral no celular, o menu fecha automaticamente para não cobrir a página selecionada.
- **Tempo de descanso editado com valor inválido (zero, negativo ou texto não numérico)**: o sistema impede valores inválidos e orienta ou restaura um valor mínimo positivo seguro antes de iniciar a contagem.
- **Cronômetro ou descanso em andamento enquanto o professor digita no Parser integrado**: a atualização a cada segundo dos relógios não perde foco nem apaga o texto sendo digitado na área de exercícios.
- **Cancelamento da janela de pareamento Bluetooth pelo usuário**: se o professor fechar o seletor de dispositivos sem escolher um sensor, o painel retorna silenciosamente ao estado desconectado sem mensagem de erro alarmante.
- **Desconexão inesperada do sensor Bluetooth**: o histórico de BPM médio/máximo já coletado na sessão permanece visível até a sessão ser reiniciada, com aviso discreto de desconexão.
- **Treino da sessão com formatos variados (unilaterais `10/10`, decimais com vírgula `57,5kg`, 1 a 25+ exercícios)**: a quantificação de volume e o salvamento mantêm paridade exata com o Parser Inteligente de Treinos.
- **Falha de rede ou modo offline ao tentar salvar a sessão**: os dados digitados na sessão NÃO são descartados em caso de erro ao salvar, permitindo nova tentativa assim que a conexão retornar.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema DEVE corrigir o comportamento visual e funcional da barra lateral de navegação em telas desktop (tanto expandida quanto recolhida), garantindo que itens do menu tenham altura adequada sem cortar título ou descrição e que blocos textuais extensos sejam ocultados de forma limpa no modo recolhido.
- **FR-002**: O sistema DEVE exibir dicas visuais identificando cada item da barra lateral quando ela estiver recolhida no modo somente ícones.
- **FR-003**: O sistema DEVE fornecer um controle visível e acessível para abrir a barra lateral em telas móveis/estreitas e fechar automaticamente o menu móvel após o usuário selecionar um destino de navegação.
- **FR-004**: O sistema DEVE incluir a nova aba **"Sessão de Treino"** na barra lateral de navegação, preservando intactas todas as abas, rotas e funcionalidades já existentes do aplicativo.
- **FR-005**: A aba "Sessão de Treino" DEVE oferecer um cronômetro de sessão com ações de iniciar, pausar/retomar e zerar, exibindo o tempo total decorrido em formato claro (`HH:MM:SS`).
- **FR-006**: A aba "Sessão de Treino" DEVE oferecer um temporizador de descanso editável onde o professor possa definir manualmente a duração desejada, escolher atalhos rápidos de tempo, iniciar, pausar/retomar, reiniciar e receber alerta visual (e sonoro opcional) ao término da contagem regressiva.
- **FR-007**: A aba "Sessão de Treino" DEVE oferecer um painel de monitor cardíaco via Bluetooth capaz de conectar-se a sensores padrão de frequência cardíaca, exibir o status de conexão, nome do dispositivo, BPM em tempo real, BPM médio e BPM máximo da sessão, além de permitir desconexão manual e tratar desconexões inesperadas.
- **FR-008**: O painel de monitor cardíaco DEVE detectar ausência de suporte a Bluetooth no navegador/dispositivo e degradar graciosamente com mensagem orientativa clara, mantendo 100% operacionais os demais recursos da aba.
- **FR-009**: A aba "Sessão de Treino" DEVE permitir selecionar qualquer aluno já cadastrado, informar a data da sessão (padrão data local atual) e definir um tipo/título opcional de treino.
- **FR-010**: A aba "Sessão de Treino" DEVE incorporar a área do Parser Inteligente de Treinos aceitando exatamente os mesmos formatos textuais já suportados (variação de carga, carga constante, unilateral `10/10`, drop-set, formato tradicional e decimais com vírgula).
- **FR-011**: A aba "Sessão de Treino" DEVE quantificar automaticamente ou sob ação explícita o total de exercícios, séries totais, repetições totais e volume total (kg) seguindo exatamente as mesmas regras de cálculo do Parser Inteligente de Treinos.
- **FR-012**: A aba "Sessão de Treino" DEVE permitir salvar o treino estruturado vinculado ao aluno cadastrado selecionado, preservando os dados digitados em caso de falha de rede e atualizando imediatamente o Histórico de Treinos e o Painel Principal após o salvamento bem-sucedido.
- **FR-013**: Ao salvar uma sessão de treino, o sistema DEVE permitir incluir automaticamente nas observações do treino um resumo editável da sessão (como duração registrada no cronômetro e resumo de BPM quando houver leitura Bluetooth), sem alterar nem quebrar o formato dos treinos já existentes.
- **FR-014**: O cronômetro de sessão e o temporizador de descanso NÃO DEVEM interferir na digitação do professor na área do Parser integrado nem causar perda de estado ao pausar/retomar os temporizadores.

### Key Entities

- **Sessão de Treino Ativa**: Estado operacional conduzido pelo professor contendo aluno selecionado, data local, tipo opcional, tempo acumulado do cronômetro da sessão, texto e resultado estruturado dos exercícios e observações da sessão.
- **Temporizador de Descanso**: Controle de contagem regressiva configurado pelo professor contendo duração editável alvo (em segundos), tempo restante atual, estado (parado, em execução, pausado ou finalizado) e preferência de alerta sonoro.
- **Leitura de Monitor Cardíaco**: Estado da conexão Bluetooth auxiliar contendo status (indisponível, desconectado, conectando, conectado), nome do dispositivo pareado, último valor de BPM recebido e agregados simples da sessão (BPM médio, BPM máximo e quantidade de leituras).
- **Treino Registrado da Sessão**: Registro persistido vinculado a um aluno cadastrado, composto pela lista ordenada de exercícios, séries, repetições, carga e totais consolidados de volume (idênticos aos parâmetros do Parser), acrescido das observações opcionais da sessão.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% dos itens da barra lateral ficam legíveis, alinhados e clicáveis tanto no estado expandido quanto no recolhido em desktop, e o menu lateral pode ser aberto e fechado sem falhas em 100% das telas móveis testadas.
- **SC-002**: 100% das abas e fluxos pré-existentes (Dashboard, Alunos, Parser de Treinos, Histórico, Relatórios e Configurações) permanecem funcionais sem regressões após a correção da barra lateral e a adição da aba "Sessão de Treino".
- **SC-003**: 100% dos cálculos de quantificação de volume (exercícios, séries, repetições simples/unilaterais e volume em kg) produzidos na aba "Sessão de Treino" coincidem exatamente com os valores calculados pela aba "Parser de Treinos" para as mesmas entradas.
- **SC-004**: O personal trainer consegue conduzir uma sessão (iniciar cronômetro, disparar e editar um descanso, anotar exercícios no Parser integrado, revisar o volume quantificado e salvar o treino vinculado ao aluno) em um único fluxo contínuo na aba "Sessão de Treino", visualizando o novo registro imediatamente no Histórico e no Painel Principal sem recarregar a página.
- **SC-005**: Em navegadores sem suporte a Bluetooth ou sem sensor pareado, a aba "Sessão de Treino" exibe orientação clara em menos de 1 segundo e mantém 100% das funções de cronômetro, descanso, parser, quantificação de volume e salvamento operacionais sem erros.
- **SC-006**: Em navegadores compatíveis com Bluetooth, o sensor cardíaco conecta-se e atualiza o BPM na tela continuamente sem interromper o cronômetro nem a digitação de exercícios, lidando com desconexões sem travamentos.

## Assumptions

- **Escopo do Monitor Cardíaco e Alinhamento Constitucional (Princípio VI)**: O monitor cardíaco via Bluetooth solicitado atua estritamente como painel auxiliar de acompanhamento ao vivo durante a sessão de treinamento de força (leitura em tempo real + BPM médio/máximo da sessão), sem introduzir módulos separados de cardio, zonas fisiológicas avançadas ou novas tabelas de fisiologia. Caso se decida formalizar a ampliação de escopo na Constituição, uma emenda PATCH/MINOR poderá ser registrada via `/speckit-constitution`.
- **Compatibilidade sem alteração destrutiva de dados**: Os treinos salvos pela aba "Sessão de Treino" reutilizam a mesma estrutura já existente de treinos vinculados a alunos cadastrados; a duração da sessão e o resumo opcional de BPM (quando coletado) são registrados nas observações do treino de forma legível e editável pelo professor, sem quebrar registros antigos nem relatórios existentes.
- **Compatibilidade de navegadores para Bluetooth**: A conexão direta com cintas/sensores cardíacos Bluetooth (perfil padrão de frequência cardíaca) depende de contexto seguro (HTTPS ou ambiente local) e navegadores com suporte ao recurso (como Chrome/Edge em desktop e Android). Navegadores sem suporte recebem degradação graciosa informativa.
- **Manutenção da aba independente "Parser de Treinos"**: A aba "Parser de Treinos" permanece ativa e inalterada em suas capacidades (incluindo geração de cartão Story IG e envio via WhatsApp); a nova aba "Sessão de Treino" foca no controle ao vivo da aula e no salvamento rápido vinculado ao aluno.
- **Persistência durante a sessão**: Os controles de cronômetro, descanso e texto da sessão permanecem consistentes enquanto o professor trabalha na aba "Sessão de Treino"; sincronização em segundo plano entre dispositivos distintos está fora do escopo desta entrega.
