import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse(
      { code: "INVALID_METHOD", message: "Método não permitido." },
      405,
    );
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      return jsonResponse(
        { code: "INTERNAL_ERROR", message: "Configuração do servidor ausente." },
        500,
      );
    }

    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader.startsWith("Bearer ")) {
      return jsonResponse(
        { code: "UNAUTHORIZED", message: "Token de autenticação ausente." },
        401,
      );
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const {
      data: { user: caller },
      error: authError,
    } = await userClient.auth.getUser();

    if (authError || !caller) {
      return jsonResponse(
        { code: "UNAUTHORIZED", message: "Sessão inválida ou expirada." },
        401,
      );
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // Bloqueia se o chamador for um aluno
    const { data: callerAsStudent } = await adminClient
      .from("student_accounts")
      .select("id")
      .eq("auth_user_id", caller.id)
      .maybeSingle();

    if (callerAsStudent) {
      return jsonResponse(
        { code: "FORBIDDEN", message: "Apenas personais podem gerenciar acessos de alunos." },
        403,
      );
    }

    const payload = (await req.json().catch(() => null)) as
      | {
          action?: string;
          alunoId?: string;
          email?: string;
          password?: string;
          isActive?: boolean;
        }
      | null;

    if (!payload || !payload.action || !payload.alunoId) {
      return jsonResponse(
        { code: "INVALID_INPUT", message: "Ação e alunoId são obrigatórios." },
        400,
      );
    }

    const { action, alunoId } = payload;

    // Confirma propriedade do aluno
    const { data: aluno, error: alunoErr } = await adminClient
      .from("alunos")
      .select("id, user_id, nome, email")
      .eq("id", alunoId)
      .maybeSingle();

    if (alunoErr || !aluno) {
      return jsonResponse(
        { code: "NOT_FOUND", message: "Aluno não encontrado." },
        404,
      );
    }

    if (aluno.user_id !== caller.id) {
      return jsonResponse(
        { code: "FORBIDDEN", message: "Você não tem permissão para gerenciar este aluno." },
        403,
      );
    }

    if (action === "create") {
      const email = String(payload.email ?? aluno.email ?? "").trim().toLowerCase();
      const password = String(payload.password ?? "");

      if (!isValidEmail(email)) {
        return jsonResponse(
          { code: "INVALID_INPUT", message: "Informe um e-mail válido." },
          400,
        );
      }
      if (password.length < 6) {
        return jsonResponse(
          { code: "INVALID_INPUT", message: "A senha deve ter pelo menos 6 caracteres." },
          400,
        );
      }

      const { data: existingAcc } = await adminClient
        .from("student_accounts")
        .select("id")
        .eq("aluno_id", alunoId)
        .maybeSingle();

      if (existingAcc) {
        return jsonResponse(
          { code: "ACCOUNT_ALREADY_EXISTS", message: "Este aluno já possui acesso cadastrado." },
          409,
        );
      }

      const { data: createdAuth, error: createAuthErr } =
        await adminClient.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: { full_name: aluno.nome },
          app_metadata: {
            role: "student",
            aluno_id: aluno.id,
            trainer_user_id: caller.id,
          },
        });

      if (createAuthErr || !createdAuth?.user) {
        const rawMsg = (createAuthErr?.message ?? "").toLowerCase();
        if (
          rawMsg.includes("already") ||
          rawMsg.includes("registered") ||
          rawMsg.includes("exists") ||
          createAuthErr?.status === 422
        ) {
          return jsonResponse(
            {
              code: "EMAIL_ALREADY_EXISTS",
              message: "Este e-mail já está em uso por outra conta no sistema.",
            },
            409,
          );
        }
        return jsonResponse(
          {
            code: "INTERNAL_ERROR",
            message: createAuthErr?.message ?? "Não foi possível criar a conta do aluno.",
          },
          500,
        );
      }

      const { data: insertedAccount, error: insertErr } = await adminClient
        .from("student_accounts")
        .insert({
          aluno_id: aluno.id,
          trainer_user_id: caller.id,
          auth_user_id: createdAuth.user.id,
          email,
          is_active: true,
        })
        .select("*")
        .single();

      if (insertErr || !insertedAccount) {
        // Rollback seguro para não deixar conta órfã no Auth
        await adminClient.auth.admin.deleteUser(createdAuth.user.id).catch(() => undefined);
        return jsonResponse(
          {
            code: "INTERNAL_ERROR",
            message: "Não foi possível vincular o acesso ao aluno. Nenhuma conta ficou pendente.",
          },
          500,
        );
      }

      return jsonResponse({ account: insertedAccount }, 200);
    }

    if (action === "reset_password") {
      const password = String(payload.password ?? "");
      if (password.length < 6) {
        return jsonResponse(
          { code: "INVALID_INPUT", message: "A nova senha deve ter pelo menos 6 caracteres." },
          400,
        );
      }

      const { data: existingAcc } = await adminClient
        .from("student_accounts")
        .select("id, auth_user_id")
        .eq("aluno_id", alunoId)
        .eq("trainer_user_id", caller.id)
        .maybeSingle();

      if (!existingAcc) {
        return jsonResponse(
          { code: "NOT_FOUND", message: "Acesso do aluno não encontrado." },
          404,
        );
      }

      const { error: updateErr } = await adminClient.auth.admin.updateUserById(
        existingAcc.auth_user_id,
        { password },
      );

      if (updateErr) {
        return jsonResponse(
          { code: "INTERNAL_ERROR", message: updateErr.message || "Falha ao redefinir senha." },
          500,
        );
      }

      const updatedAt = new Date().toISOString();
      await adminClient
        .from("student_accounts")
        .update({ updated_at: updatedAt })
        .eq("id", existingAcc.id);

      return jsonResponse({ success: true, updated_at: updatedAt }, 200);
    }

    if (action === "set_active") {
      if (typeof payload.isActive !== "boolean") {
        return jsonResponse(
          { code: "INVALID_INPUT", message: "Informe o novo status (isActive)." },
          400,
        );
      }

      const { data: existingAcc } = await adminClient
        .from("student_accounts")
        .select("*")
        .eq("aluno_id", alunoId)
        .eq("trainer_user_id", caller.id)
        .maybeSingle();

      if (!existingAcc) {
        return jsonResponse(
          { code: "NOT_FOUND", message: "Acesso do aluno não encontrado." },
          404,
        );
      }

      const { error: banErr } = await adminClient.auth.admin.updateUserById(
        existingAcc.auth_user_id,
        { ban_duration: payload.isActive ? "none" : "876000h" },
      );

      if (banErr) {
        return jsonResponse(
          { code: "INTERNAL_ERROR", message: banErr.message || "Falha ao atualizar status no Auth." },
          500,
        );
      }

      const { data: updatedAcc, error: updateAccErr } = await adminClient
        .from("student_accounts")
        .update({
          is_active: payload.isActive,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existingAcc.id)
        .select("*")
        .single();

      if (updateAccErr) {
        return jsonResponse(
          { code: "INTERNAL_ERROR", message: "Falha ao atualizar status do acesso." },
          500,
        );
      }

      return jsonResponse({ account: updatedAcc }, 200);
    }

    return jsonResponse(
      { code: "INVALID_INPUT", message: `Ação desconhecida: ${action}` },
      400,
    );
  } catch (err) {
    console.error("Erro em manage-student-auth:", err);
    return jsonResponse(
      {
        code: "INTERNAL_ERROR",
        message: err instanceof Error ? err.message : "Erro interno inesperado.",
      },
      500,
    );
  }
});
