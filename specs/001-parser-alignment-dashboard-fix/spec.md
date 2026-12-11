# Feature Specification: Alinhamento Universal do Parser de Treinos e Estabilidade do Painel Principal

**Feature Branch**: `001-parser-alignment-dashboard-fix`

**Created**: 2026-12-11

**Status**: Draft

**Input**: User description: "Refatorar WorkoutParser.tsx para que independente de quantidade de exercicios o parser seja feito alinhado , corrigir setState em render no Dashboard.tsx."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Apresentação e Exportação Alinhadas para Qualquer Quantidade de Exercícios (Priority: P1)

Como personal trainer, ao processar um treino no Parser de Treinos — seja um treino curto (1 a 3 exercícios), padrão (4 a 9 exercícios) ou extenso (10 a 20 ou mais exercícios) —, quero que tanto a visualização do resultado na tela quanto o cartão visual exportado para compartilhamento (Story e WhatsApp) mantenham todos os exercícios, métricas (séries, repetições e carga/volume em kg), resumo total e rodapé perfeitamente alinhados, legíveis e sem cortes ou sobreposições.

**Why this priority**: É a entrega mais visível do aplicativo para o aluno; cortes de exercícios, desalinhamento de colunas ou sobreposição do rodapé na imagem gerada comprometem diretamente a clareza do treino e a qualidade percebida do acompanhamento.

**Independent Test**: Pode ser testado independentemente processando descrições de treino com 1, 3, 6, 10, 15 e 20 exercícios (incluindo nomes curtos, nomes longos e séries unilaterais), conferindo o alinhamento visual na tela do Parser e baixando o cartão visual gerado para verificar ausência de cortes, sobreposições ou deslocamento entre colunas.

**Acceptance Scenarios**:

1. **Given** um treino curto (1 a 3 exercícios), **When** o personal trainer processa o treino e visualiza o resultado na tela e no cartão exportado, **Then** o cabeçalho, a lista de exercícios, o bloco de resumo e o rodapé aparecem equilibrados e alinhados, sem vazios desproporcionais nem desalinhamento entre colunas de métricas.
2. **Given** um treino padrão (4 a 9 exercícios), **When** o personal trainer processa o treino e gera o cartão de compartilhamento, **Then** cada exercício exibe nome à esquerda e métricas (séries, repetições e kg) alinhadas verticalmente entre si em colunas uniformes, com resumo e rodapé íntegros.
3. **Given** um treino extenso (10, 15 ou 20+ exercícios), **When** o personal trainer processa o treino e gera o cartão de compartilhamento, **Then** todos os exercícios são exibidos integralmente com colunas alinhadas, sem cortar itens, sem comprimir ou ocultar o resumo consolidado e sem sobrepor o rodapé.
4. **Given** um treino com nomes longos de exercícios ou de alunos e valores numéricos de ordens de grandeza diferentes (por exemplo, `60 kg` e `12.400 kg`), **When** o resultado e o cartão exportado são gerados, **Then** os textos longos são acomodados de forma legível sem empurrar nem desalinhar as colunas de séries, repetições e volume.
5. **Given** um treino já processado na tela do Parser com aluno selecionado, **When** o usuário visualiza os painéis de entrada e resultado em desktop ou em telas menores, **Then** os painéis, a barra de ações (indicador de destino WhatsApp/telefone e botões de compartilhamento) e a lista de exercícios permanecem organizados e alinhados sem transbordamento horizontal nem distorção da área de entrada.

---

### User Story 2 - Exibição Estável e Sempre Atualizada do Gráfico Semanal no Painel Principal (Priority: P1)

Como personal trainer, ao abrir o Painel Principal (Dashboard) ou retornar a ele após registrar, editar ou excluir treinos, quero que o gráfico de Performance Semanal reflita imediatamente o volume real dos últimos 7 dias de forma estável, sem falhas de renderização, avisos no navegador ou dados congelados da primeira visualização.

**Why this priority**: A atualização incorreta durante a exibição da tela provoca instabilidade na interface e congela o gráfico semanal após o primeiro carregamento, exibindo informações desatualizadas sempre que treinos são criados, alterados ou removidos.

**Independent Test**: Pode ser testado independentemente acessando o Painel Principal, registrando um novo treino na data atual, retornando ao Painel Principal sem recarregar a página manualmente e em seguida editando ou excluindo esse treino, confirmando atualização imediata do gráfico semanal e ausência de erros ou avisos de execução.

**Acceptance Scenarios**:

1. **Given** existem treinos registrados nos últimos 7 dias, **When** o Painel Principal finaliza o carregamento, **Then** o gráfico de Performance Semanal exibe os 7 dias consecutivos mais recentes com a soma exata do volume diário (em kg) e sem oscilações ou recálculos instáveis.
2. **Given** o personal trainer acabou de criar, atualizar ou excluir um treino dentro dos últimos 7 dias, **When** retorna ao Painel Principal sem recarregar a página, **Then** o gráfico de Performance Semanal e os cartões de resumo refletem imediatamente os valores atualizados.
3. **Given** não há treinos registrados nos últimos 7 dias ou a base está vazia, **When** o Painel Principal é exibido, **Then** o painel carrega normalmente com valores zerados nos dias do gráfico, sem erros nem ciclos repetidos de atualização.

