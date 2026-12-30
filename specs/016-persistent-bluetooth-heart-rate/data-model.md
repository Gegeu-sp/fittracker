# Data Model: Monitor Cardíaco Bluetooth Persistente

**Feature**: `016-persistent-bluetooth-heart-rate`

> **Zero alterações no banco de dados** — todo o estado é client-side em memória + referência temporária de `device.id` em `sessionStorage`.

## 1. Estados de Conexão (`BluetoothConnectionStatus`)
`"unsupported" | "disconnected" | "connecting" | "reconnecting" | "connected"`

## 2. Política de Reconexão Automática (`heartRateBluetooth.ts`)
- `HR_RECONNECT_DELAYS_MS = [1000, 2000, 4000, 8000, 12000] as const`
- `MAX_HR_RECONNECT_ATTEMPTS = 5`
- `LAST_BLE_DEVICE_STORAGE_KEY = "fittracker_last_ble_hr_device_id"`

## 3. Contrato do Contexto (`BluetoothHeartRateContextValue`)
- `status`: `BluetoothConnectionStatus`
- `deviceName`: `string | null`
- `canReconnect`: `boolean`
- `reconnectAttempt`: `number` (`0` quando não está reconectando)
- `summary`: `HeartRateSessionSummary`
- `errorMessage`: `string | null`
- `connect()`: abre seletor Web Bluetooth
- `reconnect()`: tenta reconectar ao dispositivo atual (ou `getDevices()`), com fallback para `connect()`
- `disconnect()`: desconexão manual explícita (cancela backoff e limpa `lastDeviceId`)
- `resetSummary()`: zera estatísticas de BPM sem derrubar a conexão
- `hydrateSummaryIfEmpty(draftSummary)`: restaura resumo do rascunho somente se não houver leituras vivas em memória
