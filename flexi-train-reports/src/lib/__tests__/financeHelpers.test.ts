import { describe, expect, it } from "vitest";
import {
  computeDueDateForMonth,
  computeMonthlyFinanceSummary,
  formatCurrencyBrl,
  formatPaymentReminderText,
  getPaymentDisplayStatus,
  parseBrlToCentavos,
  type StudentPayment,
} from "@/lib/financeHelpers";

function makePayment(
  id: string,
  alunoId: string,
  dueDate: string,
  valorCentavos: number,
  status: StudentPayment["status"],
): StudentPayment {
  return {
    id,
    user_id: "u1",
    aluno_id: alunoId,
    plan_id: "p1",
    competencia: "2026-12",
    descricao: "Mensalidade Dezembro",
    valor_centavos: valorCentavos,
    data_vencimento: dueDate,
    data_pagamento: status === "pago" ? dueDate : null,
    forma_pagamento: status === "pago" ? "pix" : null,
    status,
    observacoes: null,
    created_at: "2026-12-01T10:00:00Z",
    updated_at: "2026-12-01T10:00:00Z",
  };
}

describe("financeHelpers", () => {
  const ref = new Date(2026, 11, 28);

  it("formats and parses BRL currency in integer cents", () => {
    expect(formatCurrencyBrl(125050).replace(/\u00a0/g, " ")).toBe("R$ 1.250,50");
    expect(parseBrlToCentavos("1.250,50")).toBe(125050);
    expect(parseBrlToCentavos("250")).toBe(25000);
    expect(parseBrlToCentavos("")).toBeNull();
  });

  it("clamps due days 29-31 on shorter months", () => {
    expect(computeDueDateForMonth("2026-02", 31)).toBe("2026-02-28");
    expect(computeDueDateForMonth("2024-02", 31)).toBe("2024-02-29");
    expect(computeDueDateForMonth("2026-04", 31)).toBe("2026-04-30");
  });

  it("classifies display statuses including paid-after-due and due-soon (<=5d)", () => {
    expect(getPaymentDisplayStatus({ status: "pago", data_vencimento: "2026-12-01" }, ref)).toBe("pago");
    expect(getPaymentDisplayStatus({ status: "pendente", data_vencimento: "2026-12-20" }, ref)).toBe("atrasado");
    expect(getPaymentDisplayStatus({ status: "pendente", data_vencimento: "2027-01-01" }, ref)).toBe("vencendo");
    expect(getPaymentDisplayStatus({ status: "pendente", data_vencimento: "2027-01-15" }, ref)).toBe("pendente");
  });

  it("computes monthly summary totals and reminder text", () => {
    const list = [
      makePayment("1", "a1", "2026-12-10", 25000, "pago"),
      makePayment("2", "a2", "2026-12-15", 30000, "pendente"),
      makePayment("3", "a3", "2026-12-30", 20000, "pendente"),
    ];
    const summary = computeMonthlyFinanceSummary(list, ref);
    expect(summary.recebidoCentavos).toBe(25000);
    expect(summary.emAtrasoCentavos).toBe(30000);
    expect(summary.aReceberCentavos).toBe(50000);
    expect(summary.alunosEmDia).toBe(2);
    expect(summary.alunosEmAtraso).toBe(1);

    const text = formatPaymentReminderText("Maria Silva", list[1], "Prof. Rafael");
    expect(text).toContain("Maria");
    expect(text).toContain("300,00");
    expect(text).toContain("Prof. Rafael");
  });
});
