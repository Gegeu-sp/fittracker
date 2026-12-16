# Quickstart & Guia de Validação: Modernização de Layout, Dark Mode e Gráficos

**Feature**: `005-modern-layout-dark-mode`  
**Date**: 2026-12-16

---

## 1. Pré-requisitos e Verificações Automatizadas (CLI)

Executar a partir da raiz do repositório sem instalar nenhuma nova dependência:

1. **Suíte de Testes Vitest** (inclui `themePreferences.test.ts` + todos os testes existentes de domínio):
   - `npm --prefix flexi-train-reports test`
   - Esperado: 100% dos arquivos e casos aprovados (incluindo testes de tema, parser, timers, Bluetooth, métricas semanais, auth e analytics/exportação do aluno).
2. **Análise Estática e Lint**:
   - `npm --prefix flexi-train-reports run lint`
   - Esperado: 0 erros de lint.
3. **Verificação de Tipagem e Build de Produção**:
   - `npx --prefix flexi-train-reports tsc --noEmit -p flexi-train-reports/tsconfig.app.json`
   - `npm --prefix flexi-train-reports run build`
   - Esperado: 0 erros nos arquivos modificados/criados e geração limpa de `flexi-train-reports/dist/`.

---

## 2. Roteiros de Validação Funcional e Visual (Ponta a Ponta)

### Cenário A — Alternância de Tema e Persistência (`US1`)
1. Abrir o aplicativo em sessão limpa (ou limpar `fittracker-theme` do `localStorage`): confirmar que o **Dark Mode** refinado carrega diretamente sem flash branco na tela de Login/Dashboard.
2. Na barra superior (`AppHeader`), abrir o seletor de tema (`Escuro` / `Claro` / `Sistema`) e alternar para **Claro** e depois para **Escuro**; confirmar atualização imediata em cartões, textos, inputs, dropdowns, badges, tooltips e gráficos.
3. Ir em **Configurações (`/settings`)**, selecionar **Sistema** ou **Claro**, recarregar o navegador (`F5`) e verificar que a preferência permanece ativa.
4. Alterar o tema em seguida sair (`Sair`) e confirmar que a tela de Login / Criar conta / Esqueci a senha acompanha o mesmo tema escolhido com contraste legível.

### Cenário B — Navegação Global, Sidebar e Responsividade (`US2`)
1. Em desktop (`1280px` e `1440px`), percorrer `/`, `/students`, `/students/:id`, `/session`, `/parser`, `/workouts`, `/reports`, `/settings`:
   - Confirmar que não existe mais botão vermelho flutuante sobreposto ao canto direito do conteúdo.
   - Recolher e expandir a barra lateral (`SidebarTrigger`) verificando alinhamento dos ícones e contraste no tema Claro e no Escuro.
2. Em mobile (`360px–390px`), abrir e fechar o drawer lateral, alternar o tema e verificar que cabeçalho, tabelas e abas não produzem rolagem horizontal na página nem botões cortados.

### Cenário C — Gráficos Modernos em Dark e Light Mode (`US3`)
1. No **Dashboard (`/`)**, inspecionar o gráfico **Performance Semanal** em ambos os temas passando o mouse sobre barras para confirmar tooltip formatado (`kg`), eixos legíveis e gradientes suaves.
2. Em **Ficha do Aluno (`/students/:id`)**, verificar as abas `Visão Geral & Carga`, `Força (1RM) & Prilepin`, `Parser do Período`, `Pulso & Auditoria` e `Sessões` nos dois temas:
   - Confirmar que valores numéricos, ACWR, Pareto 80/20, Prilepin e reconciliação continuam idênticos aos treinos salvos.
   - Confirmar que alunos sem treinos no período exibem estados vazios informativos e bem acabados.

### Cenário D — Preservação de Funcionalidades e Exportações (`US4`)
1. Confirmar que todos os alunos e treinos existentes permanecem intactos na lista e histórico.
2. Testar ações reais existentes: iniciar cronômetro em `/session`, carregar/copiar treino em `/parser`, clicar em `Abrir no Parser de Treinos` na ficha do aluno, abrir `Relatório Mensal` e gerar cartão de treino.
3. Confirmar que cartões/relatórios exportados continuam legíveis tanto quando acionados em Light Mode quanto em Dark Mode.
