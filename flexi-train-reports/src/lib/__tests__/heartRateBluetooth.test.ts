import { describe, expect, it } from "vitest";
import {
  HR_RECONNECT_DELAYS_MS,
  INITIAL_HR_SUMMARY,
  MAX_HR_RECONNECT_ATTEMPTS,
  MAX_RECENT_HR_SAMPLES,
  clearLastBleDeviceId,
  getReconnectDelayMs,
  isWebBluetoothSupported,
  loadLastBleDeviceId,
  mergeRestoredHeartRateSummary,
  parseHeartRateMeasurement,
  recordHeartRateSample,
  saveLastBleDeviceId,
  shouldAttemptAutoReconnect,
} from "@/lib/heartRateBluetooth";

describe("parseHeartRateMeasurement", () => {
  it("decodes 8-bit heart rate format when bit 0 of flags is 0", () => {
    const buffer = new Uint8Array([0x00, 145]).buffer;
    expect(parseHeartRateMeasurement(new DataView(buffer))).toBe(145);
  });

  it("decodes 16-bit little-endian heart rate format when bit 0 of flags is 1", () => {
    const buffer = new Uint8Array([0x01, 210, 0x00]).buffer;
    expect(parseHeartRateMeasurement(new DataView(buffer))).toBe(210);

    const outOfRange = new Uint8Array([0x01, 0x00, 0x01]).buffer; // 256 bpm > 250
    expect(parseHeartRateMeasurement(new DataView(outOfRange))).toBeNull();
  });

  it("returns null for short buffers or out-of-range values", () => {
    expect(parseHeartRateMeasurement(new DataView(new Uint8Array([0x00]).buffer))).toBeNull();
    expect(parseHeartRateMeasurement(new DataView(new Uint8Array([0x01, 80]).buffer))).toBeNull();
    expect(parseHeartRateMeasurement(new DataView(new Uint8Array([0x00, 15]).buffer))).toBeNull();
    expect(parseHeartRateMeasurement(new DataView(new Uint8Array([0x00, 255]).buffer))).toBeNull();
  });
});

describe("recordHeartRateSample", () => {
  it("updates current, avg, max, min, and sampleCount immutably", () => {
    let summary = INITIAL_HR_SUMMARY;
    summary = recordHeartRateSample(summary, 120);
    summary = recordHeartRateSample(summary, 150);
    summary = recordHeartRateSample(summary, 138);

    expect(summary).toEqual({
      currentBpm: 138,
      avgBpm: 136,
      maxBpm: 150,
      minBpm: 120,
      sampleCount: 3,
      sumBpm: 408,
      recentSamples: [120, 150, 138],
    });
  });

  it("caps recentSamples at MAX_RECENT_HR_SAMPLES", () => {
    let summary = INITIAL_HR_SUMMARY;
    for (let i = 0; i < MAX_RECENT_HR_SAMPLES + 15; i++) {
      summary = recordHeartRateSample(summary, 100 + (i % 60));
    }
    expect(summary.recentSamples).toHaveLength(MAX_RECENT_HR_SAMPLES);
    expect(summary.sampleCount).toBe(MAX_RECENT_HR_SAMPLES + 15);
  });

  it("ignores invalid or out-of-range BPM samples", () => {
    const base = recordHeartRateSample(INITIAL_HR_SUMMARY, 130);
    expect(recordHeartRateSample(base, 10)).toBe(base);
    expect(recordHeartRateSample(base, 300)).toBe(base);
    expect(recordHeartRateSample(base, Number.NaN)).toBe(base);
  });
});

describe("isWebBluetoothSupported", () => {
  it("detects availability accurately", () => {
    expect(isWebBluetoothSupported(null)).toBe(false);
    expect(isWebBluetoothSupported({})).toBe(false);
    expect(isWebBluetoothSupported({ bluetooth: {} })).toBe(false);
    expect(isWebBluetoothSupported({ bluetooth: { requestDevice: () => Promise.resolve() } })).toBe(
      true
    );
  });
});

describe("auto-reconnect helpers", () => {
  it("returns bounded exponential backoff delays", () => {
    expect(getReconnectDelayMs(-1)).toBe(HR_RECONNECT_DELAYS_MS[0]);
    expect(getReconnectDelayMs(0)).toBe(1000);
    expect(getReconnectDelayMs(2)).toBe(4000);
    expect(getReconnectDelayMs(99)).toBe(HR_RECONNECT_DELAYS_MS[MAX_HR_RECONNECT_ATTEMPTS - 1]);
  });

  it("guards auto-reconnect properly against manual disconnect and limits", () => {
    const base = {
      manualDisconnect: false,
      isConnected: false,
      isConnecting: false,
      hasDevice: true,
      hasStoredDeviceId: false,
      attemptCount: 0,
    };

    expect(shouldAttemptAutoReconnect(base)).toBe(true);
    expect(shouldAttemptAutoReconnect({ ...base, manualDisconnect: true })).toBe(false);
    expect(shouldAttemptAutoReconnect({ ...base, isConnected: true })).toBe(false);
    expect(shouldAttemptAutoReconnect({ ...base, isConnecting: true })).toBe(false);
    expect(shouldAttemptAutoReconnect({ ...base, hasDevice: false, hasStoredDeviceId: true })).toBe(true);
    expect(shouldAttemptAutoReconnect({ ...base, hasDevice: false, hasStoredDeviceId: false })).toBe(false);
    expect(
      shouldAttemptAutoReconnect({ ...base, attemptCount: MAX_HR_RECONNECT_ATTEMPTS }),
    ).toBe(false);
  });

  it("preserves live summary over older draft summary", () => {
    const live = recordHeartRateSample(INITIAL_HR_SUMMARY, 142);
    const draft = recordHeartRateSample(recordHeartRateSample(INITIAL_HR_SUMMARY, 110), 115);

    expect(mergeRestoredHeartRateSummary(live, draft)).toBe(live);
    expect(mergeRestoredHeartRateSummary(INITIAL_HR_SUMMARY, draft).sampleCount).toBe(2);
    expect(mergeRestoredHeartRateSummary(INITIAL_HR_SUMMARY, null)).toBe(INITIAL_HR_SUMMARY);
  });

  it("handles missing sessionStorage gracefully in non-browser environments", () => {
    expect(() => saveLastBleDeviceId("dev-123")).not.toThrow();
    expect(loadLastBleDeviceId()).toBeNull();
    expect(() => clearLastBleDeviceId()).not.toThrow();
  });
});
