# FitTracker (Flexi-Train) Constitution

## Core Principles

### I. Integridade do Domínio de Treinos e Dados (NON-NEGOTIABLE)
Toda conversão de texto de treino para estrutura de dados (`parseWorkoutTextModel`), bem como os cálculos de séries, repetições (incluindo formatos unilaterais como `10/10`), carga (kg) e volume total, DEVE residir em funções puras e determinísticas em `flexi-train-reports/src/lib/`, atuando como fonte única de verdade compartilhada entre parser, serviços e relatórios. Operações de escrita em `alunos`, `workouts`, `exercises` e `exercise_sets` DEVEM preservar integridade referencial e consistência dos totais agregados; criações, atualizações e exclusões NÃO DEVEM deixar registros órfãos nem estados parcialmente gravados. Métricas exibidas no Dashboard e nos Relatórios DEVEM derivar de dados reais persistidos; métricas simuladas ou valores fictícios hardcoded (como duração média fixa em `useMetrics.ts`) NÃO DEVEM ser introduzidos e valores simulados legados DEVEM ser substituídos por dados reais ou removidos.

**Racional**: O valor central do FitTracker é a precisão na gestão de carga de treinamento de força; divergências entre parser, banco de dados e relatórios comprometem a prescrição de treinos.

### II. Segurança, Autenticação e Zero Segredos no Código (NON-NEGOTIABLE)
Nenhuma credencial, chave de API, senha de banco ou token (incluindo chaves do Supabase e da Evolution API/WhatsApp) DEVE ser hardcoded no código-fonte ou em arquivos versionados; todas as configurações sensíveis DEVEM ser fornecidas via variáveis de ambiente (`VITE_*` exclusivamente para chaves públicas client-side, mantendo segredos privados fora do bundle do navegador). O acesso à aplicação DEVE respeitar o gatekeeper de autenticação via Supabase Auth (`src/App.tsx` e `src/components/Login.tsx`), e toda evolução de banco ou storage DEVE alinhar políticas de Row Level Security (RLS) e Storage ao modelo autenticado, eliminando políticas permissivas `USING (true)` conforme o endurecimento de segurança avançar. Rotas e ferramentas exclusivas de desenvolvimento (como `/dev/parser-tester`) NÃO DEVEM ficar acessíveis em builds de produção sem guarda explícita de ambiente (`import.meta.env.DEV`).

**Racional**: A análise do repositório evidenciou lacunas entre `SECURITY.md` e a implementação atual (chave hardcoded em `apiWhatsapp.ts`, senhas fixas em `whatsapp-server/docker-compose.yml`, policies RLS públicas e rota `/dev` exposta); este princípio bloqueia novas regressões e direciona a correção das vulnerabilidades existentes.

### III. Arquitetura em Camadas e Tipagem Estrita Progressiva
Componentes React em `src/components/` DEVEM concentrar-se em apresentação e interação; todo acesso ao Supabase, à Evolution API e ao `localStorage` DEVE ser encapsulado em `src/services/` ou hooks dedicados em `src/hooks/`. O estado remoto DEVE ser gerenciado via TanStack Query (`@tanstack/react-query`) com invalidação explícita de cache após mutações, e formulários DEVEM validar entradas com React Hook Form + Zod. Todo código novo ou refatorado DEVE evitar `any`, reutilizar tipos gerados do Supabase (`src/integrations/supabase/types.ts`) ou contratos de domínio explícitos, e decompor componentes extensos em módulos coesos (evitando crescer monolitos como `WorkoutParser.tsx`). Cálculos derivados NÃO DEVEM chamar `setState` durante o render (padrão legado em `Dashboard.tsx`), devendo usar `useMemo` ou seletores de consulta.

**Racional**: Separação clara de responsabilidades e tipagem disciplinada reduzem regressões silenciosas (atualmente amplificadas por `strict: false` no `tsconfig`) e viabilizam melhorias seguras.

