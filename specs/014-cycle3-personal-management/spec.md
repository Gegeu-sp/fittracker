# Feature Specification: Ciclo 3 — Gestão Completa do Personal

**Feature Branch**: `014-cycle3-personal-management`

**Created**: 2026-12-28

**Status**: Draft

**Input**: User description: "/speckit-specify para o Ciclo 3" (sequência do roadmap definido na análise funcional: Ciclo 3 — Gestão completa do personal: `F2` Avaliação Física, Medidas e Evolução Corporal, `F3` Agenda de Aulas & Controle de Presença/Faltas, `F5` Gestão Financeira / Planos e Mensalidades e `F6` Link Público / Portal Somente-Leitura do Aluno)

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Avaliação Física, Medidas e Evolução Corporal (Priority: P1)

Como professor, quero registrar e acompanhar as avaliações físicas de cada aluno (peso, altura, IMC automático, percentual de gordura opcional, circunferências principais e fotos opcionais de evolução), visualizar gráficos de evolução ao longo do tempo e comparar duas avaliações lado a lado.

**Why this priority**: Acompanhar a resposta corporal junto com a progressão de carga dos treinos é o que comprova resultado ao aluno e fortalece a renovação de planos.

**Independent Test**: Abrir o perfil de um aluno, cadastrar duas avaliações em datas diferentes (uma com peso, altura, % gordura, medidas e fotos opcionais; outra mais recente), confirmar o cálculo automático do IMC, conferir o gráfico de evolução, comparar as duas avaliações lado a lado com diferenças absolutas com sinal e excluir uma avaliação de teste sem afetar treinos históricos.

**Acceptance Scenarios**:

1. **Given** o professor está no perfil de um aluno, **When** registra uma nova avaliação física informando data e peso em kg (e opcionalmente altura em cm, percentual de gordura, medidas de tórax, cintura, abdômen, quadril, braços direito/esquerdo, coxas direita/esquerda, panturrilhas direita/esquerda e observações), **Then** o sistema calcula automaticamente o IMC (quando houver altura) e salva a avaliação isolada para aquele aluno e professor.
2. **Given** o aluno possui duas ou mais avaliações registradas, **When** o professor seleciona a métrica desejada no gráfico de evolução (peso, percentual de gordura ou qualquer medida registrada) ou escolhe duas datas no comparativo lado a lado, **Then** o sistema exibe a curva temporal e as diferenças absolutas com sinal claro (por exemplo: `-2,4 kg`, `-3,0 cm`).
3. **Given** o professor deseja registrar evolução visual, **When** anexa opcionalmente fotos (frente, lado e/ou costas) a uma avaliação, **Then** as imagens ficam acessíveis exclusivamente para aquele professor e podem ser comparadas lado a lado entre duas avaliações distintas.
4. **Given** o professor edita ou exclui uma avaliação, **When** confirma a ação, **Then** o histórico, o gráfico e o comparativo são atualizados imediatamente sem interferir em nenhum treino registrado.

---

### User Story 2 - Agenda de Aulas e Controle de Presença / Faltas (Priority: P1)

Como professor, quero organizar minha agenda semanal e diária de atendimentos, marcar presença, falta ou remarcação de cada aluno e enxergar imediatamente **"Quem treina hoje"** com atalho de 1 clique para iniciar a Sessão ao Vivo.

**Why this priority**: Transforma o aplicativo no painel diário real de operação do personal: antes mesmo de o treino ser salvo, o professor controla quem está agendado, quem faltou e inicia a aula sem procurar o aluno manualmente.

**Independent Test**: Acessar a Agenda, agendar aulas para hoje e outros dias da semana, testar o aviso visual de conflito de horário (sem bloquear atendimento em dupla), marcar uma aula como Presente e outra como Falta conferindo a taxa de presença, remarcar uma aula e clicar em **"Iniciar Sessão ao Vivo"** a partir de **"Quem treina hoje"** (tanto na Agenda quanto no Dashboard).

**Acceptance Scenarios**:

