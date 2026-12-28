# Quickstart & Validation Guide: Acesso do Aluno, Check-in e Cronômetro Flutuante

**Feature**: `015-student-login-checkin-and-floating-timer`  
**References**: [spec.md](spec.md) · [data-model.md](data-model.md) · [contracts/student-checkin-and-timer-contracts.md](contracts/student-checkin-and-timer-contracts.md)

---

## Pré-requisitos
1. Migração `20261229120000_student_accounts_and_checkin.sql` aplicada no projeto Supabase `FitTracker Pro` (`efjqymevcxgsyuewftsd`).
2. Edge Function `manage-student-auth` publicada no `FitTracker Pro` (`verify_jwt: false`, validação Bearer JWT interna).
3. Portões de qualidade aprovados:
   - `npm --prefix flexi-train-reports test`
   - `npm --prefix flexi-train-reports run lint`
   - `npx --prefix flexi-train-reports tsc --noEmit -p flexi-train-reports/tsconfig.app.json`
   - `npm --prefix flexi-train-reports run build`
4. Um aluno de teste com pelo menos **1 Ficha Ativa** (ex.: Treino A e Treino B) e idealmente 1 treino anterior registrado.

---

## Cenário 1 — US1: Criar Acesso do Aluno (Opção A) e Validar Isolamento
1. Logado como **Personal**, acesse `/students/:id` do aluno de teste.
2. No card **Acesso do Aluno (Login & Senha)**:
   - Confirme que o e-mail vem pré-preenchido com o cadastro do aluno.
   - Defina uma senha inicial (mín. 6 caracteres) e clique em **Criar Acesso**.
   - **Esperado**: status muda para **Ativo** imediatamente (sem exigir confirmação de e-mail) e aparecem botões **Copiar Acesso**, **Enviar WhatsApp**, **Redefinir Senha** e **Desativar**.
3. Em janela anônima, acesse a tela de login e entre com o e-mail e senha do aluno.
   - **Esperado**: direciona diretamente ao **Espaço do Aluno** (sem Sidebar do personal).
4. Tente navegar manualmente para `/finance`, `/students` ou `/parser`.
   - **Esperado**: sistema permanece restrito ao espaço do aluno — zero acesso aos dados do personal.
5. De volta à sessão do Personal, clique em **Redefinir Senha** e depois **Desativar Acesso**.
   - **Esperado**: senha antiga falha; com acesso desativado, o aluno recebe mensagem clara bloqueando login e check-in. Reative ao final para o Cenário 2.

---

## Cenário 2 — US2: Treino do Dia, Ajuste de Carga e Check-in pelo Aluno
1. Logado como **Aluno**, confirme:
   - Divisão sugerida automaticamente (considerando Agenda do dia ou próxima da rotação da Ficha Ativa).
   - Possibilidade de alternar para outra divisão (ex.: Treino A ↔ Treino B).
   - Exibição da referência da última execução (quando houver) e cargas pré-carregadas.
2. Ajuste carga em kg, repetições (teste também formato unilateral `10/10` e peso corporal `0 kg`), adicione/remova uma série e marque séries como concluídas.
   - **Esperado**: totais ao vivo (**Exercícios, Séries, Repetições e Tonelagem em kg**) atualizam na hora com `0%` de divergência em relação ao Parser oficial (`parseWorkoutTextModel`).
3. Acione o temporizador de descanso opcional e teste `-15s`/`+15s`.
4. Recarregue a página (`F5`) antes de finalizar.
   - **Esperado**: rascunho em andamento é restaurado com os ajustes intactos.
5. Preencha PSE opcional (1–10) e observação, clique em **Fazer Check-in / Salvar Treino**.
   - **Esperado**: treino salvo atomicamente, rascunho limpo e histórico atualizado.
6. Tente enviar um segundo check-in na mesma data.
   - **Esperado**: exibe confirmação amigável anti-duplicidade antes de permitir salvar.

---

## Cenário 3 — US3: Cronômetro Flutuante e UX Mobile em `/session`
1. Abra `/session` em viewport mobile (`375×812` no DevTools ou celular real).
   - **Esperado**: bloco **Monitor Cardíaco (Bluetooth)** desconectado aparece em faixa compacta de 1 linha, aproximando o Parser.
2. Inicie o cronômetro da sessão no card principal e role para baixo até o **Parser Inteligente de Treinos (Sessão)** / **Checklist**.
   - **Esperado**: assim que o card principal sai da tela, surge automaticamente a **barra flutuante compacta** na parte inferior exibindo tempo da sessão, descanso, barra de progresso, `-15s`, `Iniciar/Pausar`, `+15s`, `Reiniciar` e botão de recolher.
3. Acione o botão rápido **Descanso** diretamente no cabeçalho do Parser/Checklist.
   - **Esperado**: o descanso inicia/reinicia imediatamente na barra flutuante sem precisar rolar para cima nem marcar checkbox.
4. Digite no campo de texto do Parser com o cronômetro rodando.
   - **Esperado**: digitação fluida, sem travamentos. Toque em **Recolher** na barra flutuante e confirme que o botão **Salvar Treino da Sessão** fica totalmente acessível.
5. Role de volta ao topo.
   - **Esperado**: a barra flutuante se oculta automaticamente ao reexibir o card principal.

---

## Cenário 4 — US4: Histórico do Aluno e Visibilidade para o Personal
1. No espaço do **Aluno**, abra a aba/seção **Histórico** e confirme o check-in recém-salvo e a contagem de sessões nos últimos 30 dias (sem dados financeiros nem notas privadas).
2. No painel do **Personal**, abra **Dashboard**, **Histórico (`/workouts`)** e **Ficha do Aluno (`/students/:id`)**.
   - **Esperado**: o treino salvo pelo aluno aparece imediatamente nos totais, métricas e gráficos com selo visual **`Check-in do Aluno`**, e o modelo original em **Modelos & Catálogo (`/templates`)** permanece inalterado.
