import { supabase } from "@/integrations/supabase/client";
import type {
  ScheduledSession,
  ScheduledSessionStatus,
} from "@/lib/scheduleHelpers";

export interface UpsertScheduledSessionInput {
  alunoId: string;
  dataAula: string;
  horaInicio: string;
  duracaoMin: number;
  focoDivisao?: string | null;
  status?: ScheduledSessionStatus;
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

export async function getScheduledSessions(
  startDate: string,
  endDate: string,
): Promise<ScheduledSession[]> {
  const { data, error } = await supabase
    .from("scheduled_sessions")
    .select(
      `
      *,
      aluno:alunos (id, nome, status)
    `,
    )
    .gte("data_aula", startDate)
    .lte("data_aula", endDate)
    .order("data_aula", { ascending: true })
    .order("hora_inicio", { ascending: true });

  if (error) throw error;
  return (data ?? []) as unknown as ScheduledSession[];
}

export async function getTodayScheduledSessions(
  todayIso: string,
): Promise<ScheduledSession[]> {
  return getScheduledSessions(todayIso, todayIso);
}

export async function createScheduledSession(
  input: UpsertScheduledSessionInput,
): Promise<ScheduledSession> {
  const userId = await getAuthenticatedUserId();
  const { data, error } = await supabase
    .from("scheduled_sessions")
    .insert({
      user_id: userId,
      aluno_id: input.alunoId,
      data_aula: input.dataAula,
      hora_inicio: input.horaInicio,
      duracao_min: input.duracaoMin,
      foco_divisao: input.focoDivisao?.trim() || null,
      status: input.status ?? "agendada",
      observacoes: input.observacoes?.trim() || null,
    })
    .select(
      `
      *,
      aluno:alunos (id, nome, status)
    `,
    )
    .single();

  if (error) throw error;
  return data as unknown as ScheduledSession;
}

export async function createScheduledSessionsBatch(
  inputs: UpsertScheduledSessionInput[],
): Promise<ScheduledSession[]> {
  if (inputs.length === 0) return [];
  const userId = await getAuthenticatedUserId();
  const rows = inputs.map((input) => ({
    user_id: userId,
    aluno_id: input.alunoId,
    data_aula: input.dataAula,
    hora_inicio: input.horaInicio,
    duracao_min: input.duracaoMin,
    foco_divisao: input.focoDivisao?.trim() || null,
    status: input.status ?? "agendada",
    observacoes: input.observacoes?.trim() || null,
  }));

  const { data, error } = await supabase
    .from("scheduled_sessions")
    .insert(rows)
    .select(
      `
      *,
      aluno:alunos (id, nome, status)
    `,
    );

  if (error) throw error;
  return (data ?? []) as unknown as ScheduledSession[];
}

export async function updateScheduledSession(
  id: string,
  input: Partial<UpsertScheduledSessionInput>,
): Promise<ScheduledSession> {
  const patch: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (input.alunoId !== undefined) patch.aluno_id = input.alunoId;
  if (input.dataAula !== undefined) patch.data_aula = input.dataAula;
  if (input.horaInicio !== undefined) patch.hora_inicio = input.horaInicio;
  if (input.duracaoMin !== undefined) patch.duracao_min = input.duracaoMin;
  if (input.focoDivisao !== undefined)
    patch.foco_divisao = input.focoDivisao?.trim() || null;
  if (input.status !== undefined) patch.status = input.status;
  if (input.observacoes !== undefined)
    patch.observacoes = input.observacoes?.trim() || null;

  const { data, error } = await supabase
    .from("scheduled_sessions")
    .update(patch)
    .eq("id", id)
    .select(
      `
      *,
      aluno:alunos (id, nome, status)
    `,
    )
    .single();

  if (error) throw error;
  return data as unknown as ScheduledSession;
}

export async function updateSessionStatus(
  id: string,
  status: ScheduledSessionStatus,
): Promise<ScheduledSession> {
  return updateScheduledSession(id, { status });
}

export async function deleteScheduledSession(id: string): Promise<void> {
  const { error } = await supabase.from("scheduled_sessions").delete().eq("id", id);
  if (error) throw error;
}
