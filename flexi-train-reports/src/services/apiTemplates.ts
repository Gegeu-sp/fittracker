import { supabase } from "@/integrations/supabase/client";
import {
  computeTemplateMetrics,
  type StudentActivePlanItem,
  type WorkoutTemplate,
} from "@/lib/workoutTemplates";

export interface UpsertWorkoutTemplateInput {
  nome: string;
  categoria?: string | null;
  descricao?: string | null;
  workoutText: string;
}

export interface ActivePlanAssignmentInput {
  templateId: string;
  rotuloDivisao: string;
  ordem: number;
}

async function getAuthenticatedUserId(): Promise<string> {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new Error("Usuário não autenticado.");
  }

  return user.id;
}

export async function getWorkoutTemplates(): Promise<WorkoutTemplate[]> {
  const { data, error } = await supabase
    .from("workout_templates")
    .select("*")
    .order("updated_at", { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []) as WorkoutTemplate[];
}

export async function createWorkoutTemplate(
  input: UpsertWorkoutTemplateInput,
): Promise<WorkoutTemplate> {
  const userId = await getAuthenticatedUserId();
  const metrics = computeTemplateMetrics(input.workoutText);

  const { data, error } = await supabase
    .from("workout_templates")
    .insert({
      user_id: userId,
      nome: input.nome.trim(),
      categoria: input.categoria?.trim() || null,
      descricao: input.descricao?.trim() || null,
      workout_text: input.workoutText,
      total_exercicios: metrics.totalExercicios,
      total_series: metrics.totalSeries,
      total_repeticoes: metrics.totalRepeticoes,
      volume_total: metrics.volumeTotal,
    })
    .select("*")
    .single();

  if (error) {
    throw error;
  }

  return data as WorkoutTemplate;
}

export async function updateWorkoutTemplate(
  id: string,
  input: UpsertWorkoutTemplateInput,
): Promise<WorkoutTemplate> {
  const metrics = computeTemplateMetrics(input.workoutText);

  const { data, error } = await supabase
    .from("workout_templates")
    .update({
      nome: input.nome.trim(),
      categoria: input.categoria?.trim() || null,
      descricao: input.descricao?.trim() || null,
      workout_text: input.workoutText,
      total_exercicios: metrics.totalExercicios,
      total_series: metrics.totalSeries,
      total_repeticoes: metrics.totalRepeticoes,
      volume_total: metrics.volumeTotal,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    throw error;
  }

  return data as WorkoutTemplate;
}

export async function duplicateWorkoutTemplate(
  template: WorkoutTemplate,
): Promise<WorkoutTemplate> {
  return createWorkoutTemplate({
    nome: `${template.nome} (cópia)`,
    categoria: template.categoria,
    descricao: template.descricao,
    workoutText: template.workout_text,
  });
}

export async function deleteWorkoutTemplate(id: string): Promise<void> {
  const { error } = await supabase.from("workout_templates").delete().eq("id", id);
  if (error) {
    throw error;
  }
}

export async function getStudentActivePlans(
  alunoId: string,
): Promise<StudentActivePlanItem[]> {
  const { data, error } = await supabase
    .from("student_active_plans")
    .select(
      `
      id,
      user_id,
      aluno_id,
      template_id,
      rotulo_divisao,
      ordem,
      created_at,
      template:workout_templates (*)
    `,
    )
    .eq("aluno_id", alunoId)
    .order("ordem", { ascending: true });

  if (error) {
    throw error;
  }

  const rows = (data ?? []) as unknown as StudentActivePlanItem[];
  return rows.filter((row) => Boolean(row.template));
}

export async function saveStudentActivePlans(
  alunoId: string,
  items: ActivePlanAssignmentInput[],
): Promise<void> {
  const userId = await getAuthenticatedUserId();

  // Remove vínculos anteriores do aluno (não altera nenhum treino em workouts)
  const { error: deleteError } = await supabase
    .from("student_active_plans")
    .delete()
    .eq("aluno_id", alunoId);

  if (deleteError) {
    throw deleteError;
  }

  if (items.length === 0) return;

  const uniqueByTemplate = new Map<string, ActivePlanAssignmentInput>();
  items.forEach((item, index) => {
    if (!uniqueByTemplate.has(item.templateId)) {
      uniqueByTemplate.set(item.templateId, {
        ...item,
        rotuloDivisao: item.rotuloDivisao.trim() || `Treino ${index + 1}`,
        ordem: index,
      });
    }
  });

  const payload = Array.from(uniqueByTemplate.values()).map((item, idx) => ({
    user_id: userId,
    aluno_id: alunoId,
    template_id: item.templateId,
    rotulo_divisao: item.rotuloDivisao,
    ordem: idx,
  }));

  const { error: insertError } = await supabase
    .from("student_active_plans")
    .insert(payload);

  if (insertError) {
    throw insertError;
  }
}
