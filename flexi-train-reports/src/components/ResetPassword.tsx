import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowLeft, KeyRound, Lock } from "lucide-react";
import { toast } from "sonner";
import {
  parseAuthRedirectError,
  resetPasswordSchema,
  type ResetPasswordFormValues,
} from "@/lib/authValidation";
import { updateAccountPassword } from "@/services/apiAuth";
import { useAuth } from "@/hooks/useAuth";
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
import ThemeToggle from "@/components/ThemeToggle";

interface ResetPasswordProps {
  onRequestNewLink: (errorMessage?: string) => void;
  onCompleted: () => void;
  onBackToLogin: () => void;
}

const ResetPassword = ({
  onRequestNewLink,
  onCompleted,
  onBackToLogin,
}: ResetPasswordProps) => {
  const { session, loading: authLoading, clearPasswordRecovery } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const linkError = useMemo(
    () =>
      parseAuthRedirectError(window.location.search, window.location.hash),
    [],
  );

  const form = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  });

  const handleSubmit = async (values: ResetPasswordFormValues) => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      await updateAccountPassword(values.password);
      clearPasswordRecovery();
      toast.success("Senha redefinida com sucesso!");
      onCompleted();
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : "Não foi possível redefinir a senha.";
      setSubmitError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-subtle-gradient text-foreground">
        <div className="flex flex-col items-center gap-4">
          <div className="h-11 w-11 rounded-full border-4 border-primary border-t-transparent animate-spin" />
          <p className="text-sm font-medium text-muted-foreground font-montserrat">
            Validando link de recuperação...
          </p>
        </div>
      </div>
    );
  }

  const isInvalidOrExpired = linkError.hasError || !session;

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-subtle-gradient p-4 relative overflow-hidden">
      <div className="absolute top-4 right-4 z-20">
        <ThemeToggle variant="compact" align="end" />
      </div>
      <div className="absolute top-[-20%] right-[-10%] w-[520px] h-[520px] rounded-full bg-primary/10 blur-[110px] pointer-events-none" />
      <div className="absolute bottom-[-20%] left-[-10%] w-[440px] h-[440px] rounded-full bg-sky-500/10 blur-[110px] pointer-events-none" />

      <Card className="w-full max-w-md border-border/80 shadow-card bg-card/90 backdrop-blur-md relative z-10">
        <CardHeader className="space-y-1 flex flex-col items-center text-center pb-2">
          <div className="w-14 h-14 rounded-2xl bg-primary/15 flex items-center justify-center mb-3 ring-1 ring-primary/35">
            <KeyRound className="w-7 h-7 text-primary" />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight text-foreground">
            {isInvalidOrExpired ? "Link inválido ou expirado" : "Nova Senha"}
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            {isInvalidOrExpired
              ? "Não foi possível validar sua solicitação de redefinição"
              : "Defina uma nova senha de acesso para sua conta"}
          </CardDescription>
        </CardHeader>

        {isInvalidOrExpired ? (
          <CardContent className="space-y-4 pt-4">
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Recuperação indisponível</AlertTitle>
              <AlertDescription>
                {linkError.hasError
                  ? linkError.message
                  : "Este link de recuperação expirou ou já foi utilizado. Solicite um novo link para continuar."}
              </AlertDescription>
            </Alert>
            <Button
              type="button"
              onClick={() =>
                onRequestNewLink(
                  linkError.hasError ? linkError.message : undefined,
                )
              }
              className="w-full btn-fitness font-semibold"
            >
              Solicitar novo link
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onBackToLogin}
              className="w-full text-muted-foreground"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Voltar para o login
            </Button>
          </CardContent>
        ) : (
          <form onSubmit={form.handleSubmit(handleSubmit)} noValidate>
            <CardContent className="space-y-4 pt-4">
              {submitError && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Erro</AlertTitle>
                  <AlertDescription>{submitError}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-2">
                <Label htmlFor="reset-password">Nova senha</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="reset-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Mínimo de 6 caracteres"
                    className="pl-10 border-input bg-background/50 focus:border-fitness-orange focus:ring-fitness-orange/20"
                    {...form.register("password")}
                  />
                </div>
                {form.formState.errors.password && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.password.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="reset-confirm">Confirmar nova senha</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="reset-confirm"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Repita a nova senha"
                    className="pl-10 border-input bg-background/50 focus:border-fitness-orange focus:ring-fitness-orange/20"
                    {...form.register("confirmPassword")}
                  />
                </div>
                {form.formState.errors.confirmPassword && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.confirmPassword.message}
                  </p>
                )}
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-3">
              <Button
                type="submit"
                className="w-full btn-fitness font-semibold"
                disabled={submitting}
              >
                {submitting ? "Salvando..." : "Salvar nova senha"}
              </Button>
            </CardFooter>
          </form>
        )}
      </Card>
    </div>
  );
};

export default ResetPassword;
