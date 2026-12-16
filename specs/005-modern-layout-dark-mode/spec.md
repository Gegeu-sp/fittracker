# Feature Specification: Modernização de Layout, Dark Mode e Gráficos

**Feature Branch**: `[005-modern-layout-dark-mode]`

**Created**: 2026-12-16

**Status**: Draft

**Input**: User description: "quero melhorar o layout do meu app, deixar moderno, atraente, com dark mode. analisar para melhorar isso sem mexer no que esta funcionando no app, os graficos moderno, atualizar bem o site na questão de layout."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Sistema de Tema Moderno com Dark Mode Refinado e Alternância de Aparência (Priority: P1)

Ao abrir o aplicativo, o personal trainer encontra uma identidade visual moderna e atraente centrada em um Dark Mode refinado — com hierarquia clara entre fundo, painéis elevados, bordas sutis, alto contraste tipográfico e destaque laranja equilibrado — podendo alternar a qualquer momento entre os modos **Escuro**, **Claro** e **Sistema** a partir da navegação global ou das configurações, com preferência salva automaticamente entre sessões e aplicada a todas as telas, incluindo autenticação, carregamentos e janelas modais.

**Why this priority**: A consistência visual de fundo, cartões, formulários e contraste em Dark Mode e Light Mode é a base sobre a qual toda a modernização do layout e dos gráficos se apoia.

**Independent Test**: Alternar entre Escuro, Claro e Sistema nas telas de Login, Dashboard, Ficha do Aluno e Configurações, recarregar o aplicativo e confirmar que o tema escolhido permanece ativo com leitura nítida em todos os textos, campos, botões, alertas e painéis.

**Acceptance Scenarios**:

1. **Given** que o usuário acessa o aplicativo pela primeira vez sem preferência salva, **When** a tela é carregada, **Then** o modo **Escuro** refinado é aplicado por padrão com hierarquia nítida entre superfícies, bordas suaves e textos legíveis em toda a interface.
2. **Given** que o usuário está autenticado em qualquer página do sistema, **When** alterna a aparência para **Claro**, **Escuro** ou **Sistema**, **Then** todas as superfícies, botões, tabelas, gráficos e menus atualizam imediatamente sem recarregar a página e a escolha persiste após atualizar ou reabrir o navegador.
3. **Given** que o usuário alternou para o tema **Claro** ou **Escuro**, **When** abre telas de carregamento, caixas de diálogo, painéis laterais ou retorna às telas de login, cadastro e recuperação de senha, **Then** todos esses fluxos exibem contraste adequado ao tema ativo sem blocos escuros ou claros deslocados.

---

### User Story 2 - Navegação Unificada, Cabeçalho Global e Layout Responsivo (Priority: P2)

Ao navegar entre as seções do sistema no computador, tablet ou celular, o personal trainer conta com uma estrutura de navegação modernizada: barra lateral recolhível mais limpa e legível, barra superior global integrada exibindo o contexto da página atual, conta conectada, seletor rápido de tema e botão de saída integrado ao cabeçalho (sem botão flutuante sobreposto ao conteúdo das telas).

**Why this priority**: Elimina sobreposições visuais atuais (como o botão flutuante de saída sobre o canto superior das páginas), melhora a ergonomia diária e cria uma moldura moderna e consistente para todas as páginas.

**Independent Test**: Percorrer todas as rotas do menu em telas desktop (barra lateral expandida e recolhida) e mobile, verificando que cabeçalho global, menu lateral, seletor de tema e ações das páginas nunca se sobrepõem nem exigem rolagem horizontal indesejada.

**Acceptance Scenarios**:

