import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Dumbbell,
  KeyRound,
  Lock,
  Mail,
  User,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import {
  forgotPasswordSchema,
  loginSchema,
  parseAuthRedirectError,
  signUpSchema,
  type AuthViewMode,
  type ForgotPasswordFormValues,
  type LoginFormValues,
  type SignUpFormValues,
} from "@/lib/authValidation";
import {
  requestPasswordReset,
  signInWithEmail,
  signUpWithEmail,
} from "@/services/apiAuth";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface LoginProps {
  initialMode?: AuthViewMode;
  initialBannerError?: string | null;
}

const Login = ({
  initialMode = "login",
  initialBannerError = null,
}: LoginProps) => {
  const [mode, setMode] = useState<AuthViewMode>(initialMode);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(
    initialBannerError,
  );
  const [pendingConfirmationEmail, setPendingConfirmationEmail] = useState<
    string | null
  >(null);
  const [forgotSuccessEmail, setForgotSuccessEmail] = useState<string | null>(
    null,
  );

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (initialBannerError) {
      setServerError(initialBannerError);
    }
  }, [initialBannerError]);

  useEffect(() => {
    const redirectError = parseAuthRedirectError(
      window.location.search,
      window.location.hash,
    );
    if (redirectError.hasError) {
      setServerError(redirectError.message);
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const signUpForm = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const forgotForm = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const switchMode = (nextMode: AuthViewMode) => {
    setMode(nextMode);
    setServerError(null);
    setPendingConfirmationEmail(null);
    setForgotSuccessEmail(null);
  };

  const handleLogin = async (values: LoginFormValues) => {
    setLoading(true);
    setServerError(null);
    try {
      await signInWithEmail(values.email, values.password);
      toast.success("Login realizado com sucesso!");
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : "Não foi possível realizar o login.";
      setServerError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (values: SignUpFormValues) => {
    setLoading(true);
    setServerError(null);
    setPendingConfirmationEmail(null);
    try {
      const result = await signUpWithEmail({
        fullName: values.fullName,
        email: values.email,
        password: values.password,
      });

      if (result.requiresEmailConfirmation) {
        setPendingConfirmationEmail(values.email.trim().toLowerCase());
        toast.success(
          "Cadastro realizado! Confira seu e-mail para ativar a conta.",
        );
      } else {
        toast.success("Conta criada com sucesso!");
      }
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : "Não foi possível concluir o cadastro.";
      setServerError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (values: ForgotPasswordFormValues) => {
    setLoading(true);
    setServerError(null);
    setForgotSuccessEmail(null);
    try {
      await requestPasswordReset(values.email);
      setForgotSuccessEmail(values.email.trim().toLowerCase());
      toast.success("Solicitação enviada! Verifique sua caixa de entrada.");
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : "Não foi possível solicitar a recuperação agora.";
      setServerError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const headerMeta = useMemo(() => {
    if (mode === "signup") {
      return {
        title: "Criar Conta",
        description:
          "Crie seu cadastro exclusivo para gerenciar seus próprios alunos e treinos",
      };
    }
    if (mode === "forgot") {
      return {
        title: "Recuperar Senha",
        description:
          "Informe seu e-mail cadastrado para receber o link de redefinição",
      };
    }
    return {
      title: "FitTracker Pro",
      description: "Entre com suas credenciais de personal trainer",
    };
  }, [mode]);

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background p-4 relative overflow-hidden">
      <div className="absolute top-[-20%] right-[-10%] w-[600px] h-[600px] rounded-full bg-fitness-orange/10 blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-20%] left-[-10%] w-[500px] h-[500px] rounded-full bg-blue-500/10 blur-[100px] pointer-events-none" />

      <Card className="w-full max-w-md border-fitness-orange/20 shadow-fitness-glow bg-card/80 backdrop-blur-sm relative z-10">
        <CardHeader className="space-y-1 flex flex-col items-center text-center pb-2">
          <div className="w-16 h-16 rounded-full bg-fitness-orange/20 flex items-center justify-center mb-4 ring-2 ring-fitness-orange/50">
            {mode === "signup" ? (
              <UserPlus className="w-8 h-8 text-fitness-orange" />
            ) : mode === "forgot" ? (
              <KeyRound className="w-8 h-8 text-fitness-orange" />
            ) : (
              <Dumbbell className="w-8 h-8 text-fitness-orange" />
            )}
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight text-white">
            {headerMeta.title}
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            {headerMeta.description}
          </CardDescription>

          {/* Navegação rápida entre Entrar e Criar conta */}
          {mode !== "forgot" && (
            <div className="grid grid-cols-2 gap-2 w-full pt-4">
              <Button
                type="button"
                variant={mode === "login" ? "default" : "outline"}
                size="sm"
                onClick={() => switchMode("login")}
                className={
                  mode === "login"
                    ? "bg-fitness-orange hover:bg-fitness-orange-light text-black font-semibold"
                    : "border-border"
                }
              >
                Entrar
              </Button>
              <Button
                type="button"
                variant={mode === "signup" ? "default" : "outline"}
                size="sm"
                onClick={() => switchMode("signup")}
                className={
                  mode === "signup"
                    ? "bg-fitness-orange hover:bg-fitness-orange-light text-black font-semibold"
                    : "border-border"
                }
              >
                Criar conta
              </Button>
            </div>
          )}
        </CardHeader>

        {serverError && (
          <div className="px-6 pt-2">
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Atenção</AlertTitle>
              <AlertDescription className="space-y-2">
                <p>{serverError}</p>
                {mode !== "forgot" &&
                  serverError.toLowerCase().includes("link") && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => switchMode("forgot")}
                      className="mt-1 h-7 text-xs border-destructive/40"
                    >
                      Solicitar novo link
                    </Button>
                  )}
              </AlertDescription>
            </Alert>
          </div>
        )}

        {mode === "login" && (
          <form onSubmit={loginForm.handleSubmit(handleLogin)} noValidate>
            <CardContent className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="login-email">E-mail</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    placeholder="seuemail@exemplo.com"
                    className="pl-10 border-input bg-background/50 focus:border-fitness-orange focus:ring-fitness-orange/20"
                    {...loginForm.register("email")}
                  />
                </div>
                {loginForm.formState.errors.email && (
                  <p className="text-xs text-destructive">
                    {loginForm.formState.errors.email.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="login-password">Senha</Label>
                  <button
                    type="button"
                    onClick={() => switchMode("forgot")}
                    className="text-xs text-fitness-orange hover:underline focus:outline-none"
                  >
                    Esqueci minha senha
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="login-password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    className="pl-10 border-input bg-background/50 focus:border-fitness-orange focus:ring-fitness-orange/20"
                    {...loginForm.register("password")}
                  />
                </div>
                {loginForm.formState.errors.password && (
                  <p className="text-xs text-destructive">
                    {loginForm.formState.errors.password.message}
                  </p>
                )}
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-3">
              <Button
                type="submit"
                className="w-full bg-fitness-orange hover:bg-fitness-orange-light text-black font-bold transition-all duration-300 shadow-[0_0_20px_rgba(255,140,0,0.3)] hover:shadow-[0_0_30px_rgba(255,140,0,0.5)]"
                disabled={loading}
              >
                {loading ? "Entrando..." : "Acessar Sistema"}
              </Button>
            </CardFooter>
          </form>
        )}

        {mode === "signup" && pendingConfirmationEmail && (
          <CardContent className="space-y-4 pt-4">
            <Alert className="border-emerald-500/40 bg-emerald-500/10 text-emerald-100">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <AlertTitle>Confirme seu e-mail</AlertTitle>
              <AlertDescription className="text-sm text-emerald-100/90 space-y-2">
                <p>
                  Enviamos um link de confirmação para{" "}
                  <strong>{pendingConfirmationEmail}</strong>.
                </p>
                <p>
                  Abra sua caixa de entrada e confirme o cadastro antes de
                  entrar em seu painel exclusivo.
                </p>
              </AlertDescription>
            </Alert>
            <Button
              type="button"
              variant="outline"
              onClick={() => switchMode("login")}
              className="w-full"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Voltar para o login
            </Button>
          </CardContent>
        )}

        {mode === "signup" && !pendingConfirmationEmail && (
          <form onSubmit={signUpForm.handleSubmit(handleSignUp)} noValidate>
            <CardContent className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="signup-name">Nome completo</Label>
                <div className="relative">
                  <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="signup-name"
                    type="text"
                    autoComplete="name"
                    placeholder="Seu nome completo"
                    className="pl-10 border-input bg-background/50 focus:border-fitness-orange focus:ring-fitness-orange/20"
                    {...signUpForm.register("fullName")}
                  />
                </div>
                {signUpForm.formState.errors.fullName && (
                  <p className="text-xs text-destructive">
                    {signUpForm.formState.errors.fullName.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="signup-email">E-mail</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="signup-email"
                    type="email"
                    autoComplete="email"
                    placeholder="seuemail@exemplo.com"
                    className="pl-10 border-input bg-background/50 focus:border-fitness-orange focus:ring-fitness-orange/20"
                    {...signUpForm.register("email")}
                  />
                </div>
                {signUpForm.formState.errors.email && (
                  <p className="text-xs text-destructive">
                    {signUpForm.formState.errors.email.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="signup-password">Senha</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="signup-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Mínimo de 6 caracteres"
                    className="pl-10 border-input bg-background/50 focus:border-fitness-orange focus:ring-fitness-orange/20"
                    {...signUpForm.register("password")}
                  />
                </div>
                {signUpForm.formState.errors.password && (
                  <p className="text-xs text-destructive">
                    {signUpForm.formState.errors.password.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="signup-confirm">Confirmar senha</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="signup-confirm"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Repita sua senha"
                    className="pl-10 border-input bg-background/50 focus:border-fitness-orange focus:ring-fitness-orange/20"
                    {...signUpForm.register("confirmPassword")}
                  />
                </div>
                {signUpForm.formState.errors.confirmPassword && (
                  <p className="text-xs text-destructive">
                    {signUpForm.formState.errors.confirmPassword.message}
                  </p>
                )}
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-3">
              <Button
                type="submit"
                className="w-full bg-fitness-orange hover:bg-fitness-orange-light text-black font-bold transition-all duration-300 shadow-[0_0_20px_rgba(255,140,0,0.3)] hover:shadow-[0_0_30px_rgba(255,140,0,0.5)]"
                disabled={loading}
              >
                {loading ? "Criando conta..." : "Criar Conta"}
              </Button>
            </CardFooter>
          </form>
        )}

        {mode === "forgot" && forgotSuccessEmail && (
          <CardContent className="space-y-4 pt-4">
            <Alert className="border-emerald-500/40 bg-emerald-500/10 text-emerald-100">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <AlertTitle>Verifique seu e-mail</AlertTitle>
              <AlertDescription className="text-sm text-emerald-100/90 space-y-2">
                <p>
                  Se houver uma conta associada a{" "}
                  <strong>{forgotSuccessEmail}</strong>, enviamos um link de
                  redefinição de senha para sua caixa de entrada.
                </p>
              </AlertDescription>
            </Alert>
            <Button
              type="button"
              variant="outline"
              onClick={() => switchMode("login")}
              className="w-full"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Voltar para o login
            </Button>
          </CardContent>
        )}

        {mode === "forgot" && !forgotSuccessEmail && (
          <form
            onSubmit={forgotForm.handleSubmit(handleForgotPassword)}
            noValidate
          >
            <CardContent className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="forgot-email">E-mail cadastrado</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="forgot-email"
                    type="email"
                    autoComplete="email"
                    placeholder="seuemail@exemplo.com"
                    className="pl-10 border-input bg-background/50 focus:border-fitness-orange focus:ring-fitness-orange/20"
                    {...forgotForm.register("email")}
                  />
                </div>
                {forgotForm.formState.errors.email && (
                  <p className="text-xs text-destructive">
                    {forgotForm.formState.errors.email.message}
                  </p>
                )}
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-3">
              <Button
                type="submit"
                className="w-full bg-fitness-orange hover:bg-fitness-orange-light text-black font-bold transition-all duration-300 shadow-[0_0_20px_rgba(255,140,0,0.3)] hover:shadow-[0_0_30px_rgba(255,140,0,0.5)]"
                disabled={loading}
              >
                {loading ? "Enviando..." : "Enviar link de recuperação"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => switchMode("login")}
                className="w-full text-muted-foreground"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Voltar para o login
              </Button>
            </CardFooter>
          </form>
        )}
      </Card>

      <div className="absolute bottom-4 text-center w-full text-xs text-muted-foreground opacity-50">
        &copy; {new Date().getFullYear()} FitTracker System. Acesso restrito.
      </div>
    </div>
  );
};

export default Login;
