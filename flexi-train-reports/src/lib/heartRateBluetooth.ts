export const HEART_RATE_SERVICE_UUID = 0x180d;
export const HEART_RATE_MEASUREMENT_CHAR_UUID = 0x2a37;

export const MIN_VALID_BPM = 20;
export const MAX_VALID_BPM = 250;
export const MAX_RECENT_HR_SAMPLES = 60;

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
