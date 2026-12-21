import { describe, expect, it } from "vitest";
import {
  formatCompactThousandsPtBr,
  formatDecimalPtBr,
  formatIntegerPtBr,
  formatKg,
  formatNumberPtBr,
  formatPercentPtBr,
} from "@/lib/numberFormat";

describe("numberFormat (pt-BR)", () => {
  it("formats volumes and loads with dot thousands and optional comma decimals", () => {
    expect(formatKg(8712)).toBe("8.712 kg");
    expect(formatKg(87120)).toBe("87.120 kg");
    expect(formatKg(8712.5)).toBe("8.712,5 kg");
    expect(formatKg(12.5)).toBe("12,5 kg");
    expect(formatKg(8712.0, { suffix: false })).toBe("8.712");
    expect(formatKg(0)).toBe("0 kg");
    expect(formatKg(-0)).toBe("0 kg");
  });

  it("formats integers and large numbers with dot thousands", () => {
    expect(formatIntegerPtBr(1250)).toBe("1.250");
    expect(formatIntegerPtBr(1250.6)).toBe("1.251");
    expect(formatNumberPtBr(1250000)).toBe("1.250.000");
    expect(formatNumberPtBr(0)).toBe("0");
  });

  it("formats fixed decimals and signed percentages in pt-BR", () => {
    expect(formatDecimalPtBr(1.15, 2)).toBe("1,15");
    expect(formatDecimalPtBr(1, 2)).toBe("1,00");
    expect(formatDecimalPtBr(3.5, 1)).toBe("3,5");
    expect(formatPercentPtBr(12.4, { signed: true })).toBe("+12,4%");
    expect(formatPercentPtBr(-5.2, { signed: true })).toBe("-5,2%");
    expect(formatPercentPtBr(0, { signed: true })).toBe("+0,0%");
    expect(formatPercentPtBr(12.4)).toBe("12,4%");
  });

  it("formats compact thousands chart axis labels with comma decimals", () => {
    expect(formatCompactThousandsPtBr(8700)).toBe("8,7k");
    expect(formatCompactThousandsPtBr(10000)).toBe("10k");
    expect(formatCompactThousandsPtBr(850)).toBe("850");
    expect(formatCompactThousandsPtBr(-2500)).toBe("-2,5k");
    expect(formatCompactThousandsPtBr(0)).toBe("0");
  });

  it("handles null, undefined, NaN, and Infinity safely", () => {
    expect(formatNumberPtBr(null)).toBe("0");
    expect(formatNumberPtBr(undefined)).toBe("0");
    expect(formatNumberPtBr(Number.NaN)).toBe("0");
    expect(formatNumberPtBr(Number.POSITIVE_INFINITY)).toBe("0");
    expect(formatKg(null)).toBe("0 kg");
    expect(formatDecimalPtBr(undefined, 2)).toBe("0,00");
    expect(formatPercentPtBr(Number.NaN)).toBe("0,0%");
    expect(formatCompactThousandsPtBr(undefined)).toBe("0");
  });
});
