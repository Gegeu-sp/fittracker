import { supabase } from "@/integrations/supabase/client";

export interface StudentAccessAccount {
  id: string;
  aluno_id: string;
  trainer_user_id: string;
  auth_user_id: string;
  email: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

async function extractFunctionErrorMessage(error: unknown, fallback: string): Promise<string> {
  if (error && typeof error === "object" && "context" in error) {
    const ctx = (error as { context?: unknown }).context;
    if (ctx instanceof Response) {
      try {
        const body = (await ctx.json()) as { message?: string };
        if (body?.message) return body.message;
      } catch {
        // segue para fallback
      }
    }
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export async function getStudentAccount(
  alunoId: string,
): Promise<StudentAccessAccount | null> {
  const { data, error } = await supabase
    .from("student_accounts")
    .select("*")
    .eq("aluno_id", alunoId)
    .maybeSingle();

  if (error) throw error;
  return (data ?? null) as StudentAccessAccount | null;
}

export async function createStudentAccount(input: {
  alunoId: string;
  email: string;
  password: string;
}): Promise<StudentAccessAccount> {
  const { data, error } = await supabase.functions.invoke("manage-student-auth", {
    body: {
      action: "create",
      alunoId: input.alunoId,
      email: input.email.trim().toLowerCase(),
      password: input.password,
    },
  });

  if (error) {
    throw new Error(
      await extractFunctionErrorMessage(error, "Não foi possível criar o acesso do aluno."),
    );
  }
  if (!data?.account) {
    throw new Error(data?.message || "Resposta inesperada ao criar acesso do aluno.");
  }
  return data.account as StudentAccessAccount;
}

export async function resetStudentPassword(input: {
  alunoId: string;
  password: string;
}): Promise<void> {
  const { data, error } = await supabase.functions.invoke("manage-student-auth", {
    body: {
      action: "reset_password",
      alunoId: input.alunoId,
      password: input.password,
    },
  });

  if (error) {
    throw new Error(
      await extractFunctionErrorMessage(error, "Não foi possível redefinir a senha do aluno."),
    );
  }
  if (!data?.success) {
    throw new Error(data?.message || "Resposta inesperada ao redefinir senha.");
  }
}

export async function setStudentAccountActive(input: {
  alunoId: string;
  isActive: boolean;
}): Promise<StudentAccessAccount> {
  const { data, error } = await supabase.functions.invoke("manage-student-auth", {
    body: {
      action: "set_active",
      alunoId: input.alunoId,
      isActive: input.isActive,
    },
  });

  if (error) {
    throw new Error(
      await extractFunctionErrorMessage(error, "Não foi possível atualizar o status do acesso."),
    );
  }
  if (!data?.account) {
    throw new Error(data?.message || "Resposta inesperada ao atualizar status.");
  }
  return data.account as StudentAccessAccount;
}
