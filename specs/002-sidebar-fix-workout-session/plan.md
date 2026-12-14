# Implementation Plan: Correção da Barra Lateral e Aba de Sessão de Treino ao Vivo

**Branch**: `002-sidebar-fix-workout-session` | **Date**: 2026-12-14 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/002-sidebar-fix-workout-session/spec.md`

## Summary

Corrigir os defeitos estruturais e responsivos da barra lateral (`Sidebar.tsx` e `App.tsx`) — altura dos itens de menu, modo recolhido por ícones com tooltips, ocultação limpa de blocos textuais ao recolher, gatilho mobile visível no topo e fechamento automático da gaveta mobile — e introduzir a nova aba **Sessão de Treino** (`/session`) de forma modular e sem quebrar nenhuma funcionalidade existente. A nova aba combina cronômetro geral da sessão (`HH:MM:SS`), temporizador de descanso editável com atalhos e alerta opcional, painel opcional de monitor cardíaco via Web Bluetooth (perfil GATT padrão `0x180D`/`0x2A37` com degradação graciosa), área integrada do Parser Inteligente de Treinos reutilizando `parseWorkoutTextModel` como fonte única de verdade para quantificação exata de volume e salvamento direto vinculado ao aluno cadastrado (com invalidação de cache `['workouts']` e resumo editável da sessão nas observações).

## Technical Context

**Language/Version**: TypeScript 5.8 (`flexi-train-reports`), React 18.3, Vite 5.4, Node.js 24 LTS (mínimo >= 18)

**Primary Dependencies**: Tailwind CSS 3.4, shadcn/ui + Radix UI (`Sidebar`, `Sheet`, `Tooltip`, `Card`, `Select`, `Badge`, `Switch`), TanStack Query 5.83, `lucide-react`, `@supabase/supabase-js` 2.57, Web Bluetooth API + Web Audio API (nativas do navegador, zero novas dependências npm)

**Storage**: Supabase PostgreSQL existente (`alunos`, `workouts`, `exercises`, `exercise_sets`) — nenhuma migração SQL necessária; duração e resumo opcional de BPM salvos em `workouts.observacoes`

**Testing**: Vitest (`npm test` via `vitest run`) para testes unitários puros (`sessionTimers.test.ts`, `heartRateBluetooth.test.ts` + suíte existente de `workoutParserModel`, `workoutCardLayout`, `weeklyVolume`), somado a `npm run lint` e `npm run build`

**Target Platform**: Navegadores modernos desktop e mobile responsivo (Web Bluetooth operacional em Chrome/Edge desktop e Android sobre HTTPS/localhost; degradação graciosa nos demais navegadores)

**Project Type**: Aplicação web SPA (`flexi-train-reports/`) dentro do repositório FitTracker

**Performance Goals**: Atualização fluida de cronômetro e descanso sem causar re-renders na área de digitação do Parser integrado; quantificação síncrona instantânea (< 50 ms); degradação informativa de Bluetooth em < 1 s

**Constraints**: Zero regressão nas abas/rotas existentes (`/`, `/students`, `/parser`, `/workouts`, `/reports`, `/settings`); paridade matemática de 100% com `workoutParserModel.ts`; zero `any` casts; preservação dos dados digitados em falha de rede/offline; interface em Português (pt-BR)

**Scale/Scope**: 1 nova rota (`/session`), correção de `Sidebar.tsx` + cabeçalho mobile em `App.tsx`, 2 módulos puros + 2 hooks + 4 componentes de sessão + 2 arquivos de testes unitários

## Constitution Check

*GATE: Evaluated before Phase 0 research and re-checked after Phase 1 design.*

| Princípio Constitucional | Status Pré-Pesquisa | Status Pós-Design | Evidência de Conformidade |
|--------------------------|---------------------|-------------------|---------------------------|
| **I. Integridade do Domínio de Treinos e Dados** | PASS | PASS | Quantificação de volume na aba Sessão de Treino reutiliza diretamente `parseWorkoutTextModel` e `getExerciseTotalReps` de `src/lib/workoutParserModel.ts` (fonte única de verdade); `sessionTimers.ts` e `heartRateBluetooth.ts` são funções puras em `src/lib/`; nenhuma métrica simulada adicionada. |
| **II. Segurança, Autenticação e Zero Segredos** | PASS | PASS | Rota `/session` protegida pelo gatekeeper Supabase Auth existente em `App.tsx`; zero credenciais hardcoded; Web Bluetooth só solicita dispositivo mediante ação explícita do usuário em contexto seguro. |
| **III. Arquitetura em Camadas e Tipagem Estrita Progressiva** | PASS | PASS | Separação limpa entre lógica pura (`src/lib/`), hooks (`src/hooks/`), UI modular (`src/components/session/`) e serviços (`apiAlunos.ts`, `apiWorkouts.ts`); uso de TanStack Query com `invalidateQueries(['workouts'])`; tipagem Web Bluetooth local sem `any`; zero `setState` durante render. |
| **IV. Confiabilidade, Modo Offline e Resiliência** | PASS | PASS | Monitor cardíaco Bluetooth é 100% opcional com degradação graciosa em navegadores sem suporte e tratamento seguro de desconexões; falhas ao salvar preservam os dados digitados da sessão; WhatsApp e demais integrações não são impactados. |
| **V. Qualidade Verificável e Testes Automatizados** | PASS | PASS | Novos testes Vitest para `sessionTimers.ts` e `heartRateBluetooth.ts` executados junto aos 16 testes existentes, mais `npm run lint` e `npm run build`. |
| **VI. Foco no Escopo, UX e Simplicidade** | PASS (com nota) | PASS (com nota) | Corrige UX crítica da Sidebar (desktop/mobile) sem dependências externas extras. Monitor cardíaco Bluetooth mantido estritamente como painel auxiliar ao vivo durante sessões de força (sem módulos de cardio ou fisiologia avançada), registrado em Complexity Tracking abaixo. |

**Gate Decision**: **APPROVED** — nenhuma violação não justificada antes ou depois da Fase 1.

## Project Structure

### Documentation (this feature)

```text
specs/002-sidebar-fix-workout-session/
├── plan.md                                     # Este arquivo (/speckit-plan)
├── research.md                                 # Decisões técnicas da Fase 0
├── data-model.md                               # Entidades, validações e transições
├── quickstart.md                               # Guia de validação ponta a ponta
├── contracts/
│   └── sidebar-and-session-contracts.md        # Contratos de módulos, hooks e UI
├── checklists/
│   └── requirements.md                         # Checklist de qualidade da especificação
└── tasks.md                                    # Gerado na Fase 2 pelo comando /speckit-tasks
```

### Source Code (repository root)

```text
flexi-train-reports/src/
├── App.tsx                                     # Cabeçalho mobile com SidebarTrigger + rota /session
├── lib/
│   ├── workoutParserModel.ts                   # Reutilizado como fonte única de verdade (sem duplicação)
│   ├── sessionTimers.ts                        # [NEW] Formatação HH:MM:SS / MM:SS, parse de descanso e notas da sessão
│   ├── heartRateBluetooth.ts                   # [NEW] Parser binário GATT 0x2A37, agregador BPM e suporte Web Bluetooth
│   └── __tests__/
│       ├── sessionTimers.test.ts               # [NEW] Testes unitários de cronômetro, descanso editável e notas
│       └── heartRateBluetooth.test.ts          # [NEW] Testes unitários do parser GATT 8/16-bit e agregador BPM
├── hooks/
│   ├── useSessionTimers.ts                     # [NEW] Hook de cronômetro monotônico + descanso editável com alerta Web Audio
│   └── useBluetoothHeartRate.ts                # [NEW] Hook de conexão BLE 0x180D/0x2A37 com degradação graciosa
└── components/
    ├── Sidebar.tsx                             # Corrigir altura, modo recolhido com tooltips, fechamento mobile e aba /session
    ├── WorkoutSession.tsx                      # [NEW] Orquestrador da aba Sessão de Treino (/session)
    └── session/
        ├── SessionTimerCard.tsx                # [NEW] Cronômetro da sessão + temporizador de descanso editável (isolado)
        ├── HeartRateBluetoothCard.tsx          # [NEW] Painel Bluetooth BPM ao vivo + média/máxima + degradação graciosa
        └── SessionParserSection.tsx            # [NEW] Seleção de aluno, Parser integrado, quantificação de volume e salvar
```

**Structure Decision**: Manter a estrutura modular já consolidada na feature 001 dentro de `flexi-train-reports/src/`: lógica pura e testável em `src/lib/` (com testes em `src/lib/__tests__/`), hooks de controle ao vivo em `src/hooks/` e subcomponentes da nova aba agrupados em `src/components/session/`, garantindo isolamento de re-renders entre relógios/Bluetooth e o editor de texto do Parser.

## Complexity Tracking

| Consideration | Why Needed | Simpler Alternative Rejected Because |
|---------------|------------|-------------------------------------|
| Monitor cardíaco Bluetooth auxiliar em app focado em musculação (Princípio VI) | Solicitado explicitamente pelo usuário na especificação da aba "Sessão de Treino" para acompanhamento ao vivo durante a aula. | Omitir o recurso violaria o requisito central do usuário; limitá-lo a um painel leve ao vivo (sem módulos de cardio/fisiologia, sem novas tabelas e sem pacotes externos) preserva a simplicidade e o foco do sistema. |
