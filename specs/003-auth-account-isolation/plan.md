# Implementation Plan: Cadastro, Recuperação de Senha e Isolamento de Contas

**Branch**: `main` (Diretório da Feature: `003-auth-account-isolation`) | **Date**: 2026-12-15 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from [spec.md](./spec.md)

## Summary

Corrigir o vazamento entre contas autenticadas no FitTracker e completar a tela de autenticação com fluxos de **Criar conta** e **Esqueci minha senha** / **Redefinição de senha**. A solução combina três frentes coordenadas: (1) migração idempotente no Supabase PostgreSQL adicionando `user_id` com `DEFAULT auth.uid()`, backfill exclusivo dos dados históricos para a conta proprietária original (`argeurodrigues25@gmail.com`), ativação de Row Level Security (RLS) restrito a `TO authenticated` usando `(select auth.uid()) = user_id` e verificação hierárquica em tabelas filhas, além de provisionamento do bucket privado `avatars` por pasta do usuário; (2) gerenciamento centralizado de sessão (`AuthProvider` / `useAuth`) limpando o cache do TanStack Query (`queryClient.clear()`) e chaves do `localStorage` a cada troca de usuário ou logout, exibindo a conta conectada na interface e removendo o rótulo provisório `"Sair (Teste)"`; e (3) formulários validados com React Hook Form + Zod em `Login.tsx` e `ResetPassword.tsx` (`/reset-password`), respaldados por funções puras testáveis via Vitest em `src/lib/authValidation.ts` e serviços isolados em `src/services/apiAuth.ts`.

## Technical Context

**Language/Version**: TypeScript 5.8.3, React 18.3.1, PostgreSQL 17.6 (Supabase)  
**Primary Dependencies**: Vite 5.4.19, `@supabase/supabase-js` 2.57.4, `@tanstack/react-query` 5.83.0, `react-hook-form` 7.61.1, `zod` 3.25.76, `@hookform/resolvers` 3.10.0, `react-router-dom` 6.30.1, Tailwind CSS 3.4.17, shadcn/ui + Radix UI, `sonner` 1.7.4 (nenhuma nova dependência necessária)  
**Storage**: Supabase PostgreSQL (`public.alunos`, `public.workouts`, `public.exercises`, `public.exercise_sets`, `public.app_settings`), Supabase Storage (bucket privado `avatars`), `localStorage` escopado por `user.id` para preferências de integração WhatsApp  
**Testing**: Vitest 2.1.8 (`npm --prefix flexi-train-reports test`) + verificação SQL de RLS via Supabase MCP + checklist E2E em navegador  
**Target Platform**: Aplicação Web SPA responsiva (desktop e mobile) hospedada na Vercel (`https://fittracker-eta.vercel.app`) com rewrites SPA  
**Project Type**: Aplicação Web frontend em `flexi-train-reports/` conectada a BaaS Supabase (`efjqymevcxgsyuewftsd`)  
**Performance Goals**: Índices B-tree em `user_id` nas 5 tabelas e padrão `(select auth.uid())` (`InitPlan`) evitando impacto perceptível em listagens, dashboard e métricas sob RLS; limpeza instantânea de cache cliente em trocas de conta (< 100 ms)  
**Constraints**: Preservar integralmente os dados históricos da conta original durante migração; zero credenciais hardcoded; compatibilidade com modo offline resiliente (`ConnectionStatus`) e integração opcional com Evolution API/WhatsApp; toda a interface e erros em `pt-BR`  
**Scale/Scope**: Uso multiusuário para personal trainers individuais; 5 tabelas principais + 1 bucket de storage; 2 novos módulos puros/serviço, 1 novo hook, 1 nova tela de redefinição e atualização de 9 arquivos existentes

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio Constitucional | Verificação Pré-Design | Verificação Pós-Design | Evidência / Justificativa |
|---|---|---|---|
| **I. Integridade do Domínio de Treinos e Dados** | PASS | PASS | Não altera cálculos do parser nem métricas; reforça integridade referencial no banco (`ON DELETE CASCADE` em `user_id` + checagens `EXISTS` nas políticas `INSERT`/`UPDATE` de `workouts`, `exercises` e `exercise_sets`). |
| **II. Segurança, Autenticação e Zero Segredos no Código** | PASS | PASS | Elimina diretamente a dívida de RLS `USING (true)` nas 5 tabelas do app e no bucket `avatars`; usa `(select auth.uid())` com `TO authenticated`; nunca autoriza via `user_metadata`; zero novas chaves hardcoded. |
| **III. Arquitetura em Camadas e Tipagem Estrita Progressiva** | PASS | PASS | Separa lógica pura (`src/lib/authValidation.ts`), serviço (`src/services/apiAuth.ts`), estado de sessão (`src/hooks/useAuth.tsx`) e UI (`Login.tsx`, `ResetPassword.tsx`, `Sidebar.tsx`, `App.tsx`); utiliza React Hook Form + Zod, invalidação/limpeza explícita do TanStack Query, tipos atualizados em `types.ts` e zero `any`. |
| **IV. Confiabilidade, Modo Offline Gracioso e Resiliência** | PASS | PASS | Tratamento de falhas de rede em português em todos os fluxos de auth; `getAlunoById` usa `.maybeSingle()` para lidar graciosamente com ausência/bloqueio; integração WhatsApp permanece isolada por usuário sem afetar o núcleo. |
| **V. Qualidade Verificável e Testes Automatizados** | PASS | PASS | Toda a lógica pura em `src/lib/authValidation.ts` é coberta por testes unitários Vitest (`src/lib/__tests__/authValidation.test.ts`), além de validação pré-merge com `lint`, `build`, `test` e verificação RLS/advisors no Supabase. |
| **VI. Foco no Escopo, UX e Simplicidade** | PASS | PASS | Mantém estritamente o escopo pedido (cadastro, esqueci minha senha, redefinição e isolamento); remove explicitamente o botão provisório `"Sair (Teste)"` conforme exigido pela Constituição; evita tabelas extras desnecessárias (YAGNI). |

