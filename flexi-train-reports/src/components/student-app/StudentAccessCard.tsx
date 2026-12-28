import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Copy,
  KeyRound,
  Loader2,
  MessageCircle,
  ShieldCheck,
  ShieldOff,
  UserCheck,
  Wand2,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import ConfirmDialog from "@/components/ConfirmDialog";
import { toast } from "@/hooks/use-toast";
import { useTrainerProfile } from "@/hooks/useTrainerProfile";
import {
  formatStudentCredentialsWhatsApp,
  generateTemporaryPassword,
} from "@/lib/studentCheckin";
import { buildWhatsAppShareUrl } from "@/lib/whatsappShare";
import {
  createStudentAccount,
  getStudentAccount,
  resetStudentPassword,
  setStudentAccountActive,
} from "@/services/apiStudentAccess";
import type { Aluno } from "@/types/aluno";

interface StudentAccessCardProps {
  student: Aluno;
}

const StudentAccessCard = ({ student }: StudentAccessCardProps) => {
  const queryClient = useQueryClient();
  const { profile } = useTrainerProfile();

  const [createOpen, setCreateOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [toggleConfirmOpen, setToggleConfirmOpen] = useState(false);

  const [emailInput, setEmailInput] = useState(student.email || "");
  const [passwordInput, setPasswordInput] = useState("");
  const [lastIssuedCredentials, setLastIssuedCredentials] = useState<{
    email: string;
    password: string;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: account, isLoading } = useQuery({
    queryKey: ["student-account", student.id],
    queryFn: () => getStudentAccount(student.id),
    enabled: Boolean(student.id),
  });

  const appUrl =
    typeof window !== "undefined" ? window.location.origin : "https://fittracker-eta.vercel.app";

  const openCreateModal = () => {
    setEmailInput(student.email || "");
    setPasswordInput(generateTemporaryPassword(8));
    setCreateOpen(true);
  };

  const openResetModal = () => {
    setPasswordInput(generateTemporaryPassword(8));
    setResetOpen(true);
  };

  const handleCreate = async () => {
    const cleanEmail = emailInput.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      toast({
        title: "E-mail inválido",
        description: "Informe um e-mail válido para o login do aluno.",
        variant: "destructive",
      });
      return;
    }
    if (passwordInput.length < 6) {
      toast({
        title: "Senha muito curta",
        description: "A senha inicial deve ter pelo menos 6 caracteres.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await createStudentAccount({
        alunoId: student.id,
        email: cleanEmail,
        password: passwordInput,
      });
      setLastIssuedCredentials({ email: cleanEmail, password: passwordInput });
      await queryClient.invalidateQueries({ queryKey: ["student-account", student.id] });
      setCreateOpen(false);
      toast({
        title: "Acesso do aluno criado!",
        description: "O login já está ativo imediatamente (sem precisar confirmar e-mail).",
      });
    } catch (error) {
      toast({
        title: "Erro ao criar acesso",
        description: error instanceof Error ? error.message : "Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async () => {
    if (!account) return;
    if (passwordInput.length < 6) {
      toast({
        title: "Senha muito curta",
        description: "A nova senha deve ter pelo menos 6 caracteres.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await resetStudentPassword({ alunoId: student.id, password: passwordInput });
      setLastIssuedCredentials({ email: account.email, password: passwordInput });
      await queryClient.invalidateQueries({ queryKey: ["student-account", student.id] });
      setResetOpen(false);
      toast({
        title: "Senha redefinida!",
        description: "A nova senha já está valendo para o próximo login do aluno.",
      });
    } catch (error) {
      toast({
        title: "Erro ao redefinir senha",
        description: error instanceof Error ? error.message : "Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleActive = async () => {
    if (!account) return;
    setIsSubmitting(true);
    try {
      const nextActive = !account.is_active;
      await setStudentAccountActive({ alunoId: student.id, isActive: nextActive });
      await queryClient.invalidateQueries({ queryKey: ["student-account", student.id] });
      setToggleConfirmOpen(false);
      toast({
        title: nextActive ? "Acesso reativado!" : "Acesso bloqueado!",
        description: nextActive
          ? "O aluno já pode entrar novamente no aplicativo."
          : "O aluno não conseguirá entrar nem enviar check-ins até ser reativado.",
      });
    } catch (error) {
      toast({
        title: "Erro ao alterar status",
        description: error instanceof Error ? error.message : "Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyCredentials = async (email: string, password: string) => {
    const signature = [profile.displayName, profile.cref].filter(Boolean).join(" • ");
    const msg = formatStudentCredentialsWhatsApp(
      student.nome,
      email,
      password,
      appUrl,
      signature || undefined,
    );
    try {
      await navigator.clipboard.writeText(msg);
      toast({ title: "Acesso copiado!", description: "Cole e envie para o aluno." });
    } catch {
      toast({
        title: "Não foi possível copiar",
        description: "Copie os dados manualmente.",
        variant: "destructive",
      });
    }
  };

  const handleWhatsAppCredentials = (email: string, password: string) => {
    const signature = [profile.displayName, profile.cref].filter(Boolean).join(" • ");
    const msg = formatStudentCredentialsWhatsApp(
      student.nome,
      email,
      password,
      appUrl,
      signature || undefined,
    );
    const url = buildWhatsAppShareUrl(msg, student);
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <Card className="card-fitness">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-primary" />
              Acesso do Aluno (Login &amp; Senha)
            </CardTitle>
            <CardDescription>
              Aluno vê o treino do dia, ajusta cargas e faz check-in direto no app (sem acesso ao seu painel).
            </CardDescription>
          </div>
          {account && (
            <Badge
              variant="outline"
              className={
                account.is_active
                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-300"
              }
            >
              {account.is_active ? "Ativo" : "Bloqueado"}
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {isLoading ? (
          <p className="text-xs text-muted-foreground">Verificando acesso do aluno...</p>
        ) : !account ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-dashed border-border/80 bg-muted/20 p-3.5">
            <p className="text-xs text-muted-foreground">
              Defina e-mail e senha inicial para ativar o login imediato de {student.nome}.
            </p>
            <Button size="sm" className="btn-fitness shrink-0" onClick={openCreateModal}>
              <KeyRound className="mr-1.5 h-3.5 w-3.5" />
              Criar Acesso
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="rounded-xl border border-border/70 bg-muted/25 p-3 space-y-1">
              <p className="text-xs text-muted-foreground">E-mail de acesso</p>
              <p className="text-sm font-semibold text-foreground break-all">{account.email}</p>
              <p className="text-[11px] text-muted-foreground flex items-center gap-1.5 pt-1">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                Isolado: aluno vê apenas os próprios treinos e ficha ativa.
              </p>
            </div>

            {lastIssuedCredentials && (
              <div className="rounded-xl border border-primary/35 bg-primary/8 p-3 space-y-2">
                <p className="text-xs font-semibold text-primary">
                  Credenciais recém-definidas (envie agora ao aluno):
                </p>
                <div className="text-xs font-mono space-y-0.5 text-foreground">
                  <div>E-mail: {lastIssuedCredentials.email}</div>
                  <div>Senha: {lastIssuedCredentials.password}</div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs"
                    onClick={() =>
                      handleCopyCredentials(
                        lastIssuedCredentials.email,
                        lastIssuedCredentials.password,
                      )
                    }
                  >
                    <Copy className="mr-1.5 h-3 w-3" />
                    Copiar
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs text-emerald-600 dark:text-emerald-400"
                    onClick={() =>
                      handleWhatsAppCredentials(
                        lastIssuedCredentials.email,
                        lastIssuedCredentials.password,
                      )
                    }
                  >
                    <MessageCircle className="mr-1.5 h-3 w-3" />
                    Enviar WhatsApp
                  </Button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" onClick={openResetModal}>
                <KeyRound className="mr-1.5 h-3.5 w-3.5" />
                Redefinir Senha
              </Button>
              <Button
                variant="outline"
                size="sm"
                className={
                  account.is_active
                    ? "text-rose-600 dark:text-rose-400 border-rose-500/30"
                    : "text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                }
                onClick={() => setToggleConfirmOpen(true)}
              >
                {account.is_active ? (
                  <>
                    <ShieldOff className="mr-1.5 h-3.5 w-3.5" />
                    Bloquear Acesso
                  </>
                ) : (
                  <>
                    <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />
                    Reativar Acesso
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </CardContent>

      {/* Modal Criar Acesso (Opção A) */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Criar Acesso do Aluno — {student.nome}</DialogTitle>
            <DialogDescription>
              A conta é ativada imediatamente sem precisar confirmar e-mail.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="student-access-email">E-mail de login *</Label>
              <Input
                id="student-access-email"
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="aluno@exemplo.com"
              />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="student-access-password">Senha inicial (mín. 6 caracteres) *</Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 text-xs text-primary"
                  onClick={() => setPasswordInput(generateTemporaryPassword(8))}
                >
                  <Wand2 className="mr-1 h-3 w-3" />
                  Gerar
                </Button>
              </div>
              <Input
                id="student-access-password"
                type="text"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Mínimo 6 caracteres"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)} disabled={isSubmitting}>
              Cancelar
            </Button>
            <Button onClick={handleCreate} disabled={isSubmitting} className="btn-fitness">
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Ativar Acesso
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Redefinir Senha */}
      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Redefinir Senha — {student.nome}</DialogTitle>
            <DialogDescription>
              A senha anterior deixará de funcionar imediatamente.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="student-reset-password">Nova senha (mín. 6 caracteres) *</Label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-xs text-primary"
                onClick={() => setPasswordInput(generateTemporaryPassword(8))}
              >
                <Wand2 className="mr-1 h-3 w-3" />
                Gerar
              </Button>
            </div>
            <Input
              id="student-reset-password"
              type="text"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResetOpen(false)} disabled={isSubmitting}>
              Cancelar
            </Button>
            <Button onClick={handleResetPassword} disabled={isSubmitting} className="btn-fitness">
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Salvar Nova Senha
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={toggleConfirmOpen}
        onClose={() => setToggleConfirmOpen(false)}
        onConfirm={handleToggleActive}
        title={account?.is_active ? "Bloquear acesso do aluno?" : "Reativar acesso do aluno?"}
        description={
          account?.is_active
            ? "O aluno será impedido de entrar e salvar check-ins até que você reative o acesso. Todo o histórico permanece intacto."
            : "O aluno voltará a acessar seu espaço de treinos e enviar check-ins normalmente."
        }
        confirmText={account?.is_active ? "Bloquear" : "Reativar"}
        variant={account?.is_active ? "destructive" : "default"}
        isLoading={isSubmitting}
      />
    </Card>
  );
};

export default StudentAccessCard;