1. **Given** que o personal trainer acessa páginas como Dashboard, Alunos ou Ficha do Aluno em desktop, **When** visualiza o topo da tela, **Then** encontra uma barra superior global alinhada ao conteúdo com indicação da seção, alternância de tema e botão de saída integrado sem cobrir botões ou títulos da página.
2. **Given** que o usuário utiliza a barra lateral em modo expandido ou recolhido, **When** navega entre os itens do menu, **Then** o item ativo é destacado de forma elegante e clara, com ícones alinhados e resumo rápido legível sem poluição visual.
3. **Given** que o usuário acessa o sistema em smartphones estreitos (a partir de 360 px de largura), **When** abre o menu, consulta tabelas ou aciona botões no topo, **Then** os controles permanecem visíveis, bem espaçados e utilizáveis sem cortes laterais.

---

### User Story 3 - Gráficos Modernos e Legíveis em Todos os Painéis (Priority: P3)

Ao analisar o volume semanal no Dashboard ou acompanhar a carga, distribuição muscular, evolução de força (1RM), Pareto 80/20 e zonas de Prilepin na Ficha do Aluno, o personal trainer visualiza gráficos com visual contemporâneo — gradientes suaves, linhas de grade discretas, alinhamento numérico tabular, dicas flutuantes ricas com unidades e datas claras e adaptação automática às paletas dos modos Escuro e Claro.

**Why this priority**: Os gráficos são o ponto central de valor do FitTracker Pro para tomada de decisão sobre treinos, e precisam transmitir modernidade e clareza imediata sem alterar um único cálculo.

**Independent Test**: Abrir o Dashboard e cada aba analítica de um aluno com treinos registrados nos modos Escuro e Claro, interagir com os pontos dos gráficos e confirmar legibilidade total de eixos, legendas e tooltips, mantendo exatidão numérica integral com os treinos salvos.

**Acceptance Scenarios**:

1. **Given** que o personal trainer abre o Dashboard com treinos cadastrados na semana, **When** observa o gráfico de volume semanal e interage sobre suas barras, **Then** visualiza barras modernas com acabamento suave, gradiente harmônico, eixo formatado e tooltip detalhado com data e carga movimentada.
2. **Given** que o personal trainer abre a Ficha do Aluno e alterna entre as abas de gráficos, **When** muda o tema entre **Escuro** e **Claro**, **Then** eixos, linhas de referência, legendas, medidores e tooltips se adaptam instantaneamente mantendo contraste confortável e exatamente os mesmos valores calculados a partir dos treinos reais.
3. **Given** que um aluno ou período filtrado ainda não possui treinos suficientes para algum gráfico, **When** o painel é exibido, **Then** apresenta um estado vazio moderno e informativo sem caixas quebradas ou áreas em branco confusas.

---

### User Story 4 - Atualização Visual Completa das Telas com Preservação Integral das Funcionalidades (Priority: P4)

Ao utilizar qualquer fluxo existente do aplicativo — Login/Cadastro/Recuperação de Senha, Dashboard, Lista de Alunos, Ficha do Aluno, Sessão de Treino ao Vivo, Parser Inteligente, Histórico, Relatórios e Configurações — o usuário percebe cartões, tabelas, formulários, seletores, badges de status e estados de carregamento visualmente modernizados e coesos, enquanto todas as funcionalidades existentes e todos os dados salvos continuam funcionando exatamente como antes.

**Why this priority**: Garante que o site inteiro pareça atualizado e uniforme de ponta a ponta sem gerar regressões nem exigir alterações nos fluxos já dominados pelo professor.

**Independent Test**: Percorrer todas as telas principais executando ações reais (consultar aluno, abrir sessão ao vivo com cronômetro/Bluetooth, processar texto no parser, repetir treino, exportar parser/planilha do período e gerar relatório mensal), confirmando visual renovado e comportamento funcional idêntico com dados preservados.

**Acceptance Scenarios**:

1. **Given** que o usuário percorre desde a tela de autenticação até Configurações, **When** observa espaçamentos, cartões, formulários, tabelas e badges, **Then** todas as telas compartilham a mesma linguagem visual moderna, sem páginas destoando do restante do aplicativo.
2. **Given** que já existem alunos e treinos registrados na conta do professor, **When** o novo layout entra em uso, **Then** nenhum aluno, treino, exercício, série ou observação é alterado ou removido, e fluxos como sessão ao vivo com monitor cardíaco, parser inteligente, isolamento de contas e extração por período funcionam sem alterações de comportamento.
3. **Given** que o professor gera um cartão de treino ou relatório mensal para compartilhar/imprimir enquanto usa o tema Escuro ou Claro, **When** o material exportado é gerado, **Then** o documento mantém legibilidade integral e layout limpo independentemente do tema ativo na tela.

---

### Edge Cases

- O sistema operacional do usuário muda de aparência enquanto o aplicativo está configurado no modo **Sistema** — a interface e os gráficos devem acompanhar a mudança automaticamente.
- Alto contraste em indicadores semânticos (zonas de sucesso, atenção, risco de sobrecarga, botões desabilitados e alertas) tanto no fundo escuro quanto no fundo claro.
- Visualização de abas múltiplas, tabelas extensas e gráficos em telas pequenas (360 px a 390 px de largura) sem sobreposição de botões no cabeçalho global nem cortes de conteúdo.
- Geração de imagens ou impressão de relatórios quando o tema **Claro** ou **Escuro** está ativo, evitando texto claro sobre papel branco ou texto escuro sobre fundo escuro.
- Preferência de movimento reduzido ativada no dispositivo do usuário — transições e animações decorativas devem ser suavizadas ou minimizadas.
- Telas sem registros (sem alunos ou sem treinos no período) devem exibir orientações visuais claras e botões de ação coerentes com o novo design.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema DEVE oferecer um mecanismo completo de aparência suportando três modos: **Escuro** (padrão inicial refinado), **Claro** e **Sistema**.
- **FR-002**: O sistema DEVE lembrar automaticamente a preferência de tema escolhida pelo usuário entre recarregamentos e sessões no mesmo navegador.
- **FR-003**: O usuário DEVE poder alternar rapidamente o tema diretamente a partir da barra de navegação global e também na tela de Configurações.
- **FR-004**: Todas as páginas, janelas modais, painéis deslizantes, menus suspensos, tooltips, alertas e telas de carregamento DEVEM adotar uma linguagem visual unificada e moderna, com hierarquia clara entre fundo base e superfícies elevadas, bordas refinadas, destaque de marca equilibrado e alinhamento tabular para números e métricas.
- **FR-005**: O sistema DEVE assegurar contraste confortável e leitura clara em textos, rótulos, ícones, campos de formulário, badges de status e controles interativos tanto no modo Escuro quanto no modo Claro.
- **FR-006**: O botão flutuante de saída sobreposto às páginas DEVE ser substituído por uma barra superior global estruturada e limpa, evitando qualquer sobreposição com títulos, cartões ou botões de ação em desktop e mobile.
- **FR-007**: A navegação lateral (expandida e recolhida) e o cabeçalho mobile DEVEM apresentar visual modernizado, indicação clara da rota ativa e identificação da conta conectada, preservando todos os destinos de navegação existentes.
- **FR-008**: Todos os gráficos do Dashboard e da Ficha do Aluno DEVEM receber acabamento visual moderno, incluindo preenchimentos/gradientes suaves, linhas de grade discretas, eixos e legendas bem espaçados e tooltips detalhados com data, nome da série e unidade de medida.
- **FR-009**: Todos os gráficos DEVEM adaptar suas cores de fundo, eixos, linhas de grade, rótulos e tooltips dinamicamente ao tema ativo (Escuro ou Claro) sem perda de legibilidade nem exigência de recarregar a página.
- **FR-010**: As telas de Autenticação (login, criação de conta, recuperação e redefinição de senha), Dashboard, Alunos, Ficha do Aluno, Sessão de Treino, Parser de Treinos, Histórico, Relatórios e Configurações DEVEM ter seus cartões, cabeçalhos, tabelas, filtros, formulários e estados vazios/carregamento harmonizados com o novo padrão visual.
- **FR-011**: O sistema DEVE preservar integralmente todas as funcionalidades e regras de negócio existentes, incluindo autenticação e isolamento por conta, cronômetro e monitor cardíaco Bluetooth na sessão ao vivo, parser de texto para treino, todos os cálculos e auditorias da ficha do aluno, extração de parser/planilha por período, repetição de treino e envios de relatório/WhatsApp.
- **FR-012**: Nenhuma alteração estrutural ou destrutiva DEVE ser aplicada aos dados persistidos de alunos ou treinos já registrados; todas as melhorias limitam-se à camada de apresentação, layout e preferência visual local.
- **FR-013**: Todo o layout atualizado e seus gráficos DEVEM responder adequadamente de smartphones compactos (a partir de 360 px de largura) até telas desktop largas, sem rolagem horizontal indesejada na página principal nem controles cortados.
- **FR-014**: Cartões de treino gerados para compartilhamento e relatórios mensais impressos ou exportados DEVEM manter contraste legível e acabamento visual íntegro independentemente do tema ativo no aplicativo.
- **FR-015**: Quando o dispositivo do usuário indicar preferência por movimento reduzido, animações de entrada e efeitos decorativos de movimento DEVEM ser suavizados ou desativados.