### IV. Confiabilidade, Modo Offline Gracioso e Resiliência de Integrações
Falhas de rede ou indisponibilidade do Supabase ou da Evolution API NÃO DEVEM travar a interface nem produzir telas em branco; todos os serviços DEVEM tratar erros explicitamente, respeitar o estado offline gerenciado por `ConnectionStatus` e fornecer feedback claro ao usuário via `toast`/`sonner`. A integração com WhatsApp (Evolution API) DEVE permanecer opcional e desacoplada do núcleo da aplicação: gestão de alunos, parsing de treinos, persistência no histórico e geração de relatórios DEVEM operar integralmente mesmo com o servidor WhatsApp indisponível. O fluxo de envio via WhatsApp DEVE preservar a prioridade de contato (`whatsapp` com fallback para `telefone`) e exibir claramente o número de destino antes do envio.

**Racional**: O sistema apoia a rotina prática de um Personal Trainer; instabilidades de rede ou serviços Docker auxiliares não podem interromper o registro e a consulta de treinos.

### V. Qualidade Verificável e Testes Automatizados para Lógica Crítica
Toda alteração ou melhoria em lógica pura de domínio — especialmente `workoutParserModel`, agregações de métricas (`useMetrics`), normalização de datas e telefones — DEVE ser acompanhada de testes automatizados executáveis via CLI (padronizando Vitest para testes unitários e de integração). Nenhuma entrega DEVE ser considerada concluída sem passar nos portões automatizados configurados no projeto (`npm run lint`, `npm run build` em `flexi-train-reports/` e a suíte de testes assim que adicionada). A validação de equivalência e regressão do parser DEVE migrar gradualmente do componente manual `/dev/parser-tester` para casos de teste automatizados versionados.

**Racional**: O projeto atualmente não possui suíte de testes automatizados em `flexi-train-reports/package.json`; exigir testes em cada melhoria protege os formatos textuais de treino já suportados durante refatorações.

### VI. Foco no Escopo, UX de Dashboard/Relatórios e Simplicidade
O escopo do FitTracker permanece focado em gestão de treinos de força/musculação, cadastro de alunos, parser de texto para treino estruturado, histórico, dashboard/relatórios de carga e envio via WhatsApp; módulos fora desse domínio (como cardio ou fisiologia avançada) NÃO DEVEM ser introduzidos sem especificação aprovada e emenda constitucional quando aplicável. Melhorias de interface DEVEM priorizar clareza analítica no Dashboard e Relatórios, responsividade em desktop e mobile, consistência com Tailwind CSS + shadcn/ui + Radix UI + Recharts e remoção de elementos temporários (como o botão `"Sair (Teste)"` em `App.tsx`). Adote pragmatismo (YAGNI): evite dependências duplicadas (como `html2canvas` duplicado na raiz e em `flexi-train-reports/`), código morto e abstrações especulativas; toda nova dependência DEVE ser justificada.

**Racional**: Mantém o aplicativo sustentável para manutenção enxuta, alinhado ao roadmap do projeto e livre de complexidade acidental.

## Architectural & Technical Constraints

