import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CheckCircle2,
  Info,
  Loader2,
  LogOut,
  MessageSquare,
  Palette,
  QrCode,
  RefreshCw,
  Save,
  Smartphone,
  UserCog,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useTrainerProfile } from "@/hooks/useTrainerProfile";
import { getScopedStorageKey } from "@/lib/authValidation";
import { formatRestTime } from "@/lib/sessionTimers";
import {
  trainerProfileSchema,
  type TrainerProfileFormValues,
} from "@/lib/trainerProfile";
import {
  connectInstance,
  createInstance,
  getInstanceStatus,
  isWhatsappConfigured,
  logoutInstance,
  type WhatsappInstanceStatus,
} from "@/services/apiWhatsapp";
import ThemeToggle from "@/components/ThemeToggle";

const Settings = () => {
  const { user } = useAuth();
  const { profile, saveProfile, isSaving } = useTrainerProfile();
  const [qrBase64, setQrBase64] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const whatsappConfigured = isWhatsappConfigured();
  const instanceName = user ? `Personal_${user.id.slice(0, 8)}` : "Personal";

  const [waStatus, setWaStatus] = useState<WhatsappInstanceStatus>({
    state: whatsappConfigured ? "disconnected" : "not_configured",
    instanceName: whatsappConfigured ? instanceName : null,
    detail: null,
  });

  const form = useForm<TrainerProfileFormValues>({
    resolver: zodResolver(trainerProfileSchema),
    defaultValues: {
      displayName: profile.displayName,
      cref: profile.cref,
      instagram: profile.instagram,
      signatureQuote: profile.signatureQuote,
      defaultRestSeconds: profile.defaultRestSeconds,
    },
  });

  useEffect(() => {
    form.reset({
      displayName: profile.displayName,
      cref: profile.cref,
      instagram: profile.instagram,
      signatureQuote: profile.signatureQuote,
      defaultRestSeconds: profile.defaultRestSeconds,
    });
  }, [profile, form]);

  const watchedRestSeconds = form.watch("defaultRestSeconds");

  const handleSaveProfile = async (values: TrainerProfileFormValues) => {
    try {
      await saveProfile(values);
      toast({
        title: "Perfil salvo!",
        description:
          "Seus dados profissionais e descanso padrão já serão aplicados nas próximas exportações e sessões.",
      });
    } catch (error) {
      toast({
        title: "Erro ao salvar perfil",
        description:
          error instanceof Error ? error.message : "Não foi possível salvar suas configurações.",
        variant: "destructive",
      });
    }
  };

  const refreshWhatsappStatus = useCallback(async () => {
    if (!whatsappConfigured) return;
    setIsCheckingStatus(true);
    try {
      const status = await getInstanceStatus(instanceName);
      setWaStatus(status);
      if (status.state === "connected") {
        setQrBase64(null);
      }
    } finally {
      setIsCheckingStatus(false);
    }
  }, [whatsappConfigured, instanceName]);

  useEffect(() => {
    if (whatsappConfigured) {
      void refreshWhatsappStatus();
    }
  }, [whatsappConfigured, refreshWhatsappStatus]);

  const handleConnectWhatsapp = async () => {
    try {
      setIsLoading(true);
      await createInstance(instanceName);
      const base64 = await connectInstance(instanceName);
      setQrBase64(base64);
      setWaStatus({
        state: "connecting",
        instanceName,
        detail: "Aguardando leitura do QR Code.",
      });
      const storageKey = user
        ? getScopedStorageKey(user.id, "whatsapp_instance_name")
        : "whatsapp_instance_name";
      localStorage.setItem(storageKey, instanceName);
      toast({
        title: "WhatsApp",
        description: "Instância criada. Leia o QR Code para conectar.",
      });
    } catch (error) {
      toast({
        title: "Erro ao conectar WhatsApp",
        description:
          error instanceof Error
            ? error.message
            : "Verifique a disponibilidade do servidor Evolution API.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDisconnectWhatsapp = async () => {
    try {
      setIsDisconnecting(true);
      await logoutInstance(instanceName);
      setQrBase64(null);
      setWaStatus({
        state: "disconnected",
        instanceName,
        detail: "Instância desconectada com sucesso.",
      });
      toast({
        title: "WhatsApp desconectado",
        description: "Sua sessão externa foi encerrada.",
      });
    } catch (error) {
      toast({
        title: "Erro ao desconectar",
        description:
          error instanceof Error ? error.message : "Verifique a conexão com o servidor.",
        variant: "destructive",
      });
    } finally {
      setIsDisconnecting(false);
    }
  };

  const statusBadge = (() => {
    switch (waStatus.state) {
      case "connected":
        return {
          label: "Conectado",
          className:
            "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
        };
      case "connecting":
        return {
          label: "Aguardando QR Code",
          className:
            "border-sky-500/40 bg-sky-500/15 text-sky-700 dark:text-sky-300",
        };
      case "error":
        return {
          label: "Erro ao verificar",
          className:
            "border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-300",
        };
      case "disconnected":
        return {
          label: "Desconectado",
          className:
            "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
        };
      default:
        return {
          label: "Não configurado",
          className:
            "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
        };
    }
  })();

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-subtle-gradient p-4 sm:p-6">
      <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            Configurações
          </h1>
          <p className="text-sm text-muted-foreground">
            Personalize sua identidade profissional, aparência do FitTracker Pro e integração opcional com o WhatsApp.
          </p>
        </div>

        {/* Perfil Profissional & Padrões */}
        <Card className="card-fitness">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
                <UserCog className="h-4 w-4" />
              </span>
              Perfil Profissional &amp; Padrões
            </CardTitle>
            <CardDescription>
              Esses dados aparecem automaticamente nos cartões PNG, nos relatórios em PDF e nas novas sessões ao vivo. Campos vazios são omitidos.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={form.handleSubmit(handleSaveProfile)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="tp-displayName">Nome profissional</Label>
                  <Input
                    id="tp-displayName"
                    placeholder="Ex: Prof. Rafael Souza"
                    {...form.register("displayName")}
                  />
                  {form.formState.errors.displayName && (
                    <p className="text-xs text-destructive">
                      {form.formState.errors.displayName.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="tp-cref">Registro CREF (opcional)</Label>
                  <Input
                    id="tp-cref"
                    placeholder="Ex: CREF 123456-G/SP"
                    {...form.register("cref")}
                  />
                  {form.formState.errors.cref && (
                    <p className="text-xs text-destructive">
                      {form.formState.errors.cref.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="tp-instagram">Instagram / Rede social (opcional)</Label>
                  <Input
                    id="tp-instagram"
                    placeholder="Ex: @rafael.personal"
                    {...form.register("instagram")}
                  />
                  {form.formState.errors.instagram && (
                    <p className="text-xs text-destructive">
                      {form.formState.errors.instagram.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="tp-rest">
                    Descanso padrão (seg) —{" "}
                    <span className="text-muted-foreground font-normal tabular-nums">
                      {formatRestTime(Number(watchedRestSeconds) || 60)}
                    </span>
                  </Label>
                  <Input
                    id="tp-rest"
                    type="number"
                    min={5}
                    max={3600}
                    step={5}
                    {...form.register("defaultRestSeconds")}
                  />
                  {form.formState.errors.defaultRestSeconds && (
                    <p className="text-xs text-destructive">
                      {form.formState.errors.defaultRestSeconds.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tp-quote">Frase / Assinatura padrão (opcional)</Label>
                <Input
                  id="tp-quote"
                  placeholder="Ex: Constância gera resultado."
                  {...form.register("signatureQuote")}
                />
                {form.formState.errors.signatureQuote && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.signatureQuote.message}
                  </p>
                )}
              </div>

              <div className="flex justify-end">
                <Button type="submit" disabled={isSaving} className="btn-fitness">
                  {isSaving ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="mr-2 h-4 w-4" />
                  )}
                  Salvar Perfil Profissional
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Aparência & Tema */}
        <Card className="card-fitness">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
                <Palette className="h-4 w-4" />
              </span>
              Aparência &amp; Tema
            </CardTitle>
            <CardDescription>
              Escolha entre o Dark Mode refinado, o tema Claro ou acompanhe automaticamente o tema do seu sistema.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ThemeToggle variant="cards" />
          </CardContent>
        </Card>

        {/* Integração WhatsApp */}
        <Card className="card-fitness">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-success/15 text-success">
                    <MessageSquare className="h-4 w-4" />
                  </span>
                  Integração WhatsApp (Evolution API)
                </CardTitle>
                <CardDescription>
                  Opcional para enviar cartões em imagem diretamente. O botão rápido &ldquo;Abrir no WhatsApp&rdquo; funciona sem este servidor.
                </CardDescription>
              </div>
              <Badge variant="outline" className={statusBadge.className}>
                {waStatus.state === "connected" && (
                  <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                )}
                {statusBadge.label}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {!whatsappConfigured && (
              <Alert>
                <Info className="h-4 w-4" />
                <AlertTitle>Integração opcional não configurada</AlertTitle>
                <AlertDescription className="text-xs">
                  Para habilitar o envio direto de imagem via WhatsApp neste ambiente, configure as variáveis{" "}
                  <code>VITE_WHATSAPP_API_URL</code> e <code>VITE_WHATSAPP_API_KEY</code> com sua instância Evolution API em HTTPS. As demais funcionalidades do app operam normalmente sem esta integração.
                </AlertDescription>
              </Alert>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/75 bg-muted/40 p-4">
              <div className="flex items-center gap-3">
                <Smartphone className="h-5 w-5 text-muted-foreground shrink-0" />
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Instância do Professor
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {waStatus.detail ||
                      "Gere o QR Code e escaneie pelo aplicativo do WhatsApp."}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {whatsappConfigured && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={refreshWhatsappStatus}
                    disabled={isCheckingStatus}
                  >
                    <RefreshCw
                      className={`mr-1.5 h-3.5 w-3.5 ${isCheckingStatus ? "animate-spin" : ""}`}
                    />
                    Verificar Status
                  </Button>
                )}
                {waStatus.state === "connected" ? (
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={handleDisconnectWhatsapp}
                    disabled={isDisconnecting}
                  >
                    <LogOut className="mr-1.5 h-3.5 w-3.5" />
                    {isDisconnecting ? "Desconectando..." : "Desconectar"}
                  </Button>
                ) : (
                  <Button
                    onClick={handleConnectWhatsapp}
                    disabled={isLoading || !whatsappConfigured}
                    className="btn-fitness px-5 py-2.5"
                  >
                    <QrCode className="mr-2 h-4 w-4" />
                    {isLoading ? "Conectando..." : "Conectar WhatsApp"}
                  </Button>
                )}
              </div>
            </div>

            {qrBase64 && (
              <div className="mt-4 flex flex-col items-center gap-2 rounded-xl border border-border bg-white p-6">
                <img
                  src={`data:image/png;base64,${qrBase64}`}
                  alt="QR Code WhatsApp"
                  className="max-w-[260px] rounded-lg border border-slate-200"
                />
                <p className="text-xs font-medium text-slate-600">
                  Aponte a câmera do WhatsApp para conectar
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Settings;