### Key Entities

- **Preferência de Aparência**: Configuração pessoal de tema do usuário (`Escuro`, `Claro` ou `Sistema`) persistida localmente no dispositivo para aplicação imediata em toda a interface, sem modificar dados clínicos ou de treino.
- **Sistema Visual e Paleta Gráfica**: Conjunto padronizado de níveis de superfície, cores de texto, bordas, estados semânticos e séries de gráficos que se ajustam de forma coerente ao modo de aparência ativo.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Usuários conseguem alternar entre **Escuro**, **Claro** e **Sistema** em no máximo 2 cliques a partir de qualquer tela autenticada, com atualização visual instantânea e manutenção da escolha após recarregar o navegador.
- **SC-002**: 100% das telas principais (Login/Cadastro/Recuperação, Dashboard, Alunos, Ficha do Aluno, Sessão de Treino, Parser, Histórico, Relatórios e Configurações) operam sem sobreposição de botões sobre títulos/conteúdo e com legibilidade total nos modos Escuro e Claro.
- **SC-003**: 100% dos gráficos do Dashboard e da Ficha do Aluno apresentam estilo visual atualizado (gradientes suaves, eixos legíveis e tooltips detalhados) adaptado aos dois temas, mantendo 100% de fidelidade numérica em relação aos treinos reais gravados.
- **SC-004**: 100% das funcionalidades existentes e verificações automatizadas do sistema seguem aprovadas sem regressões e sem qualquer alteração ou perda nos registros já cadastrados.
- **SC-005**: Todas as páginas principais permanecem utilizáveis e sem cortes visuais em larguras de tela de 360 px (mobile) até 1440 px+ (desktop).
- **SC-006**: Relatórios mensais e cartões exportáveis preservam legibilidade integral independentemente do tema selecionado na interface.

## Assumptions

- O modo **Escuro** refinado será o padrão inicial para novos acessos, mantendo a essência energética em tom laranja já associada ao FitTracker Pro, agora com superfícies e contrastes mais sofisticados e opção completa para modo **Claro** e **Sistema**.
- A preferência de tema é armazenada localmente no dispositivo do usuário, dispensando alterações de banco de dados ou novas migrações.
- Nenhuma funcionalidade nova fora de aparência, layout, navegação e estilização dos gráficos será adicionada nesta especificação, evitando alterações no funcionamento atual das regras de treino.
- Todo o texto visível ao usuário permanece em Português do Brasil (pt-BR).