1. **Given** o professor acessa a área de Agenda, **When** agenda uma aula informando aluno, data, horário de início, duração em minutos, divisão/foco opcional e observação opcional, **Then** a aula aparece nas visões diária e semanal de forma ordenada por horário.
2. **Given** duas aulas são agendadas com sobreposição de horário para o mesmo dia, **When** o professor visualiza ou salva o agendamento, **Then** o sistema exibe um aviso visual discreto de conflito de horário, mas permite confirmar o agendamento (suportando atendimento em dupla ou grupo).
3. **Given** existem aulas agendadas, **When** o professor altera o status de uma aula para **Presente / Concluída**, **Falta** ou **Remarcada** (atualizando data/horário na remarcação), **Then** o sistema atualiza imediatamente o resumo do período exibindo total de aulas, presenças, faltas e taxa de presença percentual.
4. **Given** o professor possui aulas marcadas para a data atual, **When** abre a Agenda ou o Dashboard, **Then** o bloco **"Quem treina hoje"** exibe os alunos do dia com horário e atalho de 1 clique **"Iniciar Sessão ao Vivo"**, abrindo a aula já preenchida com o aluno e o foco/divisão correspondente.

---

### User Story 3 - Gestão Financeira: Planos, Mensalidades e Pagamentos (Priority: P2)

Como professor, quero definir o plano contratado por cada aluno, controlar mensalidades pagas, pendentes, vencendo em breve ou em atraso, acompanhar meu resumo financeiro mensal e enviar lembretes cordiais de cobrança via WhatsApp.

**Why this priority**: Para ser uma ferramenta comercial completa para outros professores, o controle básico de receita, inadimplência e vencimentos dispensa planilhas paralelas e melhora o fluxo de caixa.

**Independent Test**: Definir um plano mensal com valor e dia de vencimento para dois alunos, gerar as cobranças do mês no painel Financeiro, marcar uma como **Pago** (conferindo atualização dos cartões Recebido / A Receber / Em Atraso), filtrar por status/mês e acionar **"Enviar Lembrete no WhatsApp"** para uma cobrança pendente ou atrasada verificando a mensagem formatada em português e padrão monetário brasileiro.

**Acceptance Scenarios**:

1. **Given** o professor acessa o perfil de um aluno ou a área Financeira, **When** configura o plano comercial do aluno (nome do plano, periodicidade Mensal/Trimestral/Semestral/Pacote/Personalizado, valor em R$, dia de vencimento de 1 a 31 e status Ativo/Pausado/Cancelado), **Then** o plano fica salvo e associado ao aluno sem afetar seus treinos.
2. **Given** existem alunos ativos com plano configurado, **When** o professor clica em **"Gerar cobranças do mês"** selecionando o mês/ano desejado, **Then** o sistema cria apenas as mensalidades que ainda não existam para aquela competência (sem duplicar lançamentos existentes).
3. **Given** existem lançamentos registrados, **When** o professor abre o painel Financeiro, **Then** visualiza claramente os totais do mês (**Recebido**, **A Receber**, **Em Atraso**), a contagem de alunos em dia e atrasados, filtros por mês, status e aluno, e classificação automática entre **Pago**, **Pendente**, **Vencendo em breve** (até 5 dias do vencimento) e **Em atraso**.
4. **Given** um lançamento está pendente, vencendo ou atrasado, **When** o professor clica em **"Marcar como Pago"** (com data e forma de pagamento opcional) ou **"Lembrete WhatsApp"**, **Then** o status atualiza imediatamente no painel ou o WhatsApp é aberto com mensagem cordial pré-preenchida (priorizando WhatsApp com alternativa para telefone).

---

### User Story 4 - Link Público / Portal Somente-Leitura do Aluno (Priority: P2)

Como professor, quero gerar um link exclusivo e revogável para cada aluno acompanhar sua Ficha Ativa, últimos treinos, recordes recentes e (se eu autorizar) sua última avaliação física, diretamente pelo celular ou computador sem precisar criar senha.

