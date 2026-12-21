# Feature Specification: Cartão Exportável Moderno e Integridade do Parser

**Feature Branch**: `009-parser-modern-card-and-ux`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "Especificar as melhorias C1–C4 e F1–F5 identificadas na análise da aba Parser (/parser) e do layout do cartão exportável antes de qualquer implementação de código."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Integridade e Sincronização em Tempo Real do Parser (Priority: P1)

Ao montar, colar ou ajustar um treino na aba de interpretação de treinos, o professor precisa ter certeza absoluta de que o resumo calculado, os dados salvos no histórico e o cartão exportado correspondem exatamente ao texto visível na tela. Nenhuma linha com erro de digitação deve ser ignorada em silêncio, e nenhuma alteração feita após processar pode resultar no salvamento ou envio de dados antigos.

**Why this priority**: Elimina o risco crítico de gravar no histórico do aluno ou enviar um cartão com valores desatualizados ou séries perdidas por erro de formatação (`F1`, `F2`).

**Independent Test**: Processar um treino válido, alterar a carga de uma série no texto sem clicar novamente em processar e verificar que o resultado é sincronizado imediatamente (ou claramente sinalizado e bloqueado até reprocessar). Inserir uma linha propositalmente inválida e confirmar o alerta visual listando o número e o conteúdo da linha antes de salvar ou exportar.

**Acceptance Scenarios**:

1. **Given** um treino já processado na aba do parser, **When** o professor altera qualquer série, repetição, carga ou nome de exercício no texto, **Then** o resultado apresentado é atualizado automaticamente (ou marcado como pendente de atualização, impedindo salvar e exportar valores antigos).
2. **Given** um texto de treino contendo uma ou mais linhas fora do padrão aceito ou cabeçalho de exercício sem séries válidas, **When** o resultado é calculado, **Then** o sistema exibe um alerta visual claro indicando o número da linha, o conteúdo e o motivo pelo qual ela não entrou no cálculo.
3. **Given** um texto apenas com linhas válidas e linhas em branco de separação, **When** o treino é processado, **Then** nenhum alerta falso é exibido e todos os totais de exercícios, séries, repetições e volume conferem integralmente.

---

### User Story 2 - Cartão Exportável Moderno, Personalizável e Pré-Visualizável (Priority: P2)

Quando o professor baixa o cartão de treino para publicar ou enviar ao aluno, a imagem precisa ter visual moderno, alto contraste, leitura confortável em telas de celular e zero corte de texto mesmo em treinos longos (`15–25+` exercícios). Além disso, cada professor deve poder personalizar sua própria assinatura/arroba e frase motivacional (sem marca fixa de terceiros), escolher o tema de cores do cartão, alternar entre exibição compacta ou detalhada das séries e pré-visualizar exatamente como a imagem ficará antes de baixar ou enviar.

**Why this priority**: Resolve diretamente o problema comercial da marca fixa no rodapé, eleva drasticamente a apresentação visual entregue aos alunos e previne quebras na entrega dos dados em treinos extensos (`C1`, `C2`, `C3`, `C4`).

**Independent Test**: Abrir a pré-visualização do cartão para um treino com 4 exercícios e outro com 20 exercícios, alternar entre os 4 temas visuais e entre os modos Compacto e Detalhado, configurar uma assinatura personalizada (ou deixá-la em branco), baixar a imagem e confirmar ausência de marca fixa de terceiros, legibilidade, alinhamento das colunas e integridade total dos exercícios no arquivo final.

**Acceptance Scenarios**:

1. **Given** um professor em sua própria conta, **When** ele gera ou pré-visualiza o cartão de treino sem ter configurado assinatura pessoal, **Then** nenhuma assinatura fixa de terceiros aparece no rodapé da imagem.
2. **Given** que o professor preencheu uma assinatura/arroba e uma frase motivacional personalizadas nas preferências do cartão, **When** ele fecha e reabre o aplicativo na mesma conta, **Then** as preferências continuam aplicadas apenas para aquela conta e aparecem corretamente no cartão exportado.
3. **Given** um treino processado com tipo/título preenchido (ex.: `"Treino A - Peito/Tríceps"`), **When** o cartão é pré-visualizado ou exportado, **Then** o título do treino aparece destacado no cabeçalho junto ao nome do aluno e à data no formato brasileiro.
4. **Given** o painel de exportação do cartão, **When** o professor alterna entre as paletas disponíveis (*Dark Emerald Pro*, *Midnight Slate & Gold*, *Clean Light Editorial*, *Ocean Blue Refined*), **Then** a pré-visualização e a imagem final refletem imediatamente o tema selecionado com alto contraste entre fundo, caixas e valores numéricos.
5. **Given** um cartão com exercícios contendo múltiplas séries e cargas diferentes, **When** o professor escolhe o modo **Compacto** versus **Detalhado**, **Then** o modo Compacto mostra os totais alinhados sob cabeçalhos de coluna (`Séries`, `Reps`, `Volume`) e o modo Detalhado inclui também o detalhamento das séries e cargas de cada exercício sem sobreposição nem corte.
6. **Given** um treino longo com 15 a 25 ou mais exercícios (incluindo nomes extensos), **When** o professor baixa a imagem em dispositivo móvel ou desktop, **Then** o arquivo é gerado integralmente com fundo contínuo, margens de segurança superior e inferior adequadas para publicação vertical, sem recorte, falha silenciosa ou conteúdo em branco.

---

### User Story 3 - Fluxo de Edição, Produtividade e Compartilhamento Seguro (Priority: P3)

No uso diário, o professor quer visualizar claramente quando está editando um treino existente (com opção imediata de cancelar a edição), reaproveitar o último treino do aluno em um clique, encontrar rapidamente alunos ativos com resumo de objetivos, copiar o treino formatado em texto para envio manual e confirmar o destinatário antes de disparar o envio automático pelo aplicativo de mensagens.

**Why this priority**: Reduz erros operacionais em trocas de aluno/edição, acelera a criação de treinos recorrentes e amplia as opções práticas de entrega ao aluno (`F3`, `F4`).

**Independent Test**: Abrir um treino vindo do histórico para edição e testar **Cancelar edição**; selecionar um aluno ativo com histórico e usar **Copiar último treino**; acionar **Copiar texto** e colar em outro local conferindo o formato; acionar o envio automático e verificar a etapa de confirmação com o nome e número de destino antes do disparo.

**Acceptance Scenarios**:

1. **Given** um treino carregado do histórico em modo de edição, **When** o professor visualiza o formulário, **Then** há um aviso claro de que está editando um treino existente e um botão para **Cancelar edição**, retornando ao modo de novo treino sem alterar o registro original.
2. **Given** um aluno selecionado na aba do parser, **When** o professor abre a lista de alunos, **Then** os alunos ativos aparecem priorizados antes de pausados e inativos, e o aluno selecionado exibe um resumo compacto de status e objetivos.
3. **Given** um aluno selecionado com treinos anteriores, **When** o professor aciona **Copiar último treino**, **Then** o texto é preenchido com os exercícios e cargas da última sessão (solicitando confirmação caso já exista texto diferente digitado).
4. **Given** um treino processado, **When** o professor clica em **Copiar texto**, **Then** o resumo estruturado do treino é copiado para a área de transferência em formato pronto para colar em conversas ou anotações, com confirmação visual.
5. **Given** um treino processado e aluno com número de destino válido, **When** o professor aciona o envio pelo aplicativo de mensagens, **Then** o sistema solicita uma confirmação rápida exibindo o nome do aluno, o número de destino (com indicação se é principal ou alternativo) e o tema do cartão antes de enviar.
6. **Given** navegação por teclado ou leitor de tela nos campos de aluno, data, tipo de treino, texto e controles do cartão, **When** o usuário percorre a tela, **Then** todos os rótulos estão explicitamente associados aos seus controles e botões desabilitados oferecem indicação clara do que falta para habilitá-los.

---

### User Story 4 - Higienização de Artefato Legado (Priority: P4)

A base do projeto não deve manter fluxos antigos e sem uso que ainda contenham referências externas obsoletas e erros persistentes na verificação de qualidade do sistema.

**Why this priority**: Mantém a manutenção simples, elimina confusão entre o modelo antigo e o atual de cartão e permite que toda verificação automatizada de qualidade termine totalmente limpa (`F5`).

