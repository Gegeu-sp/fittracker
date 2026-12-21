# Implementation Plan: Resiliência da Sessão ao Vivo e Experiência de Atendimento

**Branch**: `008-session-resilience-and-live-ux` | **Date**: 2026-12-21 | **Spec**: [spec.md](file:///c:/Users/MUSCULA%C3%87%C3%83O/Documents/Artigos/fittracker/specs/008-session-resilience-and-live-ux/spec.md)

**Input**: Feature specification from `specs/008-session-resilience-and-live-ux/spec.md`

## Summary

Robustecer a tela `/session` (`WorkoutSession`) resolvendo todos os 9 achados (`S1`–`S9`) sem migrações de banco e sem quebrar o isolamento de contas: rascunho persistido por usuário no `localStorage` com `beforeunload`, limpeza segura do aluno após salvar, aviso de linhas não reconhecidas no Parser, cópia do último treino do aluno em 1 clique, checklist de séries integrado ao descanso automático, atalhos `-15s`/`+15s`, Wake Lock, vibração, telemetria cardíaca completa (`minBpm` + sparkline SVG + reconexão rápida BLE), priorização de alunos ativos e acessibilidade.

## Technical Context

- **Language/Version**: TypeScript 5.8, React 18, Vite 5
- **Primary Dependencies**: TanStack Query 5, shadcn/ui, Radix UI, Lucide React, Tailwind CSS 3.4, Vitest 2.1.9 (zero novas dependências npm)
- **Storage**: Supabase PostgreSQL existente (`alunos`, `workouts`, `exercises`, `exercise_sets` — zero migrações SQL) + `localStorage` isolado por `userId` (`getScopedStorageKey`)
- **Testing**: Vitest (`npm --prefix flexi-train-reports test`)
- **Constraints**: Idioma `pt-BR`, datas locais ISO (`YYYY-MM-DD`), compatibilidade retrô com observações já salvas, degradação graciosa para Wake Lock / Vibration / Web Bluetooth.

## Constitution Check

| Princípio | Status | Verificação |
|---|---|---|
| I. Integridade do Domínio | PASS | Toda lógica nova pura (`sessionDraft`, `findUnrecognizedWorkoutLines`, `adjustRestDuration`, `recentSamples`) em `src/lib/`. |
| II. Segurança e Zero Segredos | PASS | Rascunho isolado por `getScopedStorageKey(userId, ...)`, zero segredos no código. |
| III. Arquitetura em Camadas | PASS | Acesso ao `localStorage` e APIs do navegador encapsulados em `src/lib/` e `src/hooks/`; componentes focados em UI. |
| IV. Confiabilidade / Offline Gracioso | PASS | Rascunhos corrompidos tratados sem travar; Wake Lock/Vibration/BLE degradam graciosamente. |
| V. Qualidade Verificável | PASS | Testes Vitest para toda lógica pura + lint, tsc e build. |
| VI. Foco no Escopo e Simplicidade | PASS | Zero novas dependências npm; reaproveita `serializeWorkoutToText`, `getWorkoutsByAluno`, `parseStudentObjectives` e `ConfirmDialog`. |

## Project Structure (Arquivos Afetados)

### Novos Arquivos
- `flexi-train-reports/src/lib/sessionDraft.ts`
- `flexi-train-reports/src/lib/__tests__/sessionDraft.test.ts`
- `flexi-train-reports/src/hooks/useScreenWakeLock.ts`

### Arquivos Modificados
- `flexi-train-reports/src/lib/workoutParserModel.ts` (`findUnrecognizedWorkoutLines`)
- `flexi-train-reports/src/lib/sessionTimers.ts` (`adjustRestDuration`, `minBpm` em `buildSessionNotes`)
- `flexi-train-reports/src/lib/heartRateBluetooth.ts` (`recentSamples` + `MAX_RECENT_HR_SAMPLES`)
- `flexi-train-reports/src/lib/__tests__/workoutParserModel.test.ts`
- `flexi-train-reports/src/lib/__tests__/sessionTimers.test.ts`
- `flexi-train-reports/src/lib/__tests__/heartRateBluetooth.test.ts`
- `flexi-train-reports/src/hooks/useSessionTimers.ts` (restauração, `adjustRest`, vibração)
- `flexi-train-reports/src/hooks/useBluetoothHeartRate.ts` (restauração de resumo, `canReconnect`, `reconnect`)
- `flexi-train-reports/src/components/session/SessionTimerCard.tsx` (`-15s`/`+15s`, Wake Lock, `onBlur`)
- `flexi-train-reports/src/components/session/HeartRateBluetoothCard.tsx` (`minBpm`, sparkline SVG, botão Reconectar)
- `flexi-train-reports/src/components/session/SessionParserSection.tsx` (rascunho, limpeza de aluno, linhas não reconhecidas, copiar último treino, checklist integrado, ordenação/resumo de alunos, `htmlFor`)
- `flexi-train-reports/src/components/WorkoutSession.tsx` (orquestração de rascunho por `userId`, `beforeunload`, trigger de descanso automático, descarte de rascunho)

## Design Artifacts

- [research.md](file:///c:/Users/MUSCULA%C3%87%C3%83O/Documents/Artigos/fittracker/specs/008-session-resilience-and-live-ux/research.md)
- [data-model.md](file:///c:/Users/MUSCULA%C3%87%C3%83O/Documents/Artigos/fittracker/specs/008-session-resilience-and-live-ux/data-model.md)
- [session-contracts.md](file:///c:/Users/MUSCULA%C3%87%C3%83O/Documents/Artigos/fittracker/specs/008-session-resilience-and-live-ux/contracts/session-contracts.md)
- [quickstart.md](file:///c:/Users/MUSCULA%C3%87%C3%83O/Documents/Artigos/fittracker/specs/008-session-resilience-and-live-ux/quickstart.md)

## Post-Design Constitution Check

Todas as decisões de design respeitam integralmente os Princípios I–VI sem violações nem migrações SQL destrutivas. Pronto para `/speckit-tasks`.
