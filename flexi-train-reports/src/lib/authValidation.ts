import * as z from "zod";

export type AuthViewMode = "login" | "signup" | "forgot";

export interface UserIdentity {
  id: string;
  email: string;
  displayName: string;
}

export interface RecoveryLinkError {
  hasError: boolean;
  code: string | null;
  message: string;
}

export interface AuthErrorLike {
  message?: string;
  code?: string;
  status?: number;
}

export interface AuthUserLike {
  id: string;
  email?: string | null;
  user_metadata?: Record<string, unknown> | null;
}

const TRANSIENT_STORAGE_KEYS = [
  "whatsapp_instance_name",
  "supabase_offline",
  "supabase_connection_status",
] as const;

/**
 * Normaliza e-mails removendo espaços laterais e padronizando em minúsculas.
 */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Informe seu e-mail")
    .email("Informe um e-mail válido"),
  password: z.string().min(1, "Informe sua senha"),
});

export const signUpSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Informe seu nome completo (mínimo 2 caracteres)"),
    email: z
      .string()
      .trim()
      .min(1, "Informe seu e-mail")
      .email("Informe um e-mail válido"),
    password: z
      .string()
      .min(6, "A senha deve ter pelo menos 6 caracteres"),
    confirmPassword: z.string().min(1, "Confirme sua senha"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não coincidem",
    path: ["confirmPassword"],
  });

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Informe seu e-mail")
    .email("Informe um e-mail válido"),
});

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(6, "A senha deve ter pelo menos 6 caracteres"),
    confirmPassword: z.string().min(1, "Confirme sua nova senha"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não coincidem",
    path: ["confirmPassword"],
  });

export type LoginFormValues = z.infer<typeof loginSchema>;
export type SignUpFormValues = z.infer<typeof signUpSchema>;
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

/**
 * Traduz erros de autenticação do provedor para mensagens claras em Português (pt-BR).
 */
export function translateAuthError(
  error: unknown,
  context: AuthViewMode | "reset" = "login",
): string {
  const errObj =
    typeof error === "object" && error !== null ? (error as AuthErrorLike) : {};
  const rawMessage =
    typeof error === "string" ? error : errObj.message || "";
  const message = rawMessage.toLowerCase();
  const code = (errObj.code || "").toLowerCase();

  if (
    code === "invalid_credentials" ||
    message.includes("invalid login credentials")
  ) {
    return "E-mail ou senha incorretos.";
  }

  if (
    code === "email_not_confirmed" ||
    message.includes("email not confirmed")
  ) {
    return "Confirme seu e-mail antes de acessar o sistema.";
  }

  if (
    code === "user_already_exists" ||
    message.includes("user already registered") ||
    message.includes("already registered") ||
    message.includes("already exists")
  ) {
    return "Este e-mail já está cadastrado. Faça login ou recupere sua senha.";
  }

  if (
    errObj.status === 429 ||
    code === "over_email_send_rate_limit" ||
    code === "over_request_rate_limit" ||
    message.includes("rate limit") ||
    message.includes("too many requests") ||
    message.includes("security purposes")
  ) {
    return "Muitas tentativas seguidas. Aguarde alguns instantes e tente novamente.";
  }

  if (
    code === "same_password" ||
    message.includes("different from the old password") ||
    message.includes("new password should be different")
  ) {
    return "A nova senha deve ser diferente da senha atual.";
  }

  if (
    code === "weak_password" ||
    message.includes("at least 6 characters") ||
    message.includes("password should be at least")
  ) {
    return "A senha deve ter pelo menos 6 caracteres.";
  }

  if (
    code === "otp_expired" ||
    message.includes("expired") ||
    message.includes("invalid token") ||
    message.includes("invalid link")
  ) {
    return "Este link de recuperação expirou ou é inválido. Solicite um novo link.";
  }

  if (
    message.includes("failed to fetch") ||
    message.includes("networkerror") ||
    message.includes("network request failed") ||
    message.includes("fetch")
  ) {
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      return "Falha de conexão. Você parece estar sem internet. Reconecte e tente novamente.";
    }
    return "Falha de conexão com o servidor. Verifique sua internet ou tente novamente em instantes (o serviço pode estar temporariamente indisponível).";
  }

  if (context === "signup") {
    return "Não foi possível concluir o cadastro. Verifique os dados e tente novamente.";
  }

  if (context === "forgot") {
    return "Não foi possível enviar o e-mail de recuperação agora. Tente novamente.";
  }

  if (context === "reset") {
    return "Não foi possível redefinir a senha. Solicite um novo link de recuperação.";
  }

  return "Não foi possível realizar a autenticação. Tente novamente.";
}

/**
 * Extrai a identidade exibível da conta conectada apenas para apresentação na UI.
 */
export function getUserDisplayIdentity(
  user: AuthUserLike | null | undefined,
): UserIdentity | null {
  if (!user) return null;

  const email = (user.email || "").trim();
  const metadata = user.user_metadata || {};
  const rawFullName =
    typeof metadata.full_name === "string"
      ? metadata.full_name.trim()
      : typeof metadata.name === "string"
        ? metadata.name.trim()
        : "";

  const emailLocalPart = email.includes("@") ? email.split("@")[0].trim() : "";
  const displayName = rawFullName || emailLocalPart || "Personal";

  return {
    id: user.id,
    email,
    displayName,
  };
}

/**
 * Lê parâmetros de erro retornados em redirects de autenticação (query e hash fragment).
 */
export function parseAuthRedirectError(
  search: string,
  hash: string,
): RecoveryLinkError {
  const cleanSearch = search.startsWith("?") ? search.slice(1) : search;
  const cleanHash = hash.startsWith("#") ? hash.slice(1) : hash;

  const searchParams = new URLSearchParams(cleanSearch);
  const hashParams = new URLSearchParams(cleanHash);

  const errorCode =
    hashParams.get("error_code") || searchParams.get("error_code");
  const error = hashParams.get("error") || searchParams.get("error");
  const description =
    hashParams.get("error_description") ||
    searchParams.get("error_description");

  if (!error && !errorCode && !description) {
    return {
      hasError: false,
      code: null,
      message: "",
    };
  }

  const normalizedCode = (errorCode || error || "").toLowerCase();
  if (
    normalizedCode === "otp_expired" ||
    normalizedCode === "access_denied" ||
    (description || "").toLowerCase().includes("expired") ||
    (description || "").toLowerCase().includes("invalid")
  ) {
    return {
      hasError: true,
      code: errorCode || error || null,
      message:
        "Este link de recuperação expirou ou já foi utilizado. Solicite um novo link para continuar.",
    };
  }

  return {
    hasError: true,
    code: errorCode || error || null,
    message:
      "O link de autenticação é inválido ou não pôde ser validado. Solicite um novo link.",
  };
}

/**
 * Gera chave de armazenamento local isolada por identificador único do usuário.
 */
export function getScopedStorageKey(userId: string, key: string): string {
  return `fittracker:${userId}:${key}`;
}

/**
 * Remove chaves legadas/transientes compartilhadas do navegador em logout ou troca de usuário.
 */
export function clearTransientAuthStorage(
  storage: Pick<Storage, "removeItem"> | undefined = typeof window !==
  "undefined"
    ? window.localStorage
    : undefined,
): void {
  if (!storage) return;

  for (const key of TRANSIENT_STORAGE_KEYS) {
    try {
      storage.removeItem(key);
    } catch {
      // Ignora falhas de acesso ao storage em ambientes restritos
    }
  }
}
