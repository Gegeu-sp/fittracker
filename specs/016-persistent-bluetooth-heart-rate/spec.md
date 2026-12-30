# Feature Specification: Monitor Cardíaco Bluetooth Persistente e Reconexão Automática

**Feature Branch**: `016-persistent-bluetooth-heart-rate`

**Created**: 2026-12-30

**Status**: Draft

**Input**: User description: "/speckit-specify para a feature 016-persistent-bluetooth-heart-rate, gere o plano e implemente essa correção completa e suba para o GitHub/Vercel. Problema de origem: sobre o Monitor Cardíaco (Bluetooth) toda vez que eu saio da aba ele desconecta, isso não pode acontecer; às vezes posso ver outra coisa no celular."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Persistência da Conexão ao Navegar Entre Abas Internas (Priority: P1)

Durante uma aula com o monitor cardíaco pareado, o personal trainer precisa consultar outras telas do aplicativo (como ficha de alunos, agenda, modelos, histórico ou relatórios) sem perder a conexão nem interromper a coleta de batimentos cardíacos (BPM).

**Why this priority**: Elimina a causa imediata do problema — hoje o monitor é desconectado propositalmente sempre que o usuário sai da tela de Sessão ao Vivo ou troca o rascunho/modelo carregado.

**Independent Test**: Conectar um monitor cardíaco na tela de Sessão ao Vivo, navegar para Alunos, Agenda e Dashboard, aguardar alguns segundos e retornar à Sessão ao Vivo; confirmar que o sensor permaneceu conectado sem interrupção e continuou acumulando leituras, média, mínima e máxima.

**Acceptance Scenarios**:

1. **Given** um monitor cardíaco conectado na Sessão ao Vivo, **When** o personal navega para qualquer outra tela interna do aplicativo, **Then** a conexão com o sensor permanece ativa e as leituras de BPM continuam sendo registradas em segundo plano.
2. **Given** um monitor cardíaco conectado na Sessão ao Vivo, **When** o personal carrega um modelo de treino ou descarta o rascunho da sessão, **Then** a conexão com o sensor não é encerrada.
3. **Given** um monitor cardíaco conectado, **When** o personal retorna à tela de Sessão ao Vivo, **Then** os valores atuais, mínima, média, máxima, contagem de leituras e variação recente aparecem exatamente atualizados.

---

### User Story 2 - Reconexão Automática ao Alternar para Outro Aplicativo ou Aba no Celular (Priority: P1)

Quando o personal minimiza o navegador, abre outro aplicativo no celular (como WhatsApp) ou bloqueia a tela temporariamente e retorna ao FitTracker, o sistema deve manter a conexão sempre que o dispositivo permitir e, caso o sistema operacional tenha suspendido o enlace Bluetooth, reconectar automaticamente de forma silenciosa sem exigir novo pareamento manual nem perder os batimentos já registrados.

**Why this priority**: Atende diretamente ao cenário real de uso no celular descrito pelo usuário ("às vezes posso ver outra coisa no celular").

**Independent Test**: Com o monitor conectado, simular perda involuntária de sinal ou retorno de foco/visibilidade da aba; confirmar que o sistema entra em estado de reconexão automática com tentativas espaçadas, reconecta sem abrir seletor manual de dispositivo quando disponível e preserva 100% do histórico de BPM coletado.

**Acceptance Scenarios**:

1. **Given** um monitor cardíaco conectado, **When** ocorre uma desconexão involuntária (ex.: suspensão temporária ao abrir outro aplicativo ou perda momentânea de sinal), **Then** o aplicativo preserva o histórico de BPM já coletado, exibe estado **Reconectando...** e tenta restabelecer a conexão automaticamente em intervalos progressivos.
2. **Given** o aplicativo está em estado de reconexão ou desconectado após queda involuntária, **When** o usuário retorna para a aba do FitTracker no celular ou computador, **Then** o aplicativo dispara imediatamente uma nova tentativa silenciosa de reconexão ao último sensor autorizado.
3. **Given** todas as tentativas automáticas falham (ex.: cinta desligada ou fora de alcance), **When** o limite de tentativas é atingido, **Then** o estado muda para **Desconectado**, o histórico de BPM permanece preservado e o usuário recebe um único aviso amigável com o botão **Reconectar** pronto para 1 toque.
4. **Given** o usuário já possui leituras em andamento na sessão ao vivo, **When** reabre a tela de Sessão ao Vivo com rascunho salvo, **Then** as leituras vivas em memória nunca são sobrescritas por dados mais antigos do rascunho.

