import { beforeEach, describe, expect, it, vi } from "vitest";
import { parseWorkoutTextModel } from "@/lib/workoutParserModel";
import {
  STUDENT_CHECKIN_TAG,
  buildEditableWorkoutFromPlan,
  clearStudentCheckinDraft,
  computeCheckinTotals,
  createExtraCheckinExercise,
  formatStudentCredentialsWhatsApp,
  isStudentCheckinWorkout,
  loadStudentCheckinDraft,
  resolveSuggestedDivision,
  saveStudentCheckinDraft,
  serializeCheckinForSubmit,
  type WorkspaceActivePlanItem,
  type WorkspaceRecentWorkout,
} from "@/lib/studentCheckin";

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

const SAMPLE_PLAN: WorkspaceActivePlanItem[] = [
  {
    rotuloDivisao: "Treino A",
    templateNome: "Peito e Tríceps",
    workoutText: "Supino reto\n3x12x60kg\n\nRosca direta unil.\n2x10/10x8kg",
    totalExercicios: 2,
    totalSeries: 5,
    volumeTotal: 2480,
  },
  {
    rotuloDivisao: "Treino B",
    templateNome: "Costas e Bíceps",
    workoutText: "Puxada frontal\n4x10x50kg",
    totalExercicios: 1,
    totalSeries: 4,
    volumeTotal: 2000,
  },
];

describe("studentCheckin", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("identifica treinos vindos de check-in do aluno", () => {
    expect(isStudentCheckinWorkout(`${STUDENT_CHECKIN_TAG}\nPSE: 8/10`)).toBe(true);
    expect(isStudentCheckinWorkout("Treino registrado pelo professor")).toBe(false);
    expect(isStudentCheckinWorkout(null)).toBe(false);
  });

  it("garante 0% de divergência com parseWorkoutTextModel (incluindo unilaterais 10/10 e 0 kg)", () => {
    const workoutText =
      "Supino reto\n3x12x60kg\n\nRosca direta unil.\n2x10/10x8kg\n\nPrancha / Flexão\n3x15x0kg";
    const parsed = parseWorkoutTextModel(workoutText);
    const editable = buildEditableWorkoutFromPlan(workoutText, []);
    const totals = computeCheckinTotals(editable);

    expect(totals.exercisesCount).toBe(parsed.exercises.length);
    expect(totals.totalSets).toBe(parsed.totalSets);
    expect(totals.totalReps).toBe(parsed.totalReps);
    expect(totals.totalVolume).toBe(parsed.totalVolume);
  });

  it("sugere carga da última execução do próprio aluno sem alterar o modelo", () => {
    const recent: WorkspaceRecentWorkout[] = [
      {
        id: "w1",
        dataTreino: "2026-12-27",
        tipoTreino: "Treino A",
        totalExercicios: 1,
        totalSeries: 3,
        totalRepeticoes: 36,
        volumeTotal: 2520,
        isStudentCheckin: true,
        exercises: [
          {
            nome: "Supino reto",
            totalSeries: 3,
            volumeTotal: 2520,
            sets: [{ series: 3, repeticoes: "12", peso: 70, volume: 2520 }],
          },
        ],
      },
    ];

    const editable = buildEditableWorkoutFromPlan(SAMPLE_PLAN[0].workoutText, recent);
    expect(editable[0].sets[0].peso).toBe(70);
    expect(editable[0].lastReferenceSummary).toContain("70");
    expect(SAMPLE_PLAN[0].workoutText).toContain("60kg");
  });

  it("prioriza agendamento de hoje e depois rotação da ficha ativa", () => {
    const bySchedule = resolveSuggestedDivision(SAMPLE_PLAN, [], {
      id: "s1",
      horaInicio: "09:00",
      duracaoMin: 60,
      focoDivisao: "Treino B",
      status: "agendada",
    });
    expect(bySchedule.reason).toBe("schedule");
    expect(bySchedule.index).toBe(1);

    const byRotation = resolveSuggestedDivision(
      SAMPLE_PLAN,
      [
        {
          id: "w1",
          dataTreino: "2026-12-26",
          tipoTreino: "Treino A",
          totalExercicios: 1,
          totalSeries: 3,
          totalRepeticoes: 30,
          volumeTotal: 1000,
          isStudentCheckin: false,
          exercises: [],
        },
      ],
      null,
    );
    expect(byRotation.reason).toBe("rotation");
    expect(byRotation.index).toBe(1);
  });

  it("serializa apenas exercícios e séries válidas para envio", () => {
    const payload = serializeCheckinForSubmit([
      {
        id: "e1",
        name: "Agachamento",
        sets: [
          { id: "s1", series: 3, repeticoes: "10", peso: 0, completed: true },
          { id: "s2", series: 0, repeticoes: "10", peso: 50, completed: false },
          { id: "s3", series: 2, repeticoes: "abc", peso: 50, completed: false },
        ],
      },
      { id: "e2", name: "   ", sets: [] },
    ]);

    expect(payload).toEqual([
      {
        nome: "Agachamento",
        sets: [{ series: 3, repeticoes: "10", peso: 0 }],
      },
    ]);
  });

  it("isola rascunho local por authUserId e limpa após confirmação", () => {
    const draft = {
      schemaVersion: 1 as const,
      updatedAt: 123,
      selectedDivisionLabel: "Treino A",
      dataTreino: "2026-12-28",
      exercises: [],
      sessionRpe: 8,
      observacoes: "Ótimo treino",
    };

    saveStudentCheckinDraft("user-a", draft);
    expect(loadStudentCheckinDraft("user-a")?.selectedDivisionLabel).toBe("Treino A");
    expect(loadStudentCheckinDraft("user-b")).toBeNull();

    clearStudentCheckinDraft("user-a");
    expect(loadStudentCheckinDraft("user-a")).toBeNull();
  });

  it("formata mensagem de credenciais para WhatsApp", () => {
    const msg = formatStudentCredentialsWhatsApp(
      "Maria Silva",
      "maria@exemplo.com",
      "abc12345",
      "https://fittracker-eta.vercel.app",
      "Personal João",
    );
    expect(msg).toContain("Maria");
    expect(msg).toContain("maria@exemplo.com");
    expect(msg).toContain("abc12345");
    expect(msg).toContain("Personal João");
  });

  it("cria exercício extra válido e inclui no cálculo de totais e serialização", () => {
    const extra = createExtraCheckinExercise({
      name: "  Panturrilha em pé  ",
      series: 4,
      repeticoes: "15",
      peso: 30,
    });
    expect(extra.isExtra).toBe(true);
    expect(extra.name).toBe("Panturrilha em pé");
    expect(extra.sets).toHaveLength(1);
    expect(extra.sets[0]).toMatchObject({ series: 4, repeticoes: "15", peso: 30, completed: false });

    const totals = computeCheckinTotals([extra]);
    expect(totals.exercisesCount).toBe(1);
    expect(totals.totalSets).toBe(4);
    expect(totals.totalReps).toBe(60);
    expect(totals.totalVolume).toBe(1800);

    const payload = serializeCheckinForSubmit([extra]);
    expect(payload).toEqual([
      { nome: "Panturrilha em pé", sets: [{ series: 4, repeticoes: "15", peso: 30 }] },
    ]);
  });
});