**Why this priority**: Reduz o envio manual repetitivo de imagens/textos e eleva drasticamente a percepção profissional do acompanhamento para o aluno final, mantendo o controle total de privacidade nas mãos do professor.

**Independent Test**: No perfil de um aluno com Ficha Ativa e treinos registrados, gerar o link de compartilhamento, abri-lo em modo anônimo (sem login) confirmando que exibe identidade do personal, ficha, últimos treinos, frequência/PRs e respeita a opção de exibir/ocultar avaliação física — e **nunca** exibe dados financeiros, e-mail ou telefone; depois, regenerar ou desativar o link e confirmar que o link anterior deixa de funcionar imediatamente.

**Acceptance Scenarios**:

1. **Given** o professor está no perfil de um aluno, **When** ativa o **Link do Portal do Aluno**, **Then** o sistema gera um link único e oferece ações de **Copiar link**, **Enviar no WhatsApp**, alternar **Exibir última avaliação física**, **Gerar novo link** (invalidando o anterior) e **Desativar link**.
2. **Given** um aluno acessa seu link ativo em qualquer dispositivo sem login, **When** a página carrega, **Then** exibe em layout responsivo de leitura: identidade profissional do personal (nome, CREF, Instagram e assinatura quando configurados), nome do aluno, **Ficha Ativa (A/B/C)** com exercícios prescritos, histórico resumido dos últimos treinos, indicadores de frequência/recordes recentes e resumo da última avaliação física (apenas quando autorizado pelo professor).
3. **Given** o portal público é acessado por um link ativo, **When** o visitante inspeciona qualquer seção da página, **Then** **nenhum** dado financeiro (planos, valores, pagamentos), contato pessoal (e-mail, telefone, WhatsApp), observação interna sensível ou informação de outro aluno é exibido, e nenhuma alteração é permitida.
4. **Given** o link foi desativado, regenerado (acessando o link antigo) ou digitado incorretamente, **When** alguém tenta abri-lo, **Then** é exibida uma mensagem amigável informando que o link não está mais disponível ou é inválido, sem expor informações internas.

---

### Edge Cases