---

### User Story 3 - Indicador Vivo no Cabeçalho e Desconexão Apenas Explícita (Priority: P2)

Quando o personal está fora da tela de Sessão ao Vivo com um monitor cardíaco ativo ou tentando reconectar, ele precisa ver rapidamente no topo da tela que o monitoramento continua ativo e poder voltar à sessão em 1 toque. A desconexão só deve acontecer quando o usuário clicar explicitamente em **Desconectar Sensor** ou encerrar a sessão da conta (sair do aplicativo).

**Why this priority**: Dá visibilidade e confiança de que a cinta continua sendo monitorada em segundo plano enquanto o professor consulta outras telas.

**Independent Test**: Com o monitor conectado, navegar para outra tela (ex.: Dashboard ou Alunos) e confirmar o indicador discreto com o BPM atual no cabeçalho; clicar no indicador e verificar retorno direto para a Sessão ao Vivo; clicar em **Desconectar Sensor** e confirmar que o sistema não tenta reconectar automaticamente após uma desconexão manual.

**Acceptance Scenarios**:

1. **Given** o monitor cardíaco está conectado ou reconectando e o usuário está fora da Sessão ao Vivo, **When** ele visualiza qualquer tela interna do painel, **Then** o cabeçalho exibe um indicador compacto com o BPM atual (ou **Reconectando...**) que leva diretamente à Sessão ao Vivo ao ser tocado.
2. **Given** o monitor cardíaco está conectado ou em tentativa de reconexão, **When** o usuário clica explicitamente em **Desconectar Sensor**, **Then** qualquer tentativa automática pendente é cancelada, o sensor é desconectado e nenhuma reconexão automática é disparada ao trocar de aba ou foco.
3. **Given** o monitor cardíaco está conectado, **When** o usuário encerra sua conta (Sair), **Then** a conexão Bluetooth é encerrada e limpa imediatamente para não vazar estado para outra conta.

---

### Edge Cases

