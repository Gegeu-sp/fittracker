import { describe, expect, it } from "vitest";
import {
  computeTemplateMetrics,
  extractTemplateCategories,
  filterTemplates,
  suggestNextPlanDivision,
  type StudentActivePlanItem,
  type WorkoutTemplate,
} from "@/lib/workoutTemplates";
import type { WorkoutWithDetails } from "@/services/apiWorkouts";

function makeTemplate(
  id: string,
  nome: string,
  categoria: string | null,
  workoutText = "Supino reto\n3x10x60kg",
): WorkoutTemplate {
  return {
    id,
    user_id: "u1",
    nome,
    categoria,
    descricao: null,
    workout_text: workoutText,
    total_exercicios: 1,
    total_series: 3,
    total_repeticoes: 30,
    volume_total: 1800,
    created_at: "2026-12-20T10:00:00Z",
    updated_at: "2026-12-20T10:00:00Z",
  };
}

function makePlanItem(
  id: string,
  ordem: number,
  rotulo: string,
  template: WorkoutTemplate,
): StudentActivePlanItem {
  return {
    id,
    user_id: "u1",
    aluno_id: "a1",
    template_id: template.id,
    rotulo_divisao: rotulo,
    ordem,
    created_at: "2026-12-20T10:00:00Z",
    template,
  };
}

function makeWorkout(id: string, date: string, tipo: string | null): WorkoutWithDetails {
  return {
    id,
    aluno_id: "a1",
    data_treino: date,
    tipo_treino: tipo,
    observacoes: null,
    total_exercicios: 1,
    total_series: 3,
    total_repeticoes: 30,
    volume_total: 1800,
    created_at: `${date}T10:00:00Z`,
    updated_at: `${date}T10:00:00Z`,
    user_id: "u1",
    exercises: [],
  };
}

describe("workoutTemplates", () => {
  it("computes template metrics using workoutParserModel", () => {
    const metrics = computeTemplateMetrics("Supino reto\n3x10x60kg\n\nRosca unil.\n2x10/10x8kg");
    expect(metrics).toEqual({
      totalExercicios: 2,
      totalSeries: 5,
      totalRepeticoes: 70,
      volumeTotal: 2120,
    });
  });

  it("extracts categories and filters case/accent insensitively", () => {
    const list = [
      makeTemplate("t1", "Empurrar A", "Treino A", "Supino inclinado\n3x10x40kg"),
      makeTemplate("t2", "Perna Completa", "Treino C", "Agachamento búlgaro\n3x10x20kg"),
    ];
    expect(extractTemplateCategories(list)).toEqual(["Treino A", "Treino C"]);
    expect(filterTemplates(list, "bulgaro").map((t) => t.id)).toEqual(["t2"]);
    expect(filterTemplates(list, "", "Treino A").map((t) => t.id)).toEqual(["t1"]);
  });

  it("rotates A -> B -> C -> A and falls back to first division when unmatched or empty history", () => {
    const plan = [
      makePlanItem("p1", 0, "Treino A", makeTemplate("t1", "Empurrar", "A")),
      makePlanItem("p2", 1, "Treino B", makeTemplate("t2", "Puxar", "B")),
      makePlanItem("p3", 2, "Treino C", makeTemplate("t3", "Pernas", "C")),
    ];

    expect(suggestNextPlanDivision([], []).reason).toBe("empty_plan");

    const noHistory = suggestNextPlanDivision(plan, []);
    expect(noHistory.reason).toBe("first_default");
    expect(noHistory.item?.rotulo_divisao).toBe("Treino A");

    const afterA = suggestNextPlanDivision(plan, [makeWorkout("w1", "2026-12-20", "Treino A")]);
    expect(afterA.reason).toBe("next_in_rotation");
    expect(afterA.item?.rotulo_divisao).toBe("Treino B");

    const afterC = suggestNextPlanDivision(plan, [
      makeWorkout("w1", "2026-12-18", "Treino A"),
      makeWorkout("w2", "2026-12-22", "treino c"),
    ]);
    expect(afterC.reason).toBe("next_in_rotation");
    expect(afterC.item?.rotulo_divisao).toBe("Treino A");

    const unmatched = suggestNextPlanDivision(plan, [makeWorkout("w3", "2026-12-22", "Cardio livre")]);
    expect(unmatched.reason).toBe("first_default");
    expect(unmatched.item?.rotulo_divisao).toBe("Treino A");
  });
});
