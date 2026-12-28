import { formatLocalIsoDate } from "@/lib/weeklyVolume";
import { formatDateDisplay } from "@/lib/utils";

export type PlanPeriodicity =
  | "mensal"
  | "trimestral"
  | "semestral"
  | "pacote"
  | "personalizado";

export type PaymentMethod = "pix" | "dinheiro" | "cartao" | "transferencia" | "outra";
export type PaymentDbStatus = "pendente" | "pago" | "cancelado";
export type PaymentDisplayStatus =
  | "pago"
  | "pendente"
  | "vencendo"
  | "atrasado"
  | "cancelado";

export interface StudentPlan {
  id: string;
  user_id: string;
  aluno_id: string;
  nome_plano: string;
  periodicidade: PlanPeriodicity;
  valor_centavos: number;
  dia_vencimento: number;
  status: "ativo" | "pausado" | "cancelado";
  created_at: string;
  updated_at: string;
}

export interface StudentPayment {
  id: string;
  user_id: string;
  aluno_id: string;
  plan_id: string | null;
  competencia: string;
  descricao: string;
  valor_centavos: number;
  data_vencimento: string;
  data_pagamento: string | null;
  forma_pagamento: PaymentMethod | null;
  status: PaymentDbStatus;
  observacoes: string | null;
  created_at: string;
  updated_at: string;
  aluno?: {
    id: string;
    nome: string;
    whatsapp: string | null;
    telefone: string | null;
  } | null;
}

export const PERIODICIDADE_LABELS: Record<PlanPeriodicity, string> = {
  mensal: "Mensal",
  trimestral: "Trimestral",
  semestral: "Semestral",
  pacote: "Pacote de aulas",
  personalizado: "Personalizado",
};

export const FORMA_PAGAMENTO_LABELS: Record<PaymentMethod, string> = {
  pix: "Pix",
  dinheiro: "Dinheiro",
  cartao: "Cartão",
  transferencia: "Transferência",
  outra: "Outra",
};

export const PAYMENT_STATUS_META: Record<
  PaymentDisplayStatus,
  { label: string; badgeClass: string }
> = {
  pago: {
    label: "Pago",
    badgeClass:
      "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  },
  pendente: {
    label: "Pendente",
    badgeClass: "border-sky-500/40 bg-sky-500/12 text-sky-700 dark:text-sky-300",
  },
  vencendo: {
    label: "Vencendo em breve",
    badgeClass: "border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300",
  },
  atrasado: {
    label: "Em atraso",
    badgeClass: "border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-300",
  },
  cancelado: {
    label: "Cancelado",
    badgeClass: "border-border bg-muted text-muted-foreground",
  },
};

const brlFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function formatCurrencyBrl(centavos: number): string {
  const safe = Number.isFinite(centavos) ? centavos : 0;
  return brlFormatter.format(safe / 100);
}

export function parseBrlToCentavos(raw: string): number | null {
  const cleaned = raw.replace(/[R$\s.]/g, "").replace(",", ".");
  if (!cleaned) return null;
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return Math.round(parsed * 100);
}

export function computeDueDateForMonth(yearMonth: string, dueDay: number): string {
  const [yStr, mStr] = yearMonth.split("-");
  const year = Number.parseInt(yStr, 10);
  const month = Number.parseInt(mStr, 10);
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    return `${yearMonth}-01`;
  }
  const daysInMonth = new Date(year, month, 0).getDate();
  const clampedDay = Math.min(daysInMonth, Math.max(1, Math.round(dueDay)));
  return `${year}-${String(month).padStart(2, "0")}-${String(clampedDay).padStart(2, "0")}`;
}

export function getPaymentDisplayStatus(
  payment: Pick<StudentPayment, "status" | "data_vencimento">,
  referenceDate: Date = new Date(),
): PaymentDisplayStatus {
  if (payment.status === "pago") return "pago";
  if (payment.status === "cancelado") return "cancelado";

  const todayMidnight = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );
  const todayIso = formatLocalIsoDate(todayMidnight);
  const dueIso = (payment.data_vencimento || "").split("T")[0];
  if (!dueIso) return "pendente";

  if (dueIso < todayIso) return "atrasado";

  const fiveDaysLater = formatLocalIsoDate(
    new Date(
      todayMidnight.getFullYear(),
      todayMidnight.getMonth(),
      todayMidnight.getDate() + 5,
    ),
  );
  if (dueIso <= fiveDaysLater) return "vencendo";
  return "pendente";
}

export interface MonthlyFinanceSummary {
  recebidoCentavos: number;
  aReceberCentavos: number;
  emAtrasoCentavos: number;
  alunosEmDia: number;
  alunosEmAtraso: number;
}

export function computeMonthlyFinanceSummary(
  payments: StudentPayment[],
  referenceDate: Date = new Date(),
): MonthlyFinanceSummary {
  let recebidoCentavos = 0;
  let aReceberCentavos = 0;
  let emAtrasoCentavos = 0;
  const studentsLate = new Set<string>();
  const studentsActive = new Set<string>();

  for (const payment of payments) {
    const display = getPaymentDisplayStatus(payment, referenceDate);
    if (display === "cancelado") continue;
    studentsActive.add(payment.aluno_id);

    if (display === "pago") {
      recebidoCentavos += payment.valor_centavos;
    } else if (display === "atrasado") {
      emAtrasoCentavos += payment.valor_centavos;
      aReceberCentavos += payment.valor_centavos;
      studentsLate.add(payment.aluno_id);
    } else {
      aReceberCentavos += payment.valor_centavos;
    }
  }

  return {
    recebidoCentavos,
    aReceberCentavos,
    emAtrasoCentavos,
    alunosEmDia: Math.max(0, studentsActive.size - studentsLate.size),
    alunosEmAtraso: studentsLate.size,
  };
}

export function formatPaymentReminderText(
  studentName: string,
  payment: StudentPayment,
  trainerSignature?: string,
): string {
  const firstName = studentName.trim().split(" ")[0] || "aluno(a)";
  const dueFormatted = formatDateDisplay(payment.data_vencimento);
  const valueFormatted = formatCurrencyBrl(payment.valor_centavos);
  const display = getPaymentDisplayStatus(payment);

  const lines = [
    `Olá, ${firstName}! Tudo bem? 😊`,
    display === "atrasado"
      ? `Passando para lembrar que a cobrança "${payment.descricao}" no valor de ${valueFormatted} venceu em ${dueFormatted}.`
      : `Passando para lembrar da cobrança "${payment.descricao}" no valor de ${valueFormatted}, com vencimento em ${dueFormatted}.`,
    "Se já efetuou o pagamento, pode desconsiderar esta mensagem!",
  ];

  if (trainerSignature?.trim()) {
    lines.push("", `— ${trainerSignature.trim()}`);
  }

  return lines.join("\n");
}