**Independent Test**: Confirmar que nenhuma tela ou fluxo ativo depende do artefato legado do cartão azul antigo, removê-lo e validar que todas as telas do sistema, testes e verificações de qualidade concluem sem erros.

**Acceptance Scenarios**:

1. **Given** que o fluxo legado de cartão antigo não é mais utilizado por nenhuma rota ativa, **When** ele é removido, **Then** a aba de parser, o histórico, a sessão ao vivo e as demais rotas continuam operando sem regressões e a verificação de qualidade passa sem erros residuais.

---

### Edge Cases

- O que acontece quando o nome do aluno é muito longo (acima de 25 caracteres) no cabeçalho do cartão? O título ajusta automaticamente tamanho e quebra de linha dentro das margens seguras sem sobrepor o selo de tipo de treino ou a data.
- O que acontece quando o professor deixa o campo de tipo de treino vazio? O selo de tipo de treino não é exibido e o espaçamento do cabeçalho permanece equilibrado.
- O que acontece quando o professor configura uma assinatura vazia ou remove a frase motivacional? O rodapé oculta com elegância apenas o elemento vazio, mantendo aparência limpa sem espaços quebrados ou texto residual de terceiros.
- O que acontece se o professor trocar de conta no mesmo dispositivo? As preferências de tema, modo de exibição e assinatura do cartão permanecem isoladas por conta.
- O que acontece se o dispositivo tiver limite reduzido de memória ao exportar um treino muito longo (`25+` exercícios)? A geração reduz automaticamente o fator de ampliação da imagem apenas o necessário para garantir que o arquivo seja baixado íntegro e legível, em vez de falhar ou sair em branco.
- O que acontece se o aluno selecionado não possuir número cadastrado para envio automático? O botão de envio automático permanece bloqueado com indicação visual clara do motivo, enquanto **Baixar Cartão**, **Pré-visualizar** e **Copiar texto** continuam funcionando normalmente.
- O que acontece se o professor tentar cancelar o modo edição ou copiar o último treino quando já há texto alterado? O sistema preserva a segurança dos dados pedindo confirmação antes de descartar ou sobrescrever o conteúdo digitado.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001** (`F1`): O sistema MUST manter o resultado calculado sempre sincronizado com o texto atual da descrição do treino (atualizando automaticamente ao editar ou impedindo salvar/exportar caso exista divergência pendente de reprocessamento).
- **FR-002** (`F2`): O sistema MUST detectar e exibir visualmente todas as linhas não reconhecidas ou exercícios sem séries válidas (informando número da linha, trecho e motivo) antes de salvar no histórico ou exportar o cartão.
- **FR-003** (`C1`): O sistema MUST remover qualquer arroba ou assinatura fixa de terceiros do cartão exportado e permitir que cada professor personalize opcionalmente sua assinatura/Instagram e frase motivacional, isoladas por conta (ocultando cada item quando deixado em branco).
- **FR-004** (`C2`): O sistema MUST oferecer pelo menos 4 paletas visuais modernas de alto contraste para o cartão (*Dark Emerald Pro*, *Midnight Slate & Gold*, *Clean Light Editorial* e *Ocean Blue Refined*), persistindo a escolha por conta.
- **FR-005** (`C3`): O cartão exportável MUST exibir o tipo/título do treino quando informado, o nome do aluno, a data no formato brasileiro e cabeçalhos explícitos para as colunas de métricas (`Séries`, `Reps`, `Volume`).
- **FR-006** (`C3`): O sistema MUST permitir alternar o cartão entre modo **Compacto** (totais por exercício) e modo **Detalhado** (séries, repetições e cargas individuais por exercício), mantendo alinhamento consistente em ambos os modos.
- **FR-007** (`C3`): O sistema MUST oferecer uma **Pré-visualização do Cartão** fiel ao tema, modo e assinatura escolhidos antes de baixar a imagem ou enviá-la ao aluno.
- **FR-008** (`C4`): A exportação da imagem MUST garantir fundo contínuo, margens seguras superior e inferior adequadas para visualização vertical em celular e adaptação segura de resolução em treinos extensos (`15–25+` exercícios) para evitar falhas silenciosas ou arquivos em branco.
- **FR-009** (`F3`): Quando um treino for carregado para edição a partir do histórico, o sistema MUST exibir indicação clara de modo edição e uma ação **Cancelar edição** que restaura o formulário para criação de novo treino sem modificar o registro salvo.
- **FR-010** (`F3`): A seleção de alunos na aba do parser MUST priorizar alunos ativos no topo, indicar visualmente o status dos demais e exibir um resumo compacto de status e objetivos do aluno selecionado.
- **FR-011** (`F3`): O sistema MUST permitir copiar o último treino registrado do aluno selecionado em um clique, solicitando confirmação antes de sobrescrever texto já digitado diferente.
- **FR-012** (`F4`): O sistema MUST fornecer ação **Copiar texto** para copiar o treino estruturado (aluno, data, tipo, exercícios/séries e resumo de totais) para a área de transferência com feedback visual.
- **FR-013** (`F4`): Antes de disparar o envio automático pelo serviço de mensagens, o sistema MUST exibir confirmação rápida identificando o nome do aluno e o número de destino (indicando se é principal ou alternativo).
- **FR-014** (`F3`): Todos os campos interativos da aba do parser MUST possuir associação explícita de rótulos acessíveis e indicação clara do motivo quando ações principais estiverem bloqueadas (ex.: falta selecionar aluno ou processar treino).
- **FR-015** (`F5`): O sistema MUST remover o artefato legado sem uso que mantém o modelo antigo de cartão com referência externa obsoleta e erro residual na verificação de qualidade.
- **FR-016**: A aba do parser MUST preservar integralmente o formato de gravação no histórico de treinos existente e não exigir migrações de banco de dados nem alterar treinos já salvos.

