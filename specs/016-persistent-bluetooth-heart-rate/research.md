# Research & Architectural Decisions: Monitor Cardíaco Bluetooth Persistente

**Feature**: `016-persistent-bluetooth-heart-rate`  
**Date**: 2026-12-30

## D1 — Provedor Bluetooth Global acima das Rotas (`BluetoothHeartRateProvider`)
- **Decision**: Elevar o gerenciamento da conexão BLE GATT para `BluetoothHeartRateProvider` montado no shell autenticado do personal em `App.tsx` (acima de `<BrowserRouter>`/`<Routes>`), mantendo o hook `useBluetoothHeartRate()` em `src/hooks/useBluetoothHeartRate.ts` (sem exportar componentes no arquivo `.ts` para preservar 0 avisos `react-refresh/only-export-components`). Remover `key={\`hr-\${sessionMountKey}\`}` em `WorkoutSession.tsx`.
- **Rationale**: Elimina completamente os `disconnect()` causados por navegação entre abas internas e recriação de rascunho/modelo. A desconexão só ocorre via ação explícita (`disconnect()`) ou ao desmontar o shell autenticado (logout).
- **Alternatives considered**: *Manter hook em `WorkoutSession.tsx`*: ainda desconectaria ao navegar para `/students`, `/schedule`, etc.

## D2 — Reconexão Automática com Backoff Exponencial + `visibilitychange` / `focus`
- **Decision**: Ao disparar `gattserverdisconnected` de forma involuntária (`!manualDisconnectRef.current`), manter o `summary` intacto, mudar `status` para `"reconnecting"` e agendar até 5 tentativas com backoff (`[1000, 2000, 4000, 8000, 12000]` ms) usando `device.gatt.connect()` (sem reabrir o seletor de dispositivos). Escutar `document.visibilitychange` (`visible`) e `window.focus` para tentar reconectar imediatamente quando o usuário volta de outro app/aba no celular.
- **Rationale**: Cobre o cenário real de alternância para WhatsApp ou bloqueio breve da tela no Android.

## D3 — Recuperação Opcional via `navigator.bluetooth.getDevices()` + `sessionStorage`
- **Decision**: Salvar apenas o `device.id` em `sessionStorage` (`fittracker_last_ble_hr_device_id`) ao conectar com sucesso e limpar em `disconnect()`/logout. Se o navegador suportar `bluetooth.getDevices()` e o `deviceRef.current` estiver vazio após recarga completa da aba, procurar o dispositivo autorizado correspondente e tentar reconectar silenciosamente.
- **Rationale**: Não salva nenhum dado sensível e melhora a recuperação caso o celular recarregue a página em segundo plano.

## D4 — Indicador Compacto no `AppHeader` e Proteção contra Sobrescrita de Rascunho
- **Decision**: Exibir pílula clicável no `AppHeader` fora de `/session` sempre que `status === "connected"` (`♥ 134 BPM`) ou `"reconnecting"` (`Reconectando...`), levando direto para `/session`. Usar helper puro `mergeRestoredHeartRateSummary(live, draft)` para nunca sobrescrever amostras vivas em memória com um rascunho antigo.
- **Rationale**: Feedback imediato ao consultar outras abas e integridade garantida dos dados de BPM coletados.
