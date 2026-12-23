import { describe, expect, it } from "vitest";
import {
  DEFAULT_TRAINER_PROFILE,
  formatTrainerSignatureLine,
  parseTrainerProfile,
  trainerProfileSchema,
} from "@/lib/trainerProfile";

describe("trainerProfile", () => {
  it("parses valid JSON safely and falls back to defaults for invalid inputs", () => {
    expect(parseTrainerProfile(null)).toEqual(DEFAULT_TRAINER_PROFILE);
    expect(parseTrainerProfile("{invalid")).toEqual(DEFAULT_TRAINER_PROFILE);

    const parsed = parseTrainerProfile(
      JSON.stringify({
        displayName: "Prof. Rafael Souza",
        cref: "CREF 123456-G/SP",
        instagram: "@rafael.personal",
        signatureQuote: "Consistência gera resultado.",
        defaultRestSeconds: 90,
      }),
    );
    expect(parsed.displayName).toBe("Prof. Rafael Souza");
    expect(parsed.defaultRestSeconds).toBe(90);

    const outOfBounds = parseTrainerProfile(
      JSON.stringify({ defaultRestSeconds: 9999 }),
    );
    expect(outOfBounds.defaultRestSeconds).toBe(60);
  });

  it("validates form values via Zod schema", () => {
    expect(
      trainerProfileSchema.safeParse({
        displayName: "Ana Personal",
        cref: "CREF 0001-G/RJ",
        instagram: "@ana",
        signatureQuote: "Bora treinar!",
        defaultRestSeconds: 90,
      }).success,
    ).toBe(true);

    expect(
      trainerProfileSchema.safeParse({
        displayName: "",
        cref: "",
        instagram: "",
        signatureQuote: "",
        defaultRestSeconds: 2,
      }).success,
    ).toBe(false);
  });

  it("formats signature line omitting empty fields", () => {
    expect(formatTrainerSignatureLine(DEFAULT_TRAINER_PROFILE)).toBe("");
    expect(
      formatTrainerSignatureLine({
        displayName: "Prof. Rafael",
        cref: "   ",
        instagram: "@rafael",
      }),
    ).toBe("Prof. Rafael • @rafael");
  });
});
