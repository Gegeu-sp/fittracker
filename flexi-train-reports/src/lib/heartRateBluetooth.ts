export const HEART_RATE_SERVICE_UUID = 0x180d;
export const HEART_RATE_MEASUREMENT_CHAR_UUID = 0x2a37;

export const MIN_VALID_BPM = 20;
export const MAX_VALID_BPM = 250;
export const MAX_RECENT_HR_SAMPLES = 60;
export const HR_RECONNECT_DELAYS_MS = [1000, 2000, 4000, 8000, 12000] as const;
export const MAX_HR_RECONNECT_ATTEMPTS = HR_RECONNECT_DELAYS_MS.length;
export const LAST_BLE_DEVICE_STORAGE_KEY = "fittracker_last_ble_hr_device_id";

export interface HeartRateSessionSummary {
  currentBpm: number | null;
  avgBpm: number | null;
  maxBpm: number | null;
  minBpm: number | null;
  sampleCount: number;
  sumBpm: number;
  recentSamples?: number[];
}

export const INITIAL_HR_SUMMARY: HeartRateSessionSummary = {
  currentBpm: null,
  avgBpm: null,
  maxBpm: null,
  minBpm: null,
  sampleCount: 0,
  sumBpm: 0,
  recentSamples: [],
};

export interface WebBluetoothRemoteGATTCharacteristic {
  value?: DataView | null;
  startNotifications: () => Promise<WebBluetoothRemoteGATTCharacteristic>;
  stopNotifications?: () => Promise<WebBluetoothRemoteGATTCharacteristic>;
  addEventListener: (type: "characteristicvaluechanged", listener: (event: Event) => void) => void;
  removeEventListener: (
    type: "characteristicvaluechanged",
    listener: (event: Event) => void
  ) => void;
}

export interface WebBluetoothRemoteGATTService {
  getCharacteristic: (uuid: number | string) => Promise<WebBluetoothRemoteGATTCharacteristic>;
}

export interface WebBluetoothRemoteGATTServer {
  connected: boolean;
  connect: () => Promise<WebBluetoothRemoteGATTServer>;
  disconnect: () => void;
  getPrimaryService: (uuid: number | string) => Promise<WebBluetoothRemoteGATTService>;
}

export interface WebBluetoothDevice {
  id: string;
  name?: string;
  gatt?: WebBluetoothRemoteGATTServer;
  addEventListener: (type: "gattserverdisconnected", listener: () => void) => void;
  removeEventListener: (type: "gattserverdisconnected", listener: () => void) => void;
}

export interface WebBluetoothAPI {
  requestDevice: (options: {
    filters?: Array<{ services?: Array<number | string> }>;
    optionalServices?: Array<number | string>;
  }) => Promise<WebBluetoothDevice>;
  getDevices?: () => Promise<WebBluetoothDevice[]>;
}

export function isWebBluetoothSupported(
  nav?: { bluetooth?: { requestDevice?: unknown } } | null
): boolean {
  const target =
    nav !== undefined ? nav : typeof navigator !== "undefined" ? (navigator as unknown as { bluetooth?: { requestDevice?: unknown } }) : null;
  return Boolean(target?.bluetooth && typeof target.bluetooth.requestDevice === "function");
}

export function getBrowserBluetooth(): WebBluetoothAPI | null {
  if (typeof navigator === "undefined") return null;
  const nav = navigator as Navigator & { bluetooth?: WebBluetoothAPI };
  return nav.bluetooth && typeof nav.bluetooth.requestDevice === "function"
    ? nav.bluetooth
    : null;
}

/**
 * Decodifica a característica Bluetooth GATT Heart Rate Measurement (0x2A37).
 * Bit 0 de flags: 0 = uint8 no byte 1; 1 = uint16 little-endian nos bytes 1..2.
 */
export function parseHeartRateMeasurement(data: DataView): number | null {
  if (!data || data.byteLength < 2) return null;

  const flags = data.getUint8(0);
  const is16Bit = (flags & 0x01) !== 0;

  let bpm: number;
  if (is16Bit) {
    if (data.byteLength < 3) return null;
    bpm = data.getUint16(1, true);
  } else {
    bpm = data.getUint8(1);
  }

  if (!Number.isFinite(bpm) || bpm < MIN_VALID_BPM || bpm > MAX_VALID_BPM) {
    return null;
  }

  return bpm;
}

export function recordHeartRateSample(
  summary: HeartRateSessionSummary,
  bpm: number
): HeartRateSessionSummary {
  if (!Number.isFinite(bpm) || bpm < MIN_VALID_BPM || bpm > MAX_VALID_BPM) {
    return summary;
  }

  const normalizedBpm = Math.round(bpm);
  const sampleCount = summary.sampleCount + 1;
  const sumBpm = summary.sumBpm + normalizedBpm;
  const previousSamples = Array.isArray(summary.recentSamples) ? summary.recentSamples : [];
  const recentSamples = [...previousSamples, normalizedBpm].slice(-MAX_RECENT_HR_SAMPLES);

  return {
    currentBpm: normalizedBpm,
    avgBpm: Math.round(sumBpm / sampleCount),
    maxBpm: summary.maxBpm === null ? normalizedBpm : Math.max(summary.maxBpm, normalizedBpm),
    minBpm: summary.minBpm === null ? normalizedBpm : Math.min(summary.minBpm, normalizedBpm),
    sampleCount,
    sumBpm,
    recentSamples,
  };
}

export function getReconnectDelayMs(attemptIndex: number): number {
  const safeIndex = Math.max(0, Math.min(HR_RECONNECT_DELAYS_MS.length - 1, Math.floor(attemptIndex)));
  return HR_RECONNECT_DELAYS_MS[safeIndex];
}

export function shouldAttemptAutoReconnect(params: {
  manualDisconnect: boolean;
  isConnected: boolean;
  isConnecting: boolean;
  hasDevice: boolean;
  hasStoredDeviceId: boolean;
  attemptCount: number;
  maxAttempts?: number;
}): boolean {
  if (params.manualDisconnect || params.isConnected || params.isConnecting) {
    return false;
  }
  const limit = params.maxAttempts ?? MAX_HR_RECONNECT_ATTEMPTS;
  if (params.attemptCount >= limit) {
    return false;
  }
  return params.hasDevice || params.hasStoredDeviceId;
}

export function mergeRestoredHeartRateSummary(
  live: HeartRateSessionSummary,
  draft?: HeartRateSessionSummary | null,
): HeartRateSessionSummary {
  if (live.sampleCount > 0) {
    return live;
  }
  if (draft && draft.sampleCount > 0) {
    return {
      ...draft,
      recentSamples: Array.isArray(draft.recentSamples)
        ? draft.recentSamples.slice(-MAX_RECENT_HR_SAMPLES)
        : [],
    };
  }
  return live;
}

export function saveLastBleDeviceId(deviceId: string | null | undefined): void {
  if (!deviceId) return;
  try {
    sessionStorage.setItem(LAST_BLE_DEVICE_STORAGE_KEY, deviceId);
  } catch {
    // sessionStorage indisponível
  }
}

export function loadLastBleDeviceId(): string | null {
  try {
    const val = sessionStorage.getItem(LAST_BLE_DEVICE_STORAGE_KEY);
    return val && val.trim().length > 0 ? val : null;
  } catch {
    return null;
  }
}

export function clearLastBleDeviceId(): void {
  try {
    sessionStorage.removeItem(LAST_BLE_DEVICE_STORAGE_KEY);
  } catch {
    // noop
  }
}
