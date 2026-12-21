# Feature Specification: Padronização Numérica Brasileira em Todo o Aplicativo

**Feature Branch**: `010-brazilian-number-formatting`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "Padronizar todas as sequências numéricas exibidas e exportadas no aplicativo para o padrão brasileiro (ex.: 8.712 kg, 87.120 kg e 8.712,5 kg), eliminando formatos com ponto decimal americano ou '.0' desnecessário em todo o sistema."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Volumes e Cargas no Padrão Brasileiro em Parser, Sessão e Histórico (Priority: P1)

Ao consultar ou registrar treinos no Parser, na Sessão ao Vivo e no Histórico, o professor e o aluno precisam ler todos os valores de volume e carga no formato numérico brasileiro — ponto (`.`) como separador de milhar e vírgula (`,`) como separador decimal exibida apenas quando houver fração real, sem `.0` sobrando ao final de números inteiros.

**Why this priority**: Elimina a divergência mais visível e incômoda do uso diário (`8712.0 kg` em vez de `8.712 kg` / `87.120 kg`) nas três telas centrais de registro de treino (`N1`, `N2`, `N5`).

**Independent Test**: Processar um treino cujo volume total seja inteiro acima de mil (ex.: `8712`), outro com decimal (ex.: `8712,5`) e outro acima de dez mil (ex.: `87120`) no Parser, na Sessão ao Vivo e no Histórico, confirmando exibição como `8.712 kg`, `8.712,5 kg` e `87.120 kg` nos cards, exercícios, séries e resumos textuais.

**Acceptance Scenarios**:

1. **Given** um volume total, por exercício ou por série igual a `8712`, **When** exibido no Parser, na Sessão ao Vivo ou na tabela do Histórico, **Then** o valor aparece como `8.712 kg` (ou `8.712` na coluna com unidade no cabeçalho), sem `.0` ou `,0`.
2. **Given** um volume com valor decimal real (ex.: `8712.5` ou `12.5`), **When** exibido em qualquer tela ou resumo textual, **Then** o valor aparece como `8.712,5 kg` e `12,5 kg`.
3. **Given** um volume acima de dez mil (ex.: `87120`), **When** exibido nos totais, detalhes ou resumos, **Then** o valor aparece como `87.120 kg`.
4. **Given** a digitação de um treino no Parser, **When** o professor informa cargas usando tanto vírgula (`57,5kg`) quanto ponto (`57.5kg`), **Then** ambos continuam sendo interpretados corretamente sem alterar os cálculos existentes.

---

### User Story 2 - Consistência Independente do Idioma do Navegador (Priority: P2)

Relatórios mensais, mensagens prontas para compartilhamento, cartões exportáveis e dicas visuais de gráficos precisam exibir sempre separação numérica brasileira, mesmo quando abertos em celulares ou computadores configurados em inglês ou outro idioma.

**Why this priority**: Impede que o mesmo treino apareça como `8,712 kg` para um professor e `8.712 kg` para outro (`N3`, `N5`).

**Independent Test**: Gerar um relatório mensal, copiar o texto de compartilhamento do treino e inspecionar dicas de gráficos em um ambiente configurado em outro idioma, confirmando manutenção rigorosa de ponto de milhar e vírgula decimal.

**Acceptance Scenarios**:

1. **Given** um dispositivo com idioma regional diferente do português, **When** o professor abre o relatório mensal do aluno, copia o texto de compartilhamento ou visualiza os gráficos, **Then** todos os números mantêm ponto (`.`) para milhar e vírgula (`,`) para decimais.
2. **Given** um cartão de treino exportado ou pré-visualizado, **When** contém séries, repetições e volumes elevados, **Then** todos os valores numéricos no cartão seguem o mesmo padrão brasileiro.

---

### User Story 3 - Decimais Técnicos, Percentuais, 1RM e Gráficos Padronizados (Priority: P3)

Nas análises avançadas do aluno, Dashboard e Relatórios, todos os indicadores técnicos — como índice de carga aguda/crônica (ACWR), frequência semanal, carga máxima estimada (1RM), variações percentuais, textos analíticos e eixos compactos de gráficos — precisam apresentar vírgula decimal e ponto de milhar de maneira uniforme.

**Why this priority**: Conclui a coerência visual e comercial em todas as abas secundárias e analíticas do aplicativo (`N4`, `N5`).

**Independent Test**: Abrir Dashboard, Relatórios e a ficha de análise de um aluno com histórico, verificando que ACWR (`1,15`), 1RM (`95,5 kg`), percentuais (`+12,4%`), frequência semanal (`3,5x/sem`), textos automáticos e eixos compactos (`8,7k`) não exibem ponto decimal americano.

**Acceptance Scenarios**:

1. **Given** um índice ACWR igual a `1.15`, **When** exibido em indicadores, tabelas, histórico de sessões, exportação por período ou textos automáticos, **Then** é apresentado como `1,15`.
2. **Given** uma variação percentual positiva de `12.4` ou negativa de `5.2`, **When** exibida em cartões, insights ou exportações, **Then** aparece como `+12,4%` ou `-5,2%`.
3. **Given** um valor de 1RM estimado igual a `95.5`, **When** exibido na tabela de força, detalhe de sessão ou insights, **Then** aparece como `95,5 kg`.
4. **Given** eixos compactos de gráficos com volume igual ou superior a `1.000`, **When** exibidos de forma abreviada, **Then** utilizam vírgula decimal (ex.: `8,7k` em vez de `8.7k`).

