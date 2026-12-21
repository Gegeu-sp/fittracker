# Feature Specification: Resiliência da Sessão ao Vivo e Experiência de Atendimento

**Feature Branch**: `008-session-resilience-and-live-ux`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "Especificar as melhorias S1–S9 identificadas na análise da tela de Sessão de Treino ao Vivo (/session) antes de qualquer implementação de código."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Sessão Resiliente e Proteção contra Erros de Registro (Priority: P1)

Durante um atendimento presencial, o professor precisa confiar que nenhum tempo cronometrado, exercício digitado, anotação ou leitura de frequência cardíaca será perdido caso atualize a tela, troque rapidamente para consultar a ficha de um aluno ou tenha o aplicativo suspenso pelo celular. Além disso, ao concluir e salvar o treino, o sistema deve evitar que o próximo atendimento seja salvo acidentalmente no aluno anterior, e deve alertar claramente sobre qualquer linha digitada fora do padrão que seria ignorada no cálculo do treino.

**Why this priority**: Evitar perda de dados em tempo real durante a aula, impedir gravação de treinos no aluno errado e eliminar perdas silenciosas de séries digitadas resolve os maiores riscos operacionais identificados (`S1`, `S2`, `S5`).

**Independent Test**: Iniciar o cronômetro da sessão, selecionar um aluno, digitar exercícios (incluindo uma linha propositalmente inválida), sair/recarregar a página e confirmar a recuperação integral do rascunho. Em seguida, corrigir a linha, salvar o treino e confirmar que o próximo atendimento não mantém silenciosamente o mesmo aluno selecionado sem aviso.

**Acceptance Scenarios**:

1. **Given** uma sessão ativa com aluno selecionado, cronômetro em andamento, exercícios digitados, anotações ou leituras de frequência cardíaca, **When** a página é recarregada ou o usuário retorna à tela da sessão após consultar outra área, **Then** o sistema restaura o rascunho daquela conta (permitindo retomar exatamente de onde parou ou descartar explicitamente o rascunho).
2. **Given** dois professores diferentes utilizando o mesmo dispositivo em contas distintas, **When** o segundo professor acessa a tela de sessão, **Then** ele não visualiza nem herda o rascunho de sessão pertencente ao primeiro professor.
3. **Given** uma sessão com cronômetro iniciado ou conteúdo ainda não salvo, **When** o usuário tenta fechar ou recarregar a janela, **Then** o sistema solicita confirmação antes de descartar o progresso em andamento.
4. **Given** que o professor concluiu e salvou com sucesso o treino de um aluno, **When** o salvamento termina, **Then** o cronômetro e os dados da aula são limpos e o sistema limpa a seleção do aluno (ou exige confirmação explícita antes de reutilizar o mesmo aluno para um novo atendimento).
5. **Given** que o professor digitou texto de exercícios contendo uma ou mais linhas que não puderam ser interpretadas como exercício ou série válida, **When** o resumo do treino é exibido, **Then** o sistema destaca visualmente as linhas não reconhecidas para que o professor corrija antes de salvar.

---

### User Story 2 - Reaproveitamento Rápido de Treino e Checklist Integrado ao Descanso (Priority: P2)

Para conduzir aulas dinâmicas sem digitar tudo do zero em todo atendimento, o professor quer carregar o último treino registrado do aluno selecionado em um único clique. Durante a execução da aula, o professor também quer marcar cada série ou exercício como concluído e acionar automaticamente o temporizador de descanso configurado ao concluir uma série.

**Why this priority**: Reduz drasticamente o tempo de preparação durante a aula e transforma o temporizador e o registro de exercícios em um fluxo único e fluido (`S3`, `S4`).

**Independent Test**: Selecionar um aluno que já possui treinos salvos, acionar o carregamento do último treino, verificar que o texto é preenchido corretamente e que o resumo de volume bate com o treino anterior. Marcar uma série como concluída com o descanso automático ativado e confirmar o início imediato da contagem regressiva.

**Acceptance Scenarios**:

1. **Given** um aluno selecionado com histórico de treinos registrados, **When** o professor aciona a opção de copiar o último treino desse aluno, **Then** o sistema preenche a área de exercícios com os exercícios, séries, repetições e cargas da última sessão registrada (pedindo confirmação caso já exista texto não salvo).
2. **Given** um aluno selecionado sem treinos anteriores registrados, **When** o professor visualiza a área de sessão, **Then** o sistema informa claramente que não há treino anterior para copiar, sem gerar erro.
3. **Given** exercícios identificados na área de resumo da sessão, **When** o professor marca uma série ou exercício como concluído, **Then** o sistema exibe visualmente o progresso concluído (por exemplo, quantidade de séries concluídas em relação ao total).
4. **Given** a opção de descanso automático ativada, **When** o professor marca uma série como concluída, **Then** o temporizador de descanso inicia automaticamente a contagem regressiva com o tempo configurado.
5. **Given** a opção de descanso automático desativada, **When** o professor marca uma série como concluída, **Then** apenas o estado visual da série é atualizado sem interromper ou reiniciar o descanso em curso.

