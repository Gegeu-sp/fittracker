import { describe, expect, it } from "vitest";
import {
  buildPortalShareUrl,
  formatPortalShareText,
  generatePortalToken,
} from "@/lib/studentPortal";

describe("studentPortal", () => {
  it("generates cryptographically random tokens >= 32 hex chars", () => {
    const t1 = generatePortalToken();
    const t2 = generatePortalToken();
    expect(t1.length).toBeGreaterThanOrEqual(32);
    expect(t1).not.toBe(t2);
  });

  it("builds portal share URL and formatted WhatsApp message", () => {
    const url = buildPortalShareUrl("abc123token456789", "https://fittracker-eta.vercel.app/");
    expect(url).toBe("https://fittracker-eta.vercel.app/portal/abc123token456789");

    const text = formatPortalShareText("João Pedro", url, "Prof. Rafael • CREF 123");
    expect(text).toContain("João");
    expect(text).toContain(url);
    expect(text).toContain("Prof. Rafael");
  });
});
