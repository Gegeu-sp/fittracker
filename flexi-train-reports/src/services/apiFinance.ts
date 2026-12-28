import { supabase } from "@/integrations/supabase/client";
import {
  computeDueDateForMonth,
  type PaymentMethod,
  type PlanPeriodicity,
  type StudentPayment,
  type StudentPlan,
} from "@/lib/financeHelpers";

export interface UpsertStudentPlanInput {
  alunoId: string;
  nomePlano: string;
  periodicidade: PlanPeriodicity;
  valorCentavos: number;
  diaVencimento: number;
  status: "ativo" | "pausado" | "cancelado";
}

export interface CreatePaymentInput {
  alunoId: string;
  planId?: string | null;
  competencia: string;
  descricao: string;
  valorCentavos: number;
  dataVencimento: string;
  observacoes?: string | null;
}

async function getAuthenticatedUserId(): Promise<string> {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) throw new Error("Usuário não autenticado.");
  return user.id;
}

export async function getStudentPlan(alunoId: string): Promise<StudentPlan | null> {
  const { data, error } = await supabase
    .from("student_plans")
    .select("*")
    .eq("aluno_id", alunoId)
    .maybeSingle();

  if (error) throw error;
  return (data ?? null) as StudentPlan | null;
}

export async function upsertStudentPlan(
  input: UpsertStudentPlanInput,
): Promise<StudentPlan> {
  const userId = await getAuthenticatedUserId();
  const { data, error } = await supabase
    .from("student_plans")
    .upsert(
      {
        user_id: userId,
        aluno_id: input.alunoId,
        nome_plano: input.nomePlano.trim(),
        periodicidade: input.periodicidade,
        valor_centavos: Math.max(0, Math.round(input.valorCentavos)),
        dia_vencimento: Math.min(31, Math.max(1, Math.round(input.diaVencimento))),
        status: input.status,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "aluno_id" },
    )
    .select("*")
    .single();

  if (error) throw error;
  return data as StudentPlan;
}

export async function getAllActivePlans(): Promise<StudentPlan[]> {
  const { data, error } = await supabase
    .from("student_plans")
    .select("*")
    .eq("status", "ativo");

  if (error) throw error;
  return (data ?? []) as StudentPlan[];
}

export async function getPaymentsByMonth(
  competencia: string,
): Promise<StudentPayment[]> {
  const { data, error } = await supabase
    .from("student_payments")
    .select(
      `
      *,
      aluno:alunos (id, nome, whatsapp, telefone)
    `,
    )
    .eq("competencia", competencia)
    .order("data_vencimento", { ascending: true });

  if (error) throw error;
  return (data ?? []) as unknown as StudentPayment[];
}

export async function createPayment(
  input: CreatePaymentInput,
): Promise<StudentPayment> {
  const userId = await getAuthenticatedUserId();
  const { data, error } = await supabase
    .from("student_payments")
    .insert({
      user_id: userId,
      aluno_id: input.alunoId,
      plan_id: input.planId ?? null,
      competencia: input.competencia,
      descricao: input.descricao.trim(),
      valor_centavos: Math.max(0, Math.round(input.valorCentavos)),
      data_vencimento: input.dataVencimento,
      status: "pendente",
      observacoes: input.observacoes?.trim() || null,
    })
    .select(
      `
      *,
      aluno:alunos (id, nome, whatsapp, telefone)
    `,
    )
    .single();

  if (error) throw error;
  return data as unknown as StudentPayment;
}

export async function generateMonthlyCharges(
  competencia: string,
): Promise<{ created: number; skipped: number }> {
  const userId = await getAuthenticatedUserId();
  const plans = await getAllActivePlans();
  if (plans.length === 0) return { created: 0, skipped: 0 };

  const existing = await getPaymentsByMonth(competencia);
  const existingPlanStudentIds = new Set(
    existing
      .filter((p) => p.plan_id !== null && p.status !== "cancelado")
      .map((p) => p.aluno_id),
  );

  const [year, month] = competencia.split("-");
  const monthLabel = `${month}/${year}`;
  const toInsert = plans
    .filter((plan) => !existingPlanStudentIds.has(plan.aluno_id))
    .map((plan) => ({
      user_id: userId,
      aluno_id: plan.aluno_id,
      plan_id: plan.id,
      competencia,
      descricao: `${plan.nome_plano} — ${monthLabel}`,
      valor_centavos: plan.valor_centavos,
      data_vencimento: computeDueDateForMonth(competencia, plan.dia_vencimento),
      status: "pendente",
    }));

  if (toInsert.length === 0) {
    return { created: 0, skipped: plans.length };
  }

  const { error } = await supabase.from("student_payments").insert(toInsert);
  if (error) throw error;

  return { created: toInsert.length, skipped: plans.length - toInsert.length };
}

export async function markPaymentPaid(
  id: string,
  dataPagamento: string,
  formaPagamento?: PaymentMethod | null,
): Promise<StudentPayment> {
  const { data, error } = await supabase
    .from("student_payments")
    .update({
      status: "pago",
      data_pagamento: dataPagamento,
      forma_pagamento: formaPagamento ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select(
      `
      *,
      aluno:alunos (id, nome, whatsapp, telefone)
    `,
    )
    .single();

  if (error) throw error;
  return data as unknown as StudentPayment;
}

export async function deletePayment(id: string): Promise<void> {
  const { error } = await supabase.from("student_payments").delete().eq("id", id);
  if (error) throw error;
}