- **Desconexão manual vs involuntária**: Clicar em **Desconectar Sensor** deve cancelar temporizadores de reconexão e impedir que o retorno de foco da aba religue o sensor sem consentimento.
- **Múltiplas quedas rápidas consecutivas**: Tentativas simultâneas de reconexão não devem se sobrepor nem gerar rajadas de avisos (apenas uma tentativa ativa por vez e notificação final única se esgotar tentativas).
- **Sistema operacional encerra o navegador em segundo plano**: Se o navegador for completamente encerrado pelo celular após muito tempo em outro app, o aplicativo tenta recuperar o dispositivo previamente autorizado (quando suportado pelo navegador) e, caso não seja possível, mantém todas as médias salvas no rascunho da sessão e oferece reconexão em 1 toque.
- **Troca de navegador/dispositivo sem suporte Bluetooth**: O aplicativo continua exibindo degradação graciosa sem erros nem impacto nas demais funções da Sessão ao Vivo.
- **Troca de usuário/logout**: Ao sair da conta, a conexão Bluetooth e o identificador do último sensor salvo são encerrados/limpos.
- **Médias zeradas manualmente**: Clicar em **Zerar Médias** limpa apenas as estatísticas de BPM sem derrubar a conexão com a cinta.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema DEVE manter a conexão com o monitor cardíaco ativa de forma persistente durante toda a navegação entre telas internas do painel do personal.
- **FR-002**: O sistema NÃO DEVE desconectar o monitor cardíaco ao carregar modelos de treino, repetir treinos ou descartar rascunhos na Sessão ao Vivo.
- **FR-003**: O sistema DEVE continuar acumulando leituras de BPM (atual, mínima, média, máxima, contagem e amostras recentes) enquanto o usuário estiver em qualquer tela interna.
- **FR-004**: Em caso de desconexão involuntária, o sistema DEVE preservar todo o histórico de BPM coletado, exibir o estado **Reconectando...** e executar tentativas automáticas com intervalo progressivo limitado.
- **FR-005**: Quando o usuário retornar para a aba ou janela do aplicativo após olhar outro app/aba, o sistema DEVE tentar reconectar imediatamente de forma silenciosa ao último sensor autorizado, desde que não tenha havido desconexão manual.
- **FR-006**: Quando o navegador suportar recuperação de dispositivos previamente autorizados após recarga da página, o sistema DEVE tentar reatar a conexão ao último sensor salvo nesta sessão.
- **FR-007**: Ao esgotar as tentativas automáticas sem sucesso, o sistema DEVE retornar ao estado **Desconectado**, manter o histórico de BPM preservado, permitir reconexão em 1 toque e exibir um único aviso claro.
- **FR-008**: A desconexão manual (**Desconectar Sensor**) e o encerramento da conta (**Sair**) DEVEM cancelar qualquer reconexão automática pendente e encerrar o vínculo ativo com o sensor.
- **FR-009**: Fora da tela de Sessão ao Vivo, o cabeçalho do painel DEVE exibir um indicador compacto e clicável quando o sensor estiver conectado (mostrando o BPM atual) ou reconectando, direcionando de volta à Sessão ao Vivo em um toque.
- **FR-010**: Leituras vivas coletadas na sessão ativa NÃO DEVEM ser sobrescritas por resumos antigos carregados do rascunho ao retornar para a Sessão ao Vivo.

### Key Entities *(include if feature involves data)*

- **Sessão Persistente de Monitor Cardíaco**: Estado global mantido durante toda a sessão autenticada do personal, contendo status da conexão (`indisponível`, `desconectado`, `conectando`, `reconectando`, `conectado`), nome do sensor, possibilidade de reconexão e histórico acumulado de BPM.
- **Política de Reconexão Automática**: Sequência limitada de intervalos progressivos entre tentativas automáticas de restabelecer o sinal após queda involuntária ou retorno de foco.
- **Identificador do Último Sensor da Sessão**: Referência temporária não sensível ao dispositivo previamente autorizado para viabilizar tentativa silenciosa de reconexão após recarga da aba.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% das navegações entre abas internas do painel mantêm o monitor cardíaco conectado sem perda de nenhuma amostra de BPM.
- **SC-002**: Ao carregar um modelo ou descartar um rascunho na Sessão ao Vivo, 0 desconexões acidentais ocorrem no sensor em uso.
- **SC-003**: Em quedas involuntárias temporárias (ex.: alternância rápida para outro aplicativo), o aplicativo inicia reconexão automática imediatamente ao retornar à aba e restabelece o estado sem abrir seletor manual quando o sensor estiver ao alcance.
- **SC-004**: Ao esgotar tentativas automáticas, 100% do histórico de BPM coletado até a queda permanece intacto para salvamento junto ao treino.
- **SC-005**: Estando fora da Sessão ao Vivo, o personal consegue verificar o BPM ao vivo e retornar à sessão em exatamente 1 toque pelo cabeçalho.

## Assumptions

- A funcionalidade aplica-se ao painel autenticado do personal trainer, onde o monitor cardíaco Bluetooth é utilizado durante as aulas.
- O navegador do usuário permanece sujeito às políticas de economia de energia do sistema operacional caso o processo inteiro do aplicativo/navegador seja encerrado em segundo plano por longos períodos; nesse cenário extremo, preserva-se o histórico e viabiliza-se reconexão rápida em 1 toque.
- Nenhuma alteração de banco de dados, migração SQL ou nova dependência externa é necessária.
- A interface segue o padrão Português (pt-BR) do FitTracker.