---

### User Story 3 - Ergonomia Mobile, Descanso Ágil e Telemetria Cardíaca Completa (Priority: P3)

Em celulares na academia, o professor precisa que a tela permaneça acesa durante o atendimento se desejar, que o aviso de fim de descanso não dependa apenas de som (que pode estar no silencioso), e que consiga ajustar o descanso rapidamente em `-15s` ou `+15s` enquanto o cronômetro está rodando. Ao usar um monitor cardíaco compatível, o professor também deseja visualizar a frequência cardíaca mínima além de média e máxima, acompanhar a variação recente durante a aula e reconectar rapidamente ao mesmo sensor caso haja perda momentânea de sinal.

**Why this priority**: Eleva a confiabilidade e a apresentação comercial do aplicativo no uso presencial diário em dispositivos móveis (`S6`, `S7`).

**Independent Test**: Ativar o descanso e testar os botões `-15s` e `+15s` durante a contagem; verificar a opção de manter a tela acesa e o alerta ao finalizar o descanso; confirmar a exibição da frequência cardíaca mínima junto à média, máxima e leituras, a variação recente da sessão e a opção de reconexão rápida quando o sensor é desconectado.

**Acceptance Scenarios**:

1. **Given** um descanso em contagem regressiva, **When** o professor toca em `-15s` ou `+15s`, **Then** o tempo restante é ajustado imediatamente respeitando o limite mínimo e máximo permitido sem reiniciar indevidamente o atendimento.
2. **Given** um dispositivo móvel que oferece suporte ao controle de iluminação de tela, **When** o professor ativa a opção de manter a tela acesa, **Then** o sistema solicita que a tela não apague automaticamente enquanto a sessão permanecer aberta (e desativa a solicitação de forma segura ao desligar a opção ou sair da tela).
3. **Given** o término do tempo de descanso, **When** a contagem chega a zero, **Then** além do feedback visual e sonoro opcional, o sistema aciona alerta tátil (vibração) quando suportado pelo dispositivo.
4. **Given** leituras recebidas do monitor cardíaco na sessão, **When** o painel é atualizado, **Then** o professor visualiza frequência atual, mínima, média, máxima, total de leituras e um indicador visual compacto da variação recente dos batimentos na sessão.
5. **Given** que o sensor cardíaco foi salvo no histórico da sessão ao salvar o treino, **When** o resumo automático é anexado às observações, **Then** ele inclui também a frequência cardíaca mínima registrada (além de média, máxima e número de leituras).
6. **Given** um sensor previamente pareado que perdeu sinal inesperadamente, **When** o status retorna para desconectado, **Then** o sistema mantém os dados coletados e oferece um atalho de reconexão rápida ao mesmo sensor antes de exigir nova busca completa.

---

### User Story 4 - Seleção Qualificada de Aluno e Acessibilidade (Priority: P4)

Ao escolher o aluno na tela de sessão, o professor quer encontrar rapidamente seus alunos ativos, visualizar um resumo discreto de status e objetivo do aluno selecionado para contextualizar o atendimento e navegar confortavelmente por todos os controles com rótulos claros. Além disso, ao editar o tempo de descanso manualmente, o novo valor deve ser aplicado de maneira intuitiva ao sair do campo, sem exigir cliques extras esquecidos.

**Why this priority**: Reduz atrito de usabilidade e melhora a clareza e acessibilidade em bases com muitos alunos (`S8`, `S9`).

**Independent Test**: Abrir o seletor de alunos com mistura de alunos ativos, pausados e inativos; confirmar que ativos aparecem priorizados com indicação clara de status; selecionar um aluno e conferir a exibição resumida de seus objetivos; editar o campo de descanso e sair do campo para confirmar a aplicação automática do valor válido.

**Acceptance Scenarios**:

