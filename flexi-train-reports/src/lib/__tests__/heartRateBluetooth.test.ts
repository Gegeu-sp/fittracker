import { describe, expect, it } from "vitest";
import {
  INITIAL_HR_SUMMARY,
  MAX_RECENT_HR_SAMPLES,
  isWebBluetoothSupported,
  parseHeartRateMeasurement,
  recordHeartRateSample,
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