- **Estrutura do Repositório**: A aplicação web principal reside em `flexi-train-reports/` (Vite 5, React 18, TypeScript 5.8, Tailwind CSS 3.4, shadcn/ui, TanStack Query 5, React Hook Form + Zod, Recharts, Supabase JS v2, `html2canvas`); o servidor auxiliar de WhatsApp reside em `whatsapp-server/` (Evolution API v2.2.2 + PostgreSQL 15 + Redis via Docker Compose); o ambiente containerizado da aplicação web é orquestrado pelo `docker-compose.yml` raiz (porta host `8090` → container `8080`).
- **Persistência e Migrações**: O banco PostgreSQL no Supabase é definido pelas migrações em `flexi-train-reports/supabase/migrations/` (`alunos`, `workouts`, `exercises`, `exercise_sets`, `app_settings` e bucket `avatars`). Toda alteração de esquema ou política RLS DEVE ser versionada em nova migração SQL idempotente acompanhada da atualização de `flexi-train-reports/src/integrations/supabase/types.ts`.
- **Configuração de Ambiente**: A aplicação requer `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (com fallback suportado para `VITE_SUPABASE_PUBLISHABLE_KEY`). Configurações da Evolution API (URL base e chave) DEVEM ser externalizadas para variáveis de ambiente e jamais commitadas com segredos reais.
- **Idioma e Formatos**: Interface do usuário, mensagens de erro e documentação do produto DEVEM permanecer em Português (pt-BR). Datas DEVEM ser armazenadas em ISO (`YYYY-MM-DD`) no banco e apresentadas no padrão brasileiro (`dd/MM/yyyy`) na UI, evitando deslocamentos de fuso horário ao parsear datas sem hora.

## Development Workflow & Quality Gates

- **Fluxo Spec-Driven**: Melhorias estruturais ou novas funcionalidades DEVEM seguir o fluxo Spec Kit (`/speckit-specify` → `/speckit-plan` → `/speckit-tasks` → `/speckit-implement`), executando o **Constitution Check** antes do design técnico e antes da implementação.
- **Proteção de Branch e Revisão**: Alterações DEVEM ser desenvolvidas em branches dedicadas e integradas à `main` via Pull Request com verificação de: aderência ao estilo do projeto, ausência de credenciais expostas, cobertura de testes para lógica alterada, compatibilidade de banco/RLS e ausência de dependências inseguras.
- **Portões de Qualidade Pré-Merge** (executados em `flexi-train-reports/`):
  1. `npm run lint` sem novos erros (reduzindo progressivamente regras desabilitadas como `@typescript-eslint/no-unused-vars`).
  2. `npm run build` concluído com sucesso e sem erros de bundling/tipagem.
  3. Execução da suíte de testes automatizados (obrigatória assim que o runner de testes for configurado).
  4. Documentação sincronizada (`README.md` e `SECURITY.md` refletindo a arquitetura real de autenticação, variáveis de ambiente e comandos de execução).
- **Linha de Base de Dívidas Técnicas (Prioridades de Melhoria)**: Mapeadas na ratificação v1.0.0 para endereçamento incremental via especificações dedicadas:
  1. Externalizar segredos e URLs hardcoded em `src/services/apiWhatsapp.ts` e `whatsapp-server/docker-compose.yml`.
  2. Endurecer políticas RLS e Storage no Supabase (substituindo `USING (true)` por regras para sessões autenticadas).
  3. Configurar suíte de testes automatizados (Vitest) cobrindo `workoutParserModel.ts`, `useMetrics.ts` e serviços críticos, além de restringir `/dev/parser-tester` a ambiente de desenvolvimento.
  4. Refatorar `WorkoutParser.tsx` (1.779 linhas), corrigir `setState` durante render em `Dashboard.tsx`, substituir a métrica simulada `avgWorkoutDuration` e ativar progressivamente flags estritas do TypeScript.
  5. Polir UX de autenticação (integrar logout à Sidebar e remover `"Sair (Teste)"`), corrigir bugs visuais de avatares/gráficos, sincronizar `README.md`/`SECURITY.md` e remover o `package.json` duplicado na raiz.

## Governance

Esta Constituição prevalece sobre práticas informais e convenções ad-hoc do repositório. Todas as especificações, planos técnicos (`/speckit-plan`), listas de tarefas (`/speckit-tasks`) e revisões de Pull Request DEVEM verificar conformidade explícita com os Princípios I–VI e as Restrições Arquiteturais acima. Qualquer exceção temporária a um princípio DEVE ser documentada com justificativa técnica e plano de remediação no plano da funcionalidade correspondente.

Emendas a esta Constituição DEVEM ser realizadas via `/speckit-constitution`, contendo justificativa clara, atualização de `Last Amended` em formato ISO (`YYYY-MM-DD`) e incremento semântico de versão (`MAJOR.MINOR.PATCH`):
- **MAJOR**: remoção ou redefinição retroincompatível de princípios ou regras de governança.
- **MINOR**: adição de novo princípio/seção ou expansão material de diretrizes existentes.
- **PATCH**: esclarecimentos, correções redacionais ou refinamentos sem alteração semântica.

**Version**: 1.0.0 | **Ratified**: 2026-12-11 | **Last Amended**: 2026-12-11
