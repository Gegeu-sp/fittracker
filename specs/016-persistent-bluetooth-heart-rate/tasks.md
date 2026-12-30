---

description: "Lista de tarefas ordenada e acionável para a feature 016-persistent-bluetooth-heart-rate"
---

# Tasks: Monitor Cardíaco Bluetooth Persistente e Reconexão Automática

**Input**: Documentos de design em `/specs/016-persistent-bluetooth-heart-rate/`

## Phase 1: Pure Domain & Tests

- [X] T001 [US2] Atualizar `flexi-train-reports/src/lib/heartRateBluetooth.ts` adicionando `getDevices` opcional, `HR_RECONNECT_DELAYS_MS`, `MAX_HR_RECONNECT_ATTEMPTS`, `getReconnectDelayMs`, `shouldAttemptAutoReconnect`, `mergeRestoredHeartRateSummary` e helpers `sessionStorage` para `device.id`
- [X] T002 [US2] Expandir testes Vitest em `flexi-train-reports/src/lib/__tests__/heartRateBluetooth.test.ts` cobrindo backoff, regras de reconexão automática, precedência de amostras vivas vs rascunho e storage seguro

## Phase 2: Global Persistent Provider

- [X] T003 [US1] Refatorar `flexi-train-reports/src/hooks/useBluetoothHeartRate.ts` para exportar `BluetoothConnectionStatus` (incluindo `"reconnecting"`), `BluetoothHeartRateContextValue`, `BluetoothHeartRateContext` e `useBluetoothHeartRate()`
- [X] T004 [US1] Criar `flexi-train-reports/src/components/session/BluetoothHeartRateProvider.tsx` mantendo conexão persistente entre rotas, desconexão apenas explícita/logout, backoff exponencial em queda involuntária, reconexão imediata em `visibilitychange`/`focus` e tentativa via `bluetooth.getDevices()`

## Phase 3: Integration & UX

- [X] T005 [US1] Envolver o shell autenticado do personal em `flexi-train-reports/src/App.tsx` com `BluetoothHeartRateProvider`
- [X] T006 [P] [US3] Exibir indicador vivo clicável (`♥ BPM` / `Reconectando...`) em `flexi-train-reports/src/components/AppHeader.tsx` quando fora de `/session`
- [X] T007 [US1] Atualizar `flexi-train-reports/src/components/session/HeartRateBluetoothCard.tsx` para consumir `useBluetoothHeartRate()`, hidratar rascunho somente se vazio e exibir estado `"reconnecting"` (mantendo expandido no mobile)
- [X] T008 [US1] Remover `key={\`hr-\${sessionMountKey}\`}` de `HeartRateBluetoothCard` em `flexi-train-reports/src/components/WorkoutSession.tsx`

## Phase 4: Verification & Deploy

- [X] T009 Executar `test`, `lint`, `tsc --noEmit` e `build` em `flexi-train-reports/` garantindo 0 erros e 0 avisos novos
- [X] T010 Marcar todas as tarefas `[X]`, fazer commit/push para `origin/main` e confirmar deploy `READY` na Vercel