---

### Edge Cases

- O que acontece quando um valor numérico é zero (`0` ou `0.0`)? Deve ser exibido como `0` (ex.: `0 kg`, `0%`), sem casas decimais supérfluas.
- O que acontece quando um valor recebido é nulo, indefinido ou inválido? O formatador retorna um valor seguro (`0` ou indicador visual de ausência `—` conforme o contexto), nunca exibindo textos quebrados como valor inválido ou indefinido.
- O que acontece com valores negativos (ex.: variação percentual `-8,3%`)? O sinal negativo permanece preservado antes do número formatado.
- O que acontece com números muito altos (ex.: `1250000`)? Os pontos de milhar são aplicados em todos os grupos (`1.250.000`).
- O que acontece com coordenadas internas de desenho de gráficos? Valores internos de posicionamento visual continuam usando formato técnico numérico sem alteração para nunca quebrar a renderização.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001** (`N5`): O sistema MUST possuir uma fonte única e centralizada de regras de formatação numérica no padrão brasileiro, reutilizada por todas as telas, relatórios, cartões e textos exportados.
- **FR-002** (`N1`, `N2`): Todos os volumes e cargas exibidos ao usuário (Parser, cartão exportado, Sessão ao Vivo, Histórico, Dashboard, Relatórios e Análises do Aluno) MUST usar ponto (`.`) como separador de milhar e vírgula (`,`) como separador decimal exibida apenas quando houver parte fracionária (ex.: `8.712 kg`, `87.120 kg`, `8.712,5 kg`, `12,5 kg`).
- **FR-003** (`N1`): Todos os números inteiros exibidos ao usuário (séries, repetições, leituras e contagens) MUST usar ponto (`.`) como separador de milhar (ex.: `1.250`).
- **FR-004** (`N3`): Nenhuma exibição numérica voltada ao usuário MUST depender da configuração regional implícita do navegador ou sistema operacional.
- **FR-005** (`N4`): Indicadores decimais fixos (ACWR com 2 casas, frequência semanal com 1 casa, 1RM com 1 casa e percentuais com 1 casa) MUST usar vírgula (`,`) como separador decimal (ex.: `1,15`, `3,5x/sem`, `95,5 kg`, `+12,4%`).
- **FR-006** (`N4`): Rótulos compactos de milhares em eixos de gráficos MUST usar vírgula decimal quando apresentarem fração (ex.: `8,7k`).
- **FR-007** (`N1`): Resumos textuais gerados automaticamente (no Parser, relatório mensal, compartilhamento do cartão e exportação do período do aluno) MUST seguir integralmente o mesmo padrão brasileiro.
- **FR-008**: A padronização visual NÃO MUST alterar os valores numéricos armazenados no banco de dados nem a precisão dos cálculos internos de séries, repetições, volume, 1RM ou ACWR.
- **FR-009**: A interpretação de entradas textuais digitadas pelo professor no Parser e na Sessão ao Vivo MUST continuar aceitando tanto vírgula quanto ponto como separador decimal nas cargas.

### Key Entities

- **Regra de Formatação Numérica Brasileira**: Conjunto centralizado e determinístico de padrões para inteiros, volumes/cargas (com ocultação de zeros decimais sobrando), decimais fixos, percentuais com sinal opcional e abreviação compacta de milhares (`k`).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `0` ocorrências de volumes ou cargas exibidos no padrão americano (`8712.0 kg`, `8,712 kg`) em Parser, Sessão ao Vivo, Histórico, Dashboard, Relatórios, Cartões ou Análises do Aluno.
- **SC-002**: `100%` dos resumos textuais, relatórios exportáveis e dicas de gráficos mantêm formatação brasileira mesmo quando abertos em dispositivo configurado em idioma estrangeiro.
- **SC-003**: `100%` dos valores inteiros e decimais de exemplo (`8712` → `8.712`, `87120` → `87.120`, `8712.5` → `8.712,5`, `1.15` → `1,15`, `12.4%` → `+12,4%`, `8700` → `8,7k`) são validados automaticamente pela suíte de testes sem falhas.
- **SC-004**: `100%` dos testes automatizados, verificação de estilo, verificação de tipos e compilação final do aplicativo concluem com `0` erros e `0` alterações nos dados já gravados.

## Assumptions

- Mantém-se o padrão tipográfico oficial em português com espaço simples entre o número e a unidade (`8.712 kg`, `87.120 kg`, `8.712,5 kg`).
- Valores decimais de peso/volume são exibidos com até 1 casa decimal significativa, ocultando `,0` em números inteiros (ex.: `8.712 kg` em vez de `8.712,0 kg`).
- Nenhuma migração ou atualização retroativa de dados no banco de dados é necessária, pois a padronização atua exclusivamente na camada de apresentação e geração de textos.
- Coordenadas técnicas usadas internamente para desenhar gráficos permanecem inalteradas para garantir renderização correta.
