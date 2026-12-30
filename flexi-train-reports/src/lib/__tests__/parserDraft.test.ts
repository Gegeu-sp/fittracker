import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_WEIGHT_STEP_KG,
  WEIGHT_STEP_OPTIONS,
  clearParserDraft,
  hasMeaningfulParserDraft,
  loadParserDraft,
  loadWeightStepKg,
  saveParserDraft,
  saveWeightStepKg,
} from "@/lib/parserDraft";

const storageMap = new Map<string, string>();
const mockLocalStorage = {
  getItem: (key: string) => storageMap.get(key) ?? null,
  setItem: (key: string, value: string) => {
    storageMap.set(key, value);
  },
  removeItem: (key: string) => {
    storageMap.delete(key);
  },
  clear: () => {
    storageMap.clear();
  },
};
vi.stubGlobal("localStorage", mockLocalStorage);

describe("parserDraft", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("identifica se o rascunho possui conteúdo relevante", () => {
    expect(hasMeaningfulParserDraft({})).toBe(false);
    expect(hasMeaningfulParserDraft({ workoutText: "   ", tipoTreino: "" })).toBe(false);
    expect(hasMeaningfulParserDraft({ workoutText: "Supino reto\n3x10x60kg" })).toBe(true);
    expect(hasMeaningfulParserDraft({ tipoTreino: "Treino A" })).toBe(true);
    expect(hasMeaningfulParserDraft({ observacoes: "Foco em técnica" })).toBe(true);
    expect(hasMeaningfulParserDraft({ sessionRpe: 8 })).toBe(true);
  });

  it("salva, carrega, isola por userId e limpa o rascunho", () => {
    saveParserDraft("user-1", {
      schemaVersion: 1,
      updatedAt: 1000,
      selectedAlunoId: "aluno-1",
      workoutDate: "2026-12-30",
      tipoTreino: "Treino A",
      workoutText: "Supino reto\n3x10x60kg",
      sessionRpe: 8,
      observacoes: "Boa execução",
    });

    const loaded = loadParserDraft("user-1");
    expect(loaded).not.toBeNull();
    expect(loaded?.selectedAlunoId).toBe("aluno-1");
    expect(loaded?.tipoTreino).toBe("Treino A");
    expect(loaded?.workoutText).toBe("Supino reto\n3x10x60kg");
    expect(loaded?.sessionRpe).toBe(8);
    expect(loadParserDraft("user-2")).toBeNull();

    clearParserDraft("user-1");
    expect(loadParserDraft("user-1")).toBeNull();
  });

  it("remove rascunho existente quando salvo vazio", () => {
    saveParserDraft("user-1", {
      schemaVersion: 1,
      updatedAt: 1000,
      workoutText: "Agachamento\n4x8x80kg",
    });
    expect(loadParserDraft("user-1")).not.toBeNull();

    saveParserDraft("user-1", {
      schemaVersion: 1,
      updatedAt: 2000,
      workoutText: "   ",
      tipoTreino: "",
      observacoes: "",
      sessionRpe: null,
    });
    expect(loadParserDraft("user-1")).toBeNull();
  });

  it("persiste passo rápido de carga válido e isola por userId", () => {
    expect(WEIGHT_STEP_OPTIONS).toEqual([1, 2, 2.5, 5]);
    expect(loadWeightStepKg("user-1")).toBe(DEFAULT_WEIGHT_STEP_KG);

    saveWeightStepKg("user-1", 5);
    expect(loadWeightStepKg("user-1")).toBe(5);
    expect(loadWeightStepKg("user-2")).toBe(DEFAULT_WEIGHT_STEP_KG);

    localStorage.setItem("fittracker_weight_step_kg_v1:user-3", "7");
    expect(loadWeightStepKg("user-3")).toBe(DEFAULT_WEIGHT_STEP_KG);
  });
});