### Key Entities

- **Preferências do Cartão Exportável**: Configurações pessoais e isoladas por conta que definem tema visual escolhido (*Dark Emerald Pro*, *Midnight Slate & Gold*, *Clean Light Editorial* ou *Ocean Blue Refined*), modo de densidade (*Compacto* ou *Detalhado*), assinatura/arroba opcional e frase motivacional opcional.
- **Configuração de Layout do Cartão**: Parâmetros calculados de espaçamento, tipografia, margens seguras e fator seguro de exportação de acordo com a quantidade de exercícios, modo escolhido e comprimento do nome do aluno.
- **Aviso de Linha Não Reconhecida**: Registro indicando número da linha, texto original e motivo pelo qual determinada entrada textual não foi contabilizada na estrutura do treino.
- **Resumo Estruturado de Compartilhamento**: Representação textual limpa do treino processado pronta para cópia e envio manual.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `0%` de salvamentos ou exportações realizados com dados desatualizados em relação ao texto digitado pelo professor após edição.
- **SC-002**: `100%` das linhas digitadas com erro de formatação ou exercícios sem séries válidas geram aviso visual explícito antes do salvamento ou exportação.
- **SC-003**: `0` ocorrências de assinatura fixa de terceiros no cartão exportado para qualquer professor que não a tenha configurado explicitamente.
- **SC-004**: Cartões gerados com `1` até `25` exercícios em qualquer um dos `4` temas e nos `2` modos (*Compacto* e *Detalhado*) são pré-visualizados e baixados integralmente sem sobreposição, recorte ou imagem em branco.
- **SC-005**: Professores conseguem pré-visualizar, escolher tema/assinatura e baixar ou copiar o treino em até `3` ações após selecionar o aluno e inserir os exercícios.
- **SC-006**: Após a remoção do artefato legado e execução dos portões de qualidade do projeto, `100%` dos testes automatizados, verificação de estilo, verificação de tipos e geração da versão final concluem com `0` erros.

## Assumptions

- As preferências do cartão (tema, modo, assinatura e frase motivacional) serão salvas por conta no dispositivo do usuário, sem exigir criação de novas tabelas ou migrações no banco de dados nesta versão.
- Os alunos e treinos existentes permanecem inalterados; o fluxo de envio automático via serviço de mensagens continua opcional e desacoplado do núcleo do aplicativo.
- Os nomes e paletas escolhidos priorizam contraste legível em telas móveis e compatibilidade tanto em visualização digital quanto em impressão/compartilhamento.
- A especificação segue integralmente a Constituição do projeto (idioma `pt-BR`, datas locais sem deslocamento de fuso, fonte única de cálculo de volume e isolamento entre contas).
