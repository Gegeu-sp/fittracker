import { supabase } from "@/integrations/supabase/client";
import { generatePortalToken } from "@/lib/studentPortal";

export interface StudentShareLink {
  id: string;
  user_id: string;
  aluno_id: string;
  token: string;
  is_active: boolean;
  show_assessment_summary: boolean;
  created_at: string;
  updated_at: string;
}

export interface PublicPortalWorkoutSet {
  series: number;
  repeticoes: string;
  peso: number;
}

export interface PublicPortalWorkoutExercise {
  nome: string;
  totalSeries: number;
  volumeTotal: number;
  sets: PublicPortalWorkoutSet[];
}

export interface PublicPortalWorkout {
  id: string;
  dataTreino: string;
  tipoTreino: string | null;
  totalExercicios: number;
  totalSeries: number;
  totalRepeticoes: number;
  volumeTotal: number;
  exercises: PublicPortalWorkoutExercise[];
}

export interface PublicPortalActivePlanItem {
  rotuloDivisao: string;
  templateNome: string;
  workoutText: string;
  totalExercicios: number;
  totalSeries: number;
  volumeTotal: number;
}

export interface PublicStudentPortalData {
  student: {
    nome: string;
    objetivo: string | null;
  };
  trainer: {
    displayName: string;
    cref: string;
    instagram: string;
    signatureQuote: string;
  };
  activePlan: PublicPortalActivePlanItem[];
  recentWorkouts: PublicPortalWorkout[];
  stats: {
    totalSessions: number;
    sessionsLast30d: number;
  };
  latestAssessment: {
    dataAvaliacao: string;
    pesoKg: number;
    alturaCm: number | null;
    imc: number | null;
    percentualGordura: number | null;
  } | null;
}

async function getAuthenticatedUserId(): Promise<string> {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) throw new Error("Usuário não autenticado.");
  return user.id;
}

export async function getStudentShareLink(
  alunoId: string,
): Promise<StudentShareLink | null> {
  const { data, error } = await supabase
    .from("student_share_links")
    .select("*")
    .eq("aluno_id", alunoId)
    .maybeSingle();

  if (error) throw error;
  return (data ?? null) as StudentShareLink | null;
}

export async function upsertStudentShareLink(
  alunoId: string,
  options: { isActive: boolean; showAssessmentSummary: boolean },
): Promise<StudentShareLink> {
  const userId = await getAuthenticatedUserId();
  const existing = await getStudentShareLink(alunoId);

  if (existing) {
    const { data, error } = await supabase
      .from("student_share_links")
      .update({
        is_active: options.isActive,
        show_assessment_summary: options.showAssessmentSummary,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existing.id)
      .select("*")
      .single();

    if (error) throw error;
    return data as StudentShareLink;
  }

  const { data, error } = await supabase
    .from("student_share_links")
    .insert({
      user_id: userId,
      aluno_id: alunoId,
      token: generatePortalToken(),
      is_active: options.isActive,
      show_assessment_summary: options.showAssessmentSummary,
    })
    .select("*")
    .single();

  if (error) throw error;
  return data as StudentShareLink;
}

export async function regenerateStudentShareLink(
  alunoId: string,
): Promise<StudentShareLink> {
  const userId = await getAuthenticatedUserId();
  const existing = await getStudentShareLink(alunoId);
  const newToken = generatePortalToken();

  if (existing) {
    const { data, error } = await supabase
      .from("student_share_links")
      .update({
        token: newToken,
        is_active: true,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existing.id)
      .select("*")
      .single();

    if (error) throw error;
    return data as StudentShareLink;
  }

  const { data, error } = await supabase
    .from("student_share_links")
    .insert({
      user_id: userId,
      aluno_id: alunoId,
      token: newToken,
      is_active: true,
      show_assessment_summary: false,
    })
    .select("*")
    .single();

  if (error) throw error;
  return data as StudentShareLink;
}

export async function fetchPublicStudentPortal(
  token: string,
): Promise<PublicStudentPortalData | null> {
  const { data, error } = await supabase.rpc("get_public_student_portal", {
    p_token: token,
  });

  if (error) {
    console.error("Erro ao consultar portal público:", error);
    return null;
  }

  if (!data || typeof data !== "object") {
    return null;
  }

  return data as unknown as PublicStudentPortalData;
}
