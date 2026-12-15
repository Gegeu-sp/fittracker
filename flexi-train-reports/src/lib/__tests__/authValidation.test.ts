import { describe, expect, it, vi } from "vitest";
import {
  clearTransientAuthStorage,
  forgotPasswordSchema,
  getScopedStorageKey,
  getUserDisplayIdentity,
  loginSchema,
  normalizeEmail,
  parseAuthRedirectError,
  resetPasswordSchema,
  signUpSchema,
  translateAuthError,
} from "../authValidation";

describe("authValidation", () => {
  it("normalizes email whitespace and casing", () => {
    expect(normalizeEmail("  Personal.User@Exemplo.COM  ")).toBe(
      "personal.user@exemplo.com",
    );
  });

  it("validates sign-up fields and rejects invalid email, short password, and mismatch", () => {
    const invalidResult = signUpSchema.safeParse({
      fullName: "A",
      email: "invalido",
      password: "123",
      confirmPassword: "456",
    });

    expect(invalidResult.success).toBe(false);
    if (!invalidResult.success) {
      const messages = invalidResult.error.issues.map((issue) => issue.message);
      expect(messages).toContain(
        "Informe seu nome completo (mínimo 2 caracteres)",
      );
      expect(messages).toContain("Informe um e-mail válido");
      expect(messages).toContain("A senha deve ter pelo menos 6 caracteres");
      expect(messages).toContain("As senhas não coincidem");
    }

    const validResult = signUpSchema.safeParse({
      fullName: "Maria Personal",
      email: "  maria@fit.com ",
      password: "segredo123",
      confirmPassword: "segredo123",
    });

    expect(validResult.success).toBe(true);
  });

  it("validates login, forgot password, and reset password schemas", () => {
    expect(
      loginSchema.safeParse({ email: "a@b.com", password: "" }).success,
    ).toBe(false);
    expect(
      loginSchema.safeParse({ email: "a@b.com", password: "123" }).success,
    ).toBe(true);

    expect(forgotPasswordSchema.safeParse({ email: "nao-email" }).success).toBe(
      false,
    );
    expect(
      forgotPasswordSchema.safeParse({ email: "personal@fit.com" }).success,
    ).toBe(true);

    expect(
      resetPasswordSchema.safeParse({
        password: "nova-senha",
        confirmPassword: "outra",
      }).success,
    ).toBe(false);
    expect(
      resetPasswordSchema.safeParse({
        password: "nova-senha",
        confirmPassword: "nova-senha",
      }).success,
    ).toBe(true);
  });

  it("translates known Supabase auth errors to Portuguese", () => {
    expect(
      translateAuthError({ message: "Invalid login credentials" }, "login"),
    ).toBe("E-mail ou senha incorretos.");
    expect(
      translateAuthError({ message: "Email not confirmed" }, "login"),
    ).toBe("Confirme seu e-mail antes de acessar o sistema.");
    expect(
      translateAuthError({ message: "User already registered" }, "signup"),
    ).toBe(
      "Este e-mail já está cadastrado. Faça login ou recupere sua senha.",
    );
    expect(
      translateAuthError(
        { status: 429, code: "over_email_send_rate_limit" },
        "forgot",
      ),
    ).toContain("Muitas tentativas seguidas");
    expect(
      translateAuthError(
        { code: "same_password", message: "New password should be different" },
        "reset",
      ),
    ).toBe("A nova senha deve ser diferente da senha atual.");
    expect(translateAuthError(new TypeError("Failed to fetch"), "login")).toContain(
      "Falha de conexão",
    );
  });

  it("extracts display identity with full_name or email prefix fallback", () => {
    expect(getUserDisplayIdentity(null)).toBeNull();

    expect(
      getUserDisplayIdentity({
        id: "user-1",
        email: "joao.trainer@fit.com",
        user_metadata: { full_name: "João Silva" },
      }),
    ).toEqual({
      id: "user-1",
      email: "joao.trainer@fit.com",
      displayName: "João Silva",
    });

    expect(
      getUserDisplayIdentity({
        id: "user-2",
        email: "ana@fit.com",
        user_metadata: {},
      }),
    ).toEqual({
      id: "user-2",
      email: "ana@fit.com",
      displayName: "ana",
    });
  });

  it("parses expired or invalid recovery link errors from search and hash", () => {
    expect(parseAuthRedirectError("", "")).toEqual({
      hasError: false,
      code: null,
      message: "",
    });

    const expiredHash = parseAuthRedirectError(
      "",
      "#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired",
    );
    expect(expiredHash.hasError).toBe(true);
    expect(expiredHash.code).toBe("otp_expired");
    expect(expiredHash.message).toContain("expirou");

    const queryError = parseAuthRedirectError("?error=server_error", "");
    expect(queryError.hasError).toBe(true);
    expect(queryError.code).toBe("server_error");
  });

  it("creates user-scoped storage keys and clears transient keys on logout", () => {
    expect(getScopedStorageKey("uuid-123", "whatsapp_instance_name")).toBe(
      "fittracker:uuid-123:whatsapp_instance_name",
    );

    const removeItem = vi.fn();
    clearTransientAuthStorage({ removeItem });

    expect(removeItem).toHaveBeenCalledWith("whatsapp_instance_name");
    expect(removeItem).toHaveBeenCalledWith("supabase_offline");
    expect(removeItem).toHaveBeenCalledWith("supabase_connection_status");
  });
});
