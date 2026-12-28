import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import type {
  CheckinSubmitExercisePayload,
  WorkspaceActivePlanItem,
  WorkspaceRecentWorkout,
  WorkspaceTodaySchedule,
} from "@/lib/studentCheckin";

export type AccountRole = "trainer" | "student";

export interface AccountRoleInfo {
  role: AccountRole;
  isActive: boolean;
  alunoId: string | null;
  trainerUserId: string | null;
}

export interface StudentTodayWorkspace {
  student: {
    nome: string;
    objetivo: string | null;
  };
  trainer: {
    displayName: string;
    cref: string;
    instagram: string;
    signatureQuote: string;
    defaultRestSeconds: number;
  };
  todaySchedule: WorkspaceTodaySchedule | null;
  activePlan: WorkspaceActivePlanItem[];
  recentWorkouts: WorkspaceRecentWorkout[];
  stats: {
    totalSessions: number;
    sessionsLast30d: number;
    hasCheckinToday: boolean;
  };
}

export interface SubmitCheckinResult {
  workoutId: string;
  dataTreino: string;
  totalExercicios: number;
  totalSeries: number;
  totalRepeticoes: number;
  volumeTotal: number;
}

export async function getMyAccountRole(): Promise<AccountRoleInfo | null> {
  const { data, error } = await supabase.rpc("get_my_account_role");
  if (error) throw error;
  if (!data || typeof data !== "object") return null;
  return data as unknown as AccountRoleInfo;
}

export async function getStudentTodayWorkspace(
  todayIso: string,
): Promise<StudentTodayWorkspace> {
  const { data, error } = await supabase.rpc("get_student_today_workspace", {
    p_today_date: todayIso,
  });
  if (error) throw error;
  if (!data || typeof data !== "object") {
    throw new Error("Não foi possível carregar seu espaço de treino.");
  }
  return data as unknown as StudentTodayWorkspace;
}

export async function submitStudentWorkoutCheckin(input: {
  dataTreino: string;
  tipoTreino: string | null;
  observacoes: string | null;
  pse: number | null;
  exercises: CheckinSubmitExercisePayload[];
}): Promise<SubmitCheckinResult> {
  const { data, error } = await supabase.rpc("submit_student_workout_checkin", {
    p_data_treino: input.dataTreino,
    p_tipo_treino: input.tipoTreino,
    p_observacoes: input.observacoes,
    p_pse: input.pse,
    p_exercises: input.exercises as unknown as Json,
  });
  if (error) throw error;
  return data as unknown as SubmitCheckinResult;
}