## Project Structure

### Documentation (this feature)

```text
specs/003-auth-account-isolation/
├── plan.md                                  # Este documento (/speckit-plan)
├── research.md                              # Decisões técnicas e diagnóstico (Fase 0)
├── data-model.md                            # Alterações de esquema, matriz RLS, Storage e estados de auth (Fase 1)
├── quickstart.md                            # Guia de verificação automatizada, SQL e E2E (Fase 1)
├── contracts/
│   └── auth-and-isolation-contracts.md      # Contratos de funções, serviços, hooks, UI e migração (Fase 1)
└── tasks.md                                 # Gerado na próxima etapa (/speckit-tasks)
```

### Source Code (repository root)

```text
flexi-train-reports/
├── supabase/
│   └── migrations/
│       └── 20261215120000_auth_account_isolation_rls.sql   # [NOVO] user_id + backfill + RLS estrito + bucket avatars
└── src/
    ├── integrations/
    │   └── supabase/
    │       └── types.ts                                     # [MODIFICADO] incluir user_id e definição de app_settings
    ├── lib/
    │   ├── authValidation.ts                                # [NOVO] normalização, schemas Zod, tradução erros, escopo storage
    │   └── __tests__/
    │       └── authValidation.test.ts                       # [NOVO] suíte Vitest da lógica pura de autenticação e isolamento
    ├── services/
    │   ├── apiAuth.ts                                       # [NOVO] encapsulamento de login, cadastro único, reset e logout
    │   └── apiAlunos.ts                                     # [MODIFICADO] getAlunoById com .maybeSingle()
    ├── hooks/
    │   └── useAuth.tsx                                      # [NOVO] AuthProvider + limpeza queryClient/storage em troca/saída
    ├── components/
    │   ├── Login.tsx                                        # [MODIFICADO] modos Entrar, Criar conta e Esqueci minha senha
    │   ├── ResetPassword.tsx                                # [NOVO] tela dedicada /reset-password e link inválido/expirado
    │   ├── Sidebar.tsx                                      # [MODIFICADO] exibição da conta ativa (nome + e-mail)
    │   ├── Settings.tsx                                     # [MODIFICADO] chave whatsapp_instance_name escopada por usuário
    │   ├── WorkoutParser.tsx                                # [MODIFICADO] leitura da instância WhatsApp escopada por usuário
    │   └── WorkoutParserModel.tsx                           # [MODIFICADO] leitura da instância WhatsApp escopada por usuário
    └── App.tsx                                              # [MODIFICADO] AuthProvider, rota /reset-password e botão "Sair"
```

**Structure Decision**: Toda a aplicação permanece concentrada em `flexi-train-reports/`, preservando a separação em camadas já estabelecida nas features `001` e `002` (`lib/` pura testada, `services/` de acesso Supabase, `hooks/` de estado/sessão e `components/` focados em UI) e mantendo a migração versionada junto às existentes em `flexi-train-reports/supabase/migrations/`.

## Complexity Tracking

Nenhuma violação constitucional — tabela mantida vazia.