1. **Given** uma lista contendo alunos ativos, pausados e inativos, **When** o professor abre o seletor de aluno na sessão, **Then** alunos ativos são exibidos primeiro e os demais possuem indicação visual clara de status.
2. **Given** um aluno selecionado na tela de sessão, **When** o aluno possui status ou objetivos cadastrados, **Then** o sistema exibe um resumo compacto dessa informação logo abaixo do seletor.
3. **Given** o campo de tempo de descanso editado pelo professor com um valor válido, **When** o professor sai do campo ou pressiona confirmar, **Then** o valor é validado e aplicado automaticamente ao descanso (ou revertido com aviso claro caso seja inválido).
4. **Given** navegação assistiva ou por teclado na tela de sessão, **When** o usuário foca os campos de aluno, data, exercícios e descanso, **Then** todos os rótulos estão corretamente associados aos respectivos controles interativos.

---

### Edge Cases

- O que acontece se um rascunho restaurado estiver corrompido ou incompleto? O sistema descarta com segurança apenas o rascunho inválido, inicia uma sessão limpa e exibe aviso discreto sem travar a tela.
- O que acontece se o professor iniciar o cronômetro e o dispositivo suspender a aba por vários minutos? Ao retomar, o tempo decorrido deve refletir o tempo real transcorrido desde o início, sem atrasos acumulados.
- O que acontece se o professor trocar o aluno enquanto já há texto de exercícios digitado? O texto existente é preservado (ou o sistema solicita confirmação apenas ao acionar a cópia do último treino do novo aluno para evitar sobrescrita acidental).
- O que acontece se o texto de exercícios tiver linhas em branco, comentários ou cabeçalhos normais versus linhas de série mal formatadas? Linhas em branco não devem gerar falsos alertas de erro; apenas linhas com conteúdo que não puderem ser interpretadas corretamente dentro do formato esperado devem ser sinalizadas como não reconhecidas.
- O que acontece se o dispositivo ou navegador não suportar alerta tátil, controle de tela acesa ou conexão sem fio de frequência cardíaca? O sistema degrada graciosamente, mantendo todos os demais recursos da sessão plenamente operacionais sem exibir erros bloqueantes.
- O que acontece se `-15s` for acionado quando faltam menos de 15 segundos de descanso? O tempo restante é reduzido de forma segura até o limite mínimo (ou encerra suavemente o descanso), sem exibir valores negativos.
- O que acontece quando um professor desloga com um rascunho salvo? O rascunho daquela conta permanece isolado e nunca é exibido para outra conta que entrar no mesmo dispositivo.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001** (`S1`): O sistema MUST persistir automaticamente o estado da sessão ativa (cronômetro da sessão e seu estado em execução/pausado, tempo de descanso configurado, aluno selecionado, data, tipo de treino, texto de exercícios, progresso do checklist, anotações manuais, opção de resumo automático e resumo/histórico recente de frequência cardíaca), isolado por conta autenticada.
- **FR-002** (`S1`): O sistema MUST restaurar o rascunho salvo ao retornar ou recarregar a tela de sessão, oferecendo também uma ação explícita para descartar o rascunho e começar uma nova sessão limpa.
- **FR-003** (`S1`): O sistema MUST solicitar confirmação antes de fechar ou recarregar a página enquanto houver cronômetro ativo ou conteúdo de treino ainda não salvo.
- **FR-004** (`S2`): Após salvar com sucesso o treino de uma sessão, o sistema MUST limpar o rascunho persistido, zerar cronômetro/descanso/leituras de frequência cardíaca e limpar a seleção do aluno (ou apresentar confirmação explícita antes de iniciar outro registro para o mesmo aluno).
- **FR-005** (`S3`): O sistema MUST permitir carregar o último treino registrado do aluno selecionado para preencher rapidamente a entrada de exercícios, pedindo confirmação antes de sobrescrever texto já digitado.
- **FR-006** (`S4`): O sistema MUST permitir marcar séries e exercícios reconhecidos como concluídos durante a sessão e exibir um indicador claro de progresso (séries concluídas / total de séries).
- **FR-007** (`S4`): O sistema MUST oferecer uma opção configurável para iniciar automaticamente o cronômetro de descanso sempre que o professor marcar uma série como concluída.
- **FR-008** (`S5`): O sistema MUST identificar e exibir um alerta visual listando as linhas digitadas que não foram reconhecidas na interpretação do treino, permitindo ao professor corrigi-las antes de salvar.
- **FR-009** (`S6`): O sistema MUST fornecer controles rápidos `-15s` e `+15s` para ajustar o tempo restante do descanso em tempo real sem impedir valores negativos ou acima do limite máximo configurado.
- **FR-010** (`S6`): O sistema MUST oferecer uma opção de manter a tela ativa durante a sessão em dispositivos compatíveis, liberando esse recurso ao desativar a opção ou sair da tela.
- **FR-011** (`S6`): Ao finalizar o tempo de descanso, o sistema MUST acionar alerta visual, alerta sonoro opcional e alerta tátil (vibração) quando disponível no dispositivo.
- **FR-012** (`S7`): O painel de frequência cardíaca MUST exibir a frequência mínima registrada na sessão junto à atual, média, máxima e total de leituras, além de incluir a frequência mínima no resumo automático salvo com o treino.
- **FR-013** (`S7`): O painel de frequência cardíaca MUST apresentar um indicador visual compacto da variação recente dos batimentos coletados durante a sessão (quando houver leituras suficientes).
- **FR-014** (`S7`): Quando um sensor previamente pareado desconectar de forma inesperada, o sistema MUST preservar todas as leituras coletadas e oferecer uma ação de reconexão rápida ao mesmo sensor.
- **FR-015** (`S8`): O seletor de alunos da sessão MUST priorizar alunos ativos no topo, indicar visualmente o status dos demais alunos e exibir um resumo compacto de status e objetivos do aluno selecionado.
- **FR-016** (`S9`): O campo de edição manual de tempo de descanso MUST validar e aplicar automaticamente valores válidos ao perder foco (além de confirmação por tecla ou botão), revertendo e notificando claramente valores inválidos.
- **FR-017** (`S9`): Todos os campos interativos da tela de sessão MUST possuir associação explícita de rótulos acessíveis para leitura e navegação por teclado.