- **Avaliação física com dados parciais (apenas peso)**: salvar normalmente sem exigir altura, % gordura ou medidas; omitir IMC quando sem altura (nunca exibir `NaN`, erro ou zero falso).
- **Aluno com apenas 1 avaliação física**: exibir resumo atual de forma limpa, orientando que o comparativo entre datas será habilitado a partir da segunda avaliação.
- **Falha no envio de foto opcional de avaliação**: permitir salvar as medidas mesmo se o envio da imagem falhar, avisando claramente o professor.
- **Conflito de horário na Agenda**: exibir alerta visual claro sem bloquear o agendamento quando o professor atende mais de um aluno no mesmo horário.
- **Mensalidade com dia de vencimento 29, 30 ou 31 em meses mais curtos (ex.: fevereiro)**: ajustar automaticamente a data de vencimento para o último dia válido daquele mês.
- **Mensalidade paga após a data de vencimento**: classificar como **Pago** exibindo a data real de pagamento (não permanecer como atrasada).
- **Geração duplicada de cobranças no mesmo mês**: impedir criação de mensalidade repetida para o mesmo aluno e competência quando já existir lançamento equivalente.
- **Exclusão de aluno**: remover automaticamente avaliações, agendamentos, planos, pagamentos e link público associados (invalidando o portal imediatamente), sem deixar registros órfãos.
- **Fotos de avaliação física no portal público**: por privacidade, o portal público exibe apenas o resumo numérico da última avaliação (quando autorizado); fotos permanecem estritamente privadas para o professor.
- **Isolamento total entre contas e preservação do legado**: todos os novos recursos respeitam a separação por professor e **não** modificam nem apagam alunos, treinos, modelos, catálogo ou configurações dos Ciclos 1 e 2.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema DEVE disponibilizar no perfil do aluno uma seção de **Avaliação Física** permitindo criar, editar e excluir avaliações datadas contendo peso em kg (obrigatório), altura em cm opcional, percentual de gordura corporal opcional, circunferências corporais opcionais (tórax, cintura, abdômen, quadril, braço direito/esquerdo, coxa direita/esquerda e panturrilha direita/esquerda) e observações opcionais.
- **FR-002**: O sistema DEVE calcular automaticamente o IMC sempre que peso e altura válidos estiverem presentes e apresentar histórico cronológico, gráfico de evolução selecionável por métrica e comparativo lado a lado entre duas avaliações com diferenças absolutas com sinal.
- **FR-003**: O sistema DEVE permitir anexar opcionalmente fotos de evolução (frente, lado e costas) em cada avaliação física, mantendo acesso estritamente restrito ao professor autenticado e permitindo comparação visual entre duas avaliações.
- **FR-004**: O sistema DEVE disponibilizar uma área dedicada de **Agenda** (acessível pela navegação principal) com visões diária e semanal para criar, editar, remarcar, excluir e filtrar aulas por período e status (**Agendada**, **Presente / Concluída**, **Falta**, **Remarcada**).
- **FR-005**: Cada aula agendada DEVE registrar aluno, data, horário de início, duração em minutos (padrão 60 min), foco/divisão opcional e observação opcional, exibindo aviso visual discreto em caso de sobreposição de horário sem bloquear o agendamento.
- **FR-006**: O sistema DEVE calcular e exibir no período selecionado da Agenda o resumo de total de aulas, presenças, faltas e taxa de presença percentual.
- **FR-007**: O sistema DEVE exibir o bloco **"Quem treina hoje"** tanto na Agenda quanto no Dashboard, contendo atalho de 1 clique **"Iniciar Sessão ao Vivo"** já preenchendo o aluno e o foco/divisão da aula agendada.
- **FR-008**: O sistema DEVE disponibilizar uma área dedicada **Financeiro** (acessível pela navegação principal) e uma seção de plano no perfil do aluno permitindo configurar plano comercial (nome, periodicidade Mensal/Trimestral/Semestral/Pacote/Personalizado, valor em R$, dia de vencimento `1–31` e status Ativo/Pausado/Cancelado).
- **FR-009**: O sistema DEVE permitir registrar lançamentos financeiros avulsos e gerar automaticamente as cobranças de um mês/ano para todos os alunos ativos com plano configurado, evitando duplicidade para o mesmo aluno e competência e ajustando dias `29–31` ao último dia válido de meses curtos.
- **FR-010**: O painel Financeiro DEVE classificar automaticamente cada cobrança como **Pago**, **Pendente**, **Vencendo em breve** (vencimento em até 5 dias) ou **Em atraso** (vencida e não paga), exibindo totais mensais em padrão monetário brasileiro (**Recebido**, **A Receber**, **Em Atraso**) e filtros por mês, status e aluno.
- **FR-011**: O sistema DEVE permitir marcar qualquer cobrança como **Pago** em 1 clique (com data real e forma de pagamento opcional: Pix, Dinheiro, Cartão, Transferência ou Outra) e oferecer botão **"Lembrete WhatsApp"** com mensagem cordial pré-preenchida priorizando o WhatsApp do aluno com alternativa para telefone.
- **FR-012**: O sistema DEVE permitir gerar, copiar, enviar via WhatsApp, regenerar (invalidando imediatamente o link anterior) e desativar um **Link Público de Portal do Aluno** exclusivo por aluno, com controle individual para exibir ou ocultar o resumo numérico da última avaliação física.
- **FR-013**: O **Portal Somente-Leitura do Aluno** DEVE ser acessível sem login a partir de um link ativo, responsivo para celular e computador, exibindo: identidade profissional do personal (quando configurada), nome do aluno, **Ficha Ativa (A/B/C)**, histórico resumido dos últimos treinos, indicadores de frequência/recordes recentes e resumo numérico da última avaliação física (apenas quando autorizado).
- **FR-014**: O Portal Somente-Leitura do Aluno NÃO DEVE exibir dados financeiros (planos, valores, pagamentos), e-mail, telefone, WhatsApp, fotos de avaliação física, observações internas nem informações de outros alunos, e NÃO DEVE permitir nenhuma operação de escrita.
- **FR-015**: Quando o link público for inválido, estiver desativado ou tiver sido substituído por um novo, o sistema DEVE apresentar tela amigável de link indisponível sem expor detalhes internos.
- **FR-016**: Todos os dados e imagens novos deste ciclo (avaliações físicas, fotos, agendamentos, planos, pagamentos e links públicos) DEVEM permanecer estritamente isolados por professor autenticado (exceto a visualização controlada do portal público) e remover vínculos automaticamente caso um aluno seja excluído, preservando integralmente todos os dados anteriores dos Ciclos 1 e 2.

