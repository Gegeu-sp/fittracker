import { describe, expect, it } from "vitest";
import {
  buildAssessmentChartSeries,
  computeAssessmentDiff,
  computeBmi,
  getBmiClassification,
  type StudentAssessment,
} from "@/lib/assessments";

function makeAssessment(
  id: string,
  date: string,
  overrides: Partial<StudentAssessment> = {},
): StudentAssessment {
  return {
    id,
    user_id: "u1",
    aluno_id: "a1",
    data_avaliacao: date,
    peso_kg: 80,
    altura_cm: null,
    percentual_gordura: null,
    torax_cm: null,
    cintura_cm: null,
    abdomen_cm: null,
    quadril_cm: null,
    braco_dir_cm: null,
    braco_esq_cm: null,
    coxa_dir_cm: null,
    coxa_esq_cm: null,
    panturrilha_dir_cm: null,
    panturrilha_esq_cm: null,
    foto_frente_path: null,
    foto_lado_path: null,
    foto_costas_path: null,
    observacoes: null,
    created_at: `${date}T10:00:00Z`,
    updated_at: `${date}T10:00:00Z`,
    ...overrides,
  };
}

describe("assessments", () => {
  it("computes BMI accurately and returns null when height is absent or invalid", () => {
    expect(computeBmi(80, 180)).toBe(24.7);
    expect(getBmiClassification(24.7)).toBe("Peso normal");
    expect(computeBmi(80, null)).toBeNull();
    expect(computeBmi(80, 0)).toBeNull();
    expect(getBmiClassification(null)).toBeNull();
  });

  it("computes signed diffs between two assessments and builds sorted chart series", () => {
    const prev = makeAssessment("1", "2026-11-01", {
      peso_kg: 82.4,
      altura_cm: 180,
      cintura_cm: 92,
      percentual_gordura: 19,
    });
    const curr = makeAssessment("2", "2026-12-28", {
      peso_kg: 80,
      altura_cm: 180,
      cintura_cm: 89,
      percentual_gordura: 17.5,
    });

    const diffs = computeAssessmentDiff(prev, curr);
    const peso = diffs.find((d) => d.key === "peso_kg");
    expect(peso?.formattedDelta).toBe("-2,4 kg");
    const cintura = diffs.find((d) => d.key === "cintura_cm");
    expect(cintura?.formattedDelta).toBe("-3,0 cm");

    const series = buildAssessmentChartSeries([curr, prev], "peso_kg");
    expect(series.map((p) => p.date)).toEqual(["2026-11-01", "2026-12-28"]);
    expect(series.map((p) => p.value)).toEqual([82.4, 80]);
  });
});