### Key Entities

- **Rascunho de Sessão Ativa**: Representa o estado temporário em andamento de uma única conta de professor, contendo referências de tempo do cronômetro, descanso configurado, aluno selecionado, data, tipo, texto de exercícios, progresso do checklist, notas manuais, preferências da sessão e resumo/amostras recentes de frequência cardíaca.
- **Progresso de Checklist da Sessão**: Conjunto de marcações indicando quais exercícios e séries identificados foram concluídos durante o atendimento atual.
- **Amostra de Frequência Cardíaca**: Leitura individual de batimentos por minuto registrada durante a sessão para cálculo de atual, mínima, média, máxima e exibição da tendência recente.
- **Resumo de Treino Anterior**: Última sessão registrada para o aluno selecionado, usada como ponto de partida opcional para preencher os exercícios da sessão atual.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `100%` dos rascunhos de sessão ativos (cronômetro, texto digitado, aluno, checklist e resumo de batimentos) sobrevivem a um recarregamento de página ou troca de aba dentro da mesma conta, com `0%` de vazamento entre contas diferentes.
- **SC-002**: O professor consegue iniciar uma nova sessão com base no último treino de um aluno recorrente em menos de `10 segundos` usando o carregamento em um clique.
- **SC-003**: `100%` das linhas digitadas com erro de formatação que não sejam reconhecidas passam a gerar aviso visual explícito antes do salvamento do treino.
- **SC-004**: Em fluxos de atendimento consecutivos, a limpeza automática (ou confirmação explícita) do aluno após salvar elimina salvamentos acidentais no aluno anterior durante validação ponta a ponta.
- **SC-005**: Em dispositivos móveis compatíveis, ajustes de `-15s`/`+15s`, alerta tátil ao fim do descanso, opção de manter tela ativa e exibição da frequência cardíaca mínima operam corretamente sem bloquear o uso em navegadores sem suporte a esses recursos opcionais.
- **SC-006**: Todas as verificações automatizadas de lógica pura (persistência/restauração de rascunho, detecção de linhas não reconhecidas, ajuste relativo do descanso, resumo cardíaco com mínimo e cálculo de progresso do checklist) e o processo de compilação da aplicação concluem sem erros.

## Assumptions

- As melhorias preservam integralmente o formato de dados já existente no histórico de treinos e **não exigem** migração de esquema nem exclusão ou alteração de treinos já salvos.
- O armazenamento do resumo automático de duração e frequência cardíaca (incluindo agora `mín`) continua compatível com o campo de observações já suportado pelo histórico de treinos.
- Recursos que dependem de capacidades do dispositivo do usuário (alertas táteis, controle de iluminação de tela e sensores sem fio) são tratados como melhorias progressivas com fallback gracioso quando indisponíveis.
- O histórico visual recente de frequência cardíaca mantém uma janela limitada de leituras recentes durante a sessão para garantir fluidez e leveza em dispositivos móveis.
- A especificação mantém total conformidade com a Constituição do projeto (idioma `pt-BR`, datas locais sem deslocamento de fuso, funções puras testáveis para regras de domínio e isolamento estrito entre contas).
