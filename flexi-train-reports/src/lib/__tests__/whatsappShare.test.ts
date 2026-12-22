import { describe, expect, it } from "vitest";
import {
  buildWhatsAppShareUrl,
  formatSessionShareText,
  resolveStudentPhone,
} from "@/lib/whatsappShare";
import type { NormalizedSession } from "@/lib/studentAnalytics";

describe("whatsappShare", () => {
  it("prioritizes whatsapp over telefone and normalizes Brazilian numbers without duplicating DDI", () => {
    const both = resolveStudentPhone({
      whatsapp: "(11) 98765-4321",
      telefone: "(11) 3333-4444",
    });
    expect(both.source).toBe("whatsapp");
    expect(both.normalized).toBe("5511987654321");
    expect(both.display).toBe("(11) 98765-4321");

    const alreadyDdi = resolveStudentPhone({
      whatsapp: "+55 (21) 99999-0000",
    });
    expect(alreadyDdi.normalized).toBe("5521999990000");

    const fallback = resolveStudentPhone({
      whatsapp: "   ",
      telefone: "1133334444",
    });
    expect(fallback.source).toBe("telefone");
    expect(fallback.normalized).toBe("551133334444");
    expect(fallback.display).toBe("(11) 3333-4444");

    const invalid = resolveStudentPhone({ whatsapp: "123", telefone: null });
    expect(invalid.source).toBe("none");
    expect(invalid.normalized).toBeNull();
  });

  it("builds wa.me URL with phone when available and manual-pick URL otherwise", () => {
    const withPhone = buildWhatsAppShareUrl("Olá mundo!", {
      whatsapp: "(11) 98765-4321",
    });
    expect(withPhone).toBe("https://wa.me/5511987654321?text=Ol%C3%A1%20mundo!");

    const withoutPhone = buildWhatsAppShareUrl("Treino pronto", null);
    expect(withoutPhone).toBe("https://wa.me/?text=Treino%20pronto");
  });

  it("formats session share text in pt-BR including PSE, volume and exercises", () => {
    const session: NormalizedSession = {
      id: "w1",
      date: "2026-12-22",
      tipoTreino: "Peito e Tríceps",
      observacoes: "PSE: 8/10 (Muito difícil)",
      tonnageKg: 3250,
      setsCount: 6,
      repsCount: 60,
      exercisesCount: 2,
      acwrAtDate: 1.05,
      telemetry: {
        durationSeconds: 3000,
        durationMinutes: 50,
        avgHrBpm: 132,
        maxHrBpm: 160,
        hrSampleCount: 120,
        hasDuration: true,
        hasHeartRate: true,
        rpe: 8,
        rpeLabel: "Muito difícil",
        hasRpe: true,
      },
      exercises: [
        {
          id: "e1",
          name: "Supino Reto",
          normalizedName: "supino reto",
          muscleGroup: "Peito",
          setsCount: 3,
          totalReps: 30,
          tonnageKg: 2400,
          bestEstimated1RmKg: 106.7,
          hasHighRepSets: false,
          sets: [
            {
              series: 3,
              repeticoesRaw: "10",
              effectiveRepsPerSet: 10,
              singleSideRepsPerSet: 10,
              totalReps: 30,
              weightKg: 80,
              volumeKg: 2400,
              estimated1RmKg: 106.7,
              isHighRepLowPrecision: false,
            },
          ],
        },
      ],
    };

    const text = formatSessionShareText("Maria", session);
    expect(text).toContain("Maria");
    expect(text).toContain("22/12/2026");
    expect(text).toContain("3.250 kg");
    expect(text).toContain("PSE: 8/10 (Muito difícil)");
    expect(text).toContain("Supino Reto");
  });
});
