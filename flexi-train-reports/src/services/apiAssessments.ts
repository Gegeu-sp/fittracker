import { supabase } from "@/integrations/supabase/client";
import type { StudentAssessment } from "@/lib/assessments";

export type AssessmentPhotoSide = "frente" | "lado" | "costas";

export interface UpsertAssessmentInput {
  alunoId: string;
  dataAvaliacao: string;
  pesoKg: number;
  alturaCm?: number | null;
  percentualGordura?: number | null;
  toraxCm?: number | null;
  cinturaCm?: number | null;
  abdomenCm?: number | null;
  quadrilCm?: number | null;
  bracoDirCm?: number | null;
  bracoEsqCm?: number | null;
  coxaDirCm?: number | null;
  coxaEsqCm?: number | null;
  panturrilhaDirCm?: number | null;
  panturrilhaEsqCm?: number | null;
  observacoes?: string | null;
}

const BUCKET_NAME = "assessment-photos";

async function getAuthenticatedUserId(): Promise<string> {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) throw new Error("Usuário não autenticado.");
  return user.id;
}

function mapInputToRow(input: UpsertAssessmentInput) {
  return {
    aluno_id: input.alunoId,
    data_avaliacao: input.dataAvaliacao,
    peso_kg: input.pesoKg,
    altura_cm: input.alturaCm ?? null,
    percentual_gordura: input.percentualGordura ?? null,
    torax_cm: input.toraxCm ?? null,
    cintura_cm: input.cinturaCm ?? null,
    abdomen_cm: input.abdomenCm ?? null,
    quadril_cm: input.quadrilCm ?? null,
    braco_dir_cm: input.bracoDirCm ?? null,
    braco_esq_cm: input.bracoEsqCm ?? null,
    coxa_dir_cm: input.coxaDirCm ?? null,
    coxa_esq_cm: input.coxaEsqCm ?? null,
    panturrilha_dir_cm: input.panturrilhaDirCm ?? null,
    panturrilha_esq_cm: input.panturrilhaEsqCm ?? null,
    observacoes: input.observacoes?.trim() || null,
  };
}

export async function getAssessmentsByAluno(
  alunoId: string,
): Promise<StudentAssessment[]> {
  const { data, error } = await supabase
    .from("student_assessments")
    .select("*")
    .eq("aluno_id", alunoId)
    .order("data_avaliacao", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as StudentAssessment[];
}

export async function createAssessment(
  input: UpsertAssessmentInput,
): Promise<StudentAssessment> {
  const userId = await getAuthenticatedUserId();
  const { data, error } = await supabase
    .from("student_assessments")
    .insert({ user_id: userId, ...mapInputToRow(input) })
    .select("*")
    .single();

  if (error) throw error;
  return data as StudentAssessment;
}

export async function updateAssessment(
  id: string,
  input: UpsertAssessmentInput,
): Promise<StudentAssessment> {
  const { data, error } = await supabase
    .from("student_assessments")
    .update({ ...mapInputToRow(input), updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw error;
  return data as StudentAssessment;
}

export async function deleteAssessment(id: string): Promise<void> {
  const { error } = await supabase.from("student_assessments").delete().eq("id", id);
  if (error) throw error;
}

export async function uploadAssessmentPhoto(
  alunoId: string,
  assessmentId: string,
  side: AssessmentPhotoSide,
  file: File,
): Promise<string> {
  const userId = await getAuthenticatedUserId();
  const rawExt = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const ext = ["jpg", "jpeg", "png", "webp"].includes(rawExt) ? rawExt : "jpg";
  const path = `${userId}/${alunoId}/${assessmentId}/${side}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(path, file, { upsert: true, contentType: file.type || "image/jpeg" });

  if (uploadError) throw uploadError;

  const column =
    side === "frente"
      ? "foto_frente_path"
      : side === "lado"
        ? "foto_lado_path"
        : "foto_costas_path";

  const { error: updateError } = await supabase
    .from("student_assessments")
    .update({ [column]: path, updated_at: new Date().toISOString() })
    .eq("id", assessmentId);

  if (updateError) throw updateError;
  return path;
}

export async function getSignedAssessmentPhotoUrl(
  path: string | null | undefined,
): Promise<string | null> {
  if (!path) return null;
  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .createSignedUrl(path, 3600);

  if (error) return null;
  return data?.signedUrl ?? null;
}
