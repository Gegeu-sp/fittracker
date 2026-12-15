import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { normalizeEmail, translateAuthError } from "@/lib/authValidation";

export interface SignUpInput {
  fullName: string;
  email: string;
  password: string;
}

export interface SignUpResult {
  user: User | null;
  session: Session | null;
  requiresEmailConfirmation: boolean;
}

/**
 * Realiza login com e-mail normalizado e senha.
 */
export async function signInWithEmail(
  email: string,
  password: string,
): Promise<Session | null> {
  const normalizedEmail = normalizeEmail(email);

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (error) {
      throw new Error(translateAuthError(error, "login"));
    }

    return data.session;
  } catch (error) {
    if (error instanceof Error && !error.message.includes("fetch")) {
      throw error;
    }
    throw new Error(translateAuthError(error, "login"));
  }
}

/**
 * Cria uma conta individual única e impede vínculo silencioso com contas já existentes.
 */
export async function signUpWithEmail(
  input: SignUpInput,
): Promise<SignUpResult> {
  const normalizedEmail = normalizeEmail(input.email);
  const fullName = input.fullName.trim();

  try {
    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password: input.password,
      options: {
        data: {
          full_name: fullName,
        },
        emailRedirectTo: `${window.location.origin}/`,
      },
    });

    if (error) {
      throw new Error(translateAuthError(error, "signup"));
    }

    // Quando confirmação de e-mail está ativa no Supabase, e-mails duplicados podem retornar user sem identities.
    if (
      data.user &&
      Array.isArray(data.user.identities) &&
      data.user.identities.length === 0
    ) {
      throw new Error(
        "Este e-mail já está cadastrado. Faça login ou recupere sua senha.",
      );
    }

    return {
      user: data.user,
      session: data.session,
      requiresEmailConfirmation: Boolean(data.user && !data.session),
    };
  } catch (error) {
    if (error instanceof Error && !error.message.includes("fetch")) {
      throw error;
    }
    throw new Error(translateAuthError(error, "signup"));
  }
}

/**
 * Envia o link de redefinição de senha para a rota dedicada /reset-password.
 */
export async function requestPasswordReset(email: string): Promise<void> {
  const normalizedEmail = normalizeEmail(email);

  try {
    const { error } = await supabase.auth.resetPasswordForEmail(
      normalizedEmail,
      {
        redirectTo: `${window.location.origin}/reset-password`,
      },
    );

    if (error) {
      throw new Error(translateAuthError(error, "forgot"));
    }
  } catch (error) {
    if (error instanceof Error && !error.message.includes("fetch")) {
      throw error;
    }
    throw new Error(translateAuthError(error, "forgot"));
  }
}

/**
 * Atualiza a senha da conta durante a sessão de recuperação.
 */
export async function updateAccountPassword(newPassword: string): Promise<void> {
  try {
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) {
      throw new Error(translateAuthError(error, "reset"));
    }
  } catch (error) {
    if (error instanceof Error && !error.message.includes("fetch")) {
      throw error;
    }
    throw new Error(translateAuthError(error, "reset"));
  }
}

/**
 * Encerra a sessão ativa no provedor de autenticação.
 */
export async function signOutAccount(): Promise<void> {
  try {
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw new Error(translateAuthError(error, "login"));
    }
  } catch (error) {
    if (error instanceof Error && !error.message.includes("fetch")) {
      throw error;
    }
    throw new Error(translateAuthError(error, "login"));
  }
}