---

### User Story 3 - Preservação Integral dos Fluxos de Edição, Salvamento e Compartilhamento do Parser (Priority: P2)

Como personal trainer, após a reorganização estrutural do Parser de Treinos, quero continuar executando todas as ações operacionais existentes — preencher com exemplo, editar treino oriundo do histórico, salvar ou atualizar o registro, baixar a imagem de Story e enviar via WhatsApp — com paridade exata de cálculos e sem dependência obrigatória do serviço externo de mensagens.

**Why this priority**: Assegura que a reestruturação e melhoria de alinhamento não introduzam regressões no fluxo diário de cadastro e envio de treinos aos alunos.

**Independent Test**: Pode ser testado independentemente executando a criação de um treino novo, a edição de um treino existente vindo do histórico, o download da imagem do cartão e a verificação do indicador de destino de envio (WhatsApp com fallback para telefone).

**Acceptance Scenarios**:

1. **Given** o usuário informa aluno, data, tipo opcional e texto em qualquer formato suportado (variação de carga, carga constante, unilateral como `10/10`, drop-set, formato tradicional ou decimais com vírgula), **When** solicita o processamento, **Then** todos os exercícios são reconhecidos com totais exatos de exercícios, séries, repetições e volume, sem atraso artificial excessivo.
2. **Given** um treino existente é aberto a partir do histórico para edição, **When** o Parser é carregado, **Then** aluno, data, tipo e texto dos exercícios vêm preenchidos e processados corretamente, permitindo atualizar o treino preservando a integridade dos totais.
3. **Given** um aluno possui número de WhatsApp cadastrado (ou apenas telefone como alternativa), **When** o treino está processado, **Then** o sistema exibe claramente o número de destino escolhido antes do envio e gera a imagem alinhada pronta para download ou envio.
4. **Given** o serviço externo de WhatsApp está indisponível ou o aluno não tem número cadastrado, **When** o usuário utiliza o Parser, **Then** o processamento, a visualização alinhada, o salvamento e o download do cartão continuam funcionando integralmente, com orientação clara sobre o motivo da indisponibilidade do envio.

---

### Edge Cases

- **Treino mínimo (1 exercício com 1 série)**: o cartão visual e a tela do Parser mantêm proporções equilibradas e alinhamento limpo entre cabeçalho, exercício, resumo e rodapé.
- **Treino muito extenso (15 a 25 exercícios)**: nenhum exercício é omitido ou cortado na tela nem na imagem exportada; cabeçalho, lista, resumo e rodapé não se sobrepõem.
- **Nomes muito longos de exercício ou aluno**: textos longos não invadem as colunas numéricas nem quebram o alinhamento vertical entre linhas adjacentes.
- **Séries unilaterais (`10/10`) e cargas decimais (`57,5kg`)**: o cálculo de repetições e volume permanece idêntico entre a lista detalhada na tela, o cartão exportado e o treino salvo.
- **Texto vazio ou sem linhas válidas de treino**: o sistema informa claramente o usuário e não gera cartão vazio nem altera treinos existentes.
- **Exclusão de todos os treinos recentes**: ao retornar ao Painel Principal após remover o último treino dos últimos 7 dias, o gráfico semanal limpa os valores anteriores e volta a exibir zero para aqueles dias.
- **Falha temporária de rede ou modo offline**: tanto o Parser quanto o Painel Principal degradam de forma controlada, exibindo feedback ao usuário sem tela em branco nem erros não tratados.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema DEVE apresentar a lista de exercícios processados na tela do Parser de Treinos de forma visualmente alinhada para qualquer quantidade de exercícios (de 1 até 25 ou mais), sem distorcer o painel de entrada nem gerar rolagem horizontal indesejada.
- **FR-002**: O sistema DEVE manter alinhamento vertical consistente entre o nome do exercício e as colunas de métricas (séries, repetições e volume em kg) em todas as linhas do cartão visual exportado, independentemente do comprimento do texto ou da quantidade de dígitos dos valores.
- **FR-003**: O sistema DEVE adaptar automaticamente o layout do cartão visual exportado conforme a quantidade de exercícios do treino, garantindo que cabeçalho, todos os exercícios, bloco de resumo consolidado e rodapé permaneçam integralmente visíveis, legíveis e sem cortes ou sobreposições.
- **FR-004**: O sistema DEVE organizar de forma responsiva o cabeçalho de ações do resultado do Parser (indicador de destino WhatsApp/telefone, botão de Story e botão de envio via WhatsApp) para evitar quebra desordenada ou transbordamento em diferentes larguras de tela.
- **FR-005**: O sistema DEVE preservar todos os formatos textuais de treino já suportados e assegurar paridade exata entre os cálculos exibidos na tela do Parser, os valores exibidos no cartão visual exportado e os totais gravados no histórico.
- **FR-006**: O sistema DEVE preservar integralmente os fluxos operacionais existentes do Parser de Treinos: carregamento de texto de exemplo, edição de treino existente vindo do histórico, salvamento de novo treino, download da imagem do treino e envio via WhatsApp respeitando a prioridade de contato (`whatsapp` com fallback para `telefone`).
- **FR-007**: O sistema DEVE manter o processamento, visualização alinhada, salvamento e download do cartão do Parser operando independentemente da disponibilidade do serviço externo de WhatsApp.
- **FR-008**: O sistema DEVE calcular os pontos do gráfico de Performance Semanal do Painel Principal diretamente a partir dos dados de treinos carregados, sem disparar alterações de estado durante a renderização da tela.
- **FR-009**: O sistema DEVE refletir automaticamente no gráfico de Performance Semanal e nas métricas do Painel Principal qualquer inclusão, atualização ou exclusão de treinos sem necessidade de recarregamento manual da página.
- **FR-010**: O sistema DEVE calcular a janela dos últimos 7 dias no Painel Principal respeitando a data local do calendário do usuário, evitando deslocamento de dia por fuso horário.

