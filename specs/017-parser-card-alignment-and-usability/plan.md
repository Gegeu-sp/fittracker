# Implementation Plan: Alinhamento do Cartão Exportado do Parser e Pacote Completo de Usabilidade

**Branch**: `017-parser-card-alignment-and-usability` | **Date**: 2026-12-30 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/017-parser-card-alignment-and-usability/spec.md`

## Summary

Corrigir integralmente o alinhamento, justificação, quebra de texto, largura de números e fidelidade do PNG exportado do Parser (`P1–P6`) trocando CSS Grid por Flexbox explícito com larguras fixas, `overflowWrap: "break-word"`, `whiteSpace: "nowrap"`, `onclone` no `html2canvas` e paridade com o modal **Pré-visualizar**. Em paralelo, entregar o pacote completo de usabilidade (`U1–U7`): rascunho no Parser + seletor direto de Ficha Ativa/Modelo no Parser e na Sessão, ocultação condicional do botão Evolution API não configurado, passo de carga configurável (`1 / 2 / 2,5 / 5 kg`), barra inferior mobile convivendo com o cronômetro flutuante, indicador de último treino + atalhos nos cards de Alunos, exercício extra e troca de senha no App do Aluno, e recorrência semanal na Agenda — **zero migrações SQL e zero novas dependências npm**.

## Technical Context

**Language/Version**: TypeScript 5.8, React 18  
**Primary Dependencies**: Vite 5, Tailwind CSS 3.4, shadcn/ui, TanStack Query 5, Lucide Icons, `html2canvas`, Supabase JS v2 (**zero novas dependências npm**)  
**Storage**: `localStorage` escopado por `userId` (rascunho do Parser e passo de carga) + tabelas Supabase já existentes (**zero alterações de esquema**)  
**Testing**: Vitest 2.1.9  
**Target Platform**: Web responsiva (Desktop + Mobile)  
**Project Type**: Aplicação web SPA  
**Performance Goals**: Renderização consistente do cartão PNG mesmo em treinos de 15+ exercícios; zero chamadas extras à API em `/students`  
**Constraints**: Zero migrações SQL, compatibilidade com `strictNullChecks: false`, ESLint 0 erros e 0 avisos novos  
**Scale/Scope**: 1 nova lib pura + 1 suite de testes, 2 novos componentes reutilizáveis e ajustes cirúrgicos nos módulos existentes

## Constitution Check

- **Princípio I (Integridade do Domínio)**: **PASS** — lógica pura de rascunho, passo de carga, recorrência semanal, dias relativos e exercício extra em `src/lib/`.
- **Princípio II (Segurança)**: **PASS** — rascunhos isolados por `userId`; troca de senha do aluno usa `supabase.auth.updateUser` da própria sessão sem expor privilégios.
- **Princípio III (Arquitetura em Camadas)**: **PASS** — batch insert da agenda encapsulado em `src/services/apiSchedule.ts`; componentes focados em UI.
- **Princípio IV (Confiabilidade)**: **PASS** — envio `wa.me` mantido independente da Evolution API; rascunhos protegem contra perda de digitação.
- **Princípio V (Testes Automatizados)**: **PASS** — testes Vitest cobrindo `parserDraft`, `workoutCardLayout`, `scheduleHelpers` e `studentCheckin`.
- **Princípio VI (Simplicidade)**: **PASS** — zero novas dependências npm e zero migrações.

## Project Structure

```text
specs/017-parser-card-alignment-and-usability/
├── spec.md
├── checklists/requirements.md
├── research.md
├── data-model.md
├── contracts/usability-and-card-contracts.md
├── quickstart.md
├── plan.md
└── tasks.md

flexi-train-reports/src/
├── lib/
│   ├── parserDraft.ts                                   # [NEW] rascunho Parser + passo de carga (1/2/2,5/5 kg)
│   ├── workoutCardLayout.ts                             # [MOD] larguras balanceadas (volumeWidth 118–126px)
│   ├── workoutCardExport.ts                             # [MOD] scrollX/Y 0 + onclone SVG fix
│   ├── scheduleHelpers.ts                               # [MOD] expandWeeklyRecurrenceDates + formatRelativeDaysLabel
│   ├── studentCheckin.ts                                # [MOD] isExtra + createExtraCheckinExercise
│   └── __tests__/
│       ├── parserDraft.test.ts                          # [NEW]
│       ├── workoutCardLayout.test.ts                    # [MOD]
│       ├── scheduleHelpers.test.ts                      # [MOD]
│       └── studentCheckin.test.ts                       # [MOD]
├── services/
│   └── apiSchedule.ts                                   # [MOD] createScheduledSessionsBatch
├── components/
│   ├── MobileBottomNav.tsx                              # [NEW] barra fixa inferior mobile (5 atalhos)
│   ├── App.tsx                                          # [MOD] montar MobileBottomNav + pb-16 md:pb-0
│   ├── WorkoutParser.tsx                                # [MOD] rascunho, preselectedAlunoId, props efetivas modal, API flag
│   ├── StudentList.tsx                                  # [MOD] último treino + botões rápidos Sessão/Treino/WhatsApp
│   ├── SchedulePage.tsx                                 # [MOD] recorrência semanal no modal de aula
│   ├── WorkoutSession.tsx                               # [MOD] pb-44 md:pb-28 para conviver com MobileBottomNav
│   ├── parser/
│   │   ├── LoadPlanOrTemplatePopover.tsx                # [NEW] seletor direto Ficha Ativa / Modelo
│   │   ├── WorkoutCardPreview.tsx                       # [MOD] Flexbox explícito, alinhamento e quebra natural
│   │   ├── WorkoutCardPreviewModal.tsx                  # [MOD] aceitar trainerSignatureLine
│   │   ├── WorkoutInputPanel.tsx                        # [MOD] botão Limpar rascunho + LoadPlanOrTemplatePopover
│   │   └── WorkoutResultPanel.tsx                       # [MOD] ocultar Enviar Cartão se Evolution API não configurada
│   ├── session/
│   │   ├── SessionFloatingTimerBar.tsx                  # [MOD] bottom-[4.75rem] md:bottom-3
│   │   └── SessionParserSection.tsx                     # [MOD] LoadPlanOrTemplatePopover + seletor passo de carga
│   └── student-app/
│       ├── StudentAppShell.tsx                          # [MOD] + Adicionar exercício e Alterar senha
│       └── StudentCheckinExerciseCard.tsx               # [MOD] badge Extra + botão remover exercício extra
```

**Structure Decision**: Segue fielmente a arquitetura existente sem adicionar dependências nem migrações.

## Complexity Tracking

Nenhuma violação à Constituição FitTracker v1.0.0.