### Key Entities *(include if feature involves data)*

- **Avaliação Física**: Registro corporal datado vinculado a um aluno (peso, altura opcional, IMC derivado, % gordura opcional, circunferências opcionais, observações e fotos privadas opcionais de frente/lado/costas).
- **Aula Agendada**: Compromisso na agenda do professor vinculado a um aluno, com data, horário, duração, divisão/foco opcional, observação e status de comparecimento (Agendada, Presente, Falta, Remarcada).
- **Plano Comercial do Aluno**: Acordo recorrente ou pacote vinculado a um aluno (nome do plano, periodicidade, valor monetário, dia de vencimento e status Ativo/Pausado/Cancelado).
- **Cobrança / Pagamento**: Lançamento financeiro vinculado a um aluno (e opcionalmente ao plano), com competência (`MM/AAAA`), data de vencimento, valor, status de pagamento, data real de recebimento e forma de pagamento opcional.
- **Link de Portal do Aluno**: Credencial revogável e única vinculada a um aluno, controlando se o portal está ativo e se o resumo numérico da última avaliação física pode ser exibido.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Professores conseguem registrar uma nova avaliação física com cálculo imediato de IMC e visualizar evolução/comparativo antes-e-depois em menos de 1 minuto.
- **SC-002**: A partir do bloco **"Quem treina hoje"** (Agenda ou Dashboard), o professor inicia a Sessão ao Vivo do próximo aluno em exatamente 1 clique, já com aluno e foco/divisão preenchidos.
- **SC-003**: A geração mensal de cobranças evita 100% de duplicidades por aluno/competência e atualiza corretamente os totais **Recebido**, **A Receber** e **Em Atraso** no instante da baixa de pagamento.
- **SC-004**: 100% dos links ativos abrem o Portal Somente-Leitura do Aluno em dispositivos móveis e desktop sem exigir login, exibindo zero dados financeiros ou contatos privados, e links regenerados/desativados param de responder imediatamente.
- **SC-005**: 100% dos dados dos Ciclos 1 e 2 (alunos, treinos, modelos, catálogo, apelidos e perfil profissional) permanecem preservados e isolados entre contas de professores diferentes.
- **SC-006**: A exclusão de um aluno limpa 100% dos seus registros de avaliação, agenda, financeiro e acesso ao portal público sem deixar dados órfãos.

## Assumptions

- **Gestão financeira gerencial**: o controle de planos e mensalidades cobre registro, status, resumos e lembrete via WhatsApp; integração automática com gateway de pagamento (Pix automático/cartão/boleto) fica fora do escopo desta versão.
- **Agenda própria**: a agenda funciona de forma autônoma dentro do aplicativo; sincronização bidirecional com calendários externos fica fora do escopo desta versão.
- **Portal somente-leitura sem senha**: o aluno acessa exclusivamente via link revogável gerado pelo professor; contas separadas com login próprio para alunos ficam fora do escopo desta versão.
- **Fotos de avaliação privadas**: as imagens de frente/lado/costas ficam visíveis apenas para o professor autenticado e não são expostas no link público do aluno.
- **Moeda e datas**: valores financeiros seguem o Real brasileiro (`R$ 1.250,00`) e datas seguem o padrão brasileiro (`dd/MM/yyyy`) no fuso horário local.
