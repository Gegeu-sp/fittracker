# Quickstart & Validation Guide: Alinhamento do Cartão Exportado do Parser e Usabilidade

**Feature**: `017-parser-card-alignment-and-usability`

## Validação Automatizada
- `npm --prefix flexi-train-reports test`
- `npm --prefix flexi-train-reports run lint`
- `npx --prefix flexi-train-reports tsc --noEmit -p flexi-train-reports/tsconfig.app.json`
- `npm --prefix flexi-train-reports run build`

## Cenários Manuais
1. **US1 — Cartão PNG do Parser (`P1–P6`)**: Carregue um treino com 8–12 exercícios, incluindo nomes longos (ex.: `Elevação lateral inclinada com halteres no banco`) e volume `> 10.000 kg`. Role a página, abra **Pré-visualizar**, compare assinatura/frase/alinhamento, clique em **Baixar Story** e inspecione o PNG: colunas alinhadas sob Séries/Reps/Volume, cabeçalho Exercício alinhado aos nomes, zero corte no meio de palavra, números em linha única e ícones alinhados.
2. **US2 — Parser & Sessão (`U1`, `U4`, `U7`)**: Digite parte de um treino em `/parser`, navegue para `/` e volte (rascunho restaurado + botão **Limpar**). Use **Carregar Modelo** em `/parser` e `/session`. Confirme ausência de **Enviar Cartão** se Evolution API não estiver configurada. Em `/session`, mude passo de carga para `2,5 kg` e `5 kg` e teste `- / +`.
3. **US3 — Mobile Bottom Nav & Cards de Alunos (`U2`, `U3`)**: Em `375×812`, navegue pelas 5 abas na barra inferior fixa; em `/session`, role para ver a barra flutuante do cronômetro posicionada *acima* da barra inferior sem sobreposição. Em `/students`, confira *"Hoje / Há Xd / Sem treinos"* e os atalhos **Sessão**, **Treino** e **WhatsApp**.
4. **US4 — App do Aluno (`U5`)**: Logado como aluno, adicione um exercício extra (`+ Adicionar exercício`), confirme recálculo e remoção opcional antes do check-in; teste **Alterar senha** no cabeçalho.
5. **US5 — Agenda Recorrente (`U6`)**: Em `/schedule`, crie aula com **Repetir semanalmente** em Seg/Qua/Sex por 4 semanas (prévia: 12 aulas) e confirme criação em lote com alertas de conflito não bloqueantes.