### Key Entities

- **Treino Processado**: Sessão de treinamento estruturada contendo aluno vinculado, data do treino, tipo opcional, lista ordenada de exercícios e totais consolidados (quantidade de exercícios, total de séries, total de repetições e volume total em kg).
- **Exercício do Treino**: Elemento ordenado dentro de um treino, composto por nome, lista de séries detalhadas (séries, repetições simples ou unilaterais, carga em kg e volume) e subtotais consolidados de séries, repetições e volume.
- **Cartão Visual de Treino**: Documento visual exportável que apresenta cabeçalho (título, aluno e data), lista alinhada de exercícios com suas métricas, bloco de resumo consolidado e rodapé institucional.
- **Série de Volume Semanal**: Conjunto ordenado dos 7 dias consecutivos mais recentes (encerrando no dia atual), relacionando cada data local ao rótulo do dia da semana e à soma do volume total (kg) dos treinos realizados naquele dia.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% dos treinos avaliados com 1, 3, 6, 10, 15 e 20 exercícios exibem todos os exercícios, o bloco de resumo e o rodapé completamente visíveis, legíveis e com colunas alinhadas tanto na tela do Parser quanto na imagem exportada, com 0 cortes ou sobreposições.
- **SC-002**: 100% dos valores numéricos exibidos no cartão exportado (total de exercícios, séries, repetições e volume por exercício e geral) correspondem exatamente aos valores exibidos na tela do Parser e persistidos no histórico.
- **SC-003**: O Painel Principal exibe e atualiza o gráfico de Performance Semanal após criação, edição e exclusão de treinos com 0 avisos ou erros de renderização no navegador e sem exigir recarregamento manual da página.
- **SC-004**: O personal trainer consegue processar um treino de até 25 exercícios, revisar o resultado alinhado e baixar o cartão visual em menos de 15 segundos, sem travamento perceptível da interface.
- **SC-005**: 100% dos fluxos existentes do Parser de Treinos (novo treino, edição a partir do histórico, uso de exemplo, download de imagem e envio para aluno com contato válido) funcionam sem regressão após a refatoração.

## Assumptions

- **Cartão exportado em imagem única adaptativa**: Para manter compatibilidade direta com o envio de mídia única via WhatsApp e o download simples para Story, o cartão visual exportado manterá largura padrão e proporção vertical mínima 9:16 para treinos curtos e médios, adaptando automaticamente densidade e altura quando o treino tiver muitos exercícios para garantir que nenhum exercício ou rodapé seja cortado em uma única imagem. Caso o usuário prefira paginação em múltiplas imagens separadas (Página 1 de N), essa decisão pode ser refinada antes do planejamento via `/speckit-clarify`.
- **Identidade visual preservada**: O cartão exportado mantém o estilo visual azul já adotado no projeto (cabeçalho com nome do aluno e data, lista de exercícios com séries/reps/kg, resumo em grade e rodapé motivacional), aprimorando alinhamento, proporção e legibilidade.
- **Escopo estritamente delimitado**: Esta especificação cobre apenas o alinhamento universal e a refatoração estrutural do Parser de Treinos e a correção da atualização do gráfico semanal no Painel Principal. Outras melhorias da linha de base constitucional (como substituição da métrica simulada de duração média, reposicionamento do botão de saída ou endurecimento de segredos/banco) serão tratadas em especificações próprias.
- **Verificação automatizada**: Conforme o Princípio V da Constituição do FitTracker, o plano técnico definirá a verificação automatizada da lógica pura de parsing/formatação e do cálculo de volume semanal.
