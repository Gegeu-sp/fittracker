import { useState } from "react";
import { Info, MessageSquare, Palette, QrCode, Smartphone } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import {
  connectInstance,
  createInstance,
  isWhatsappConfigured,
} from "@/services/apiWhatsapp";
import { useAuth } from "@/hooks/useAuth";
import { getScopedStorageKey } from "@/lib/authValidation";
import ThemeToggle from "@/components/ThemeToggle";

const Settings = () => {
  const { user } = useAuth();
  const [qrBase64, setQrBase64] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const whatsappConfigured = isWhatsappConfigured();

  const handleConnectWhatsapp = async () => {
    try {
      setIsLoading(true);
      const instanceName = user ? `Personal_${user.id.slice(0, 8)}` : "Personal";
      await createInstance(instanceName);
      const base64 = await connectInstance(instanceName);
      setQrBase64(base64);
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

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-subtle-gradient p-4 sm:p-6">
      <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            Configurações
          </h1>
          <p className="text-sm text-muted-foreground">
            Personalize a aparência do FitTracker Pro e gerencie sua integração opcional com o WhatsApp.
          </p>
        </div>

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
                  Integração WhatsApp
                </CardTitle>
                <CardDescription>
                  Conecte sua instância externa da Evolution API para enviar cartões de treino aos alunos.
                </CardDescription>
              </div>
              <Badge
                variant="outline"
                className={
                  whatsappConfigured
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                }
              >
                {whatsappConfigured ? "Servidor configurado" : "Não configurado"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {!whatsappConfigured && (
              <Alert>
                <Info className="h-4 w-4" />
                <AlertTitle>Integração opcional não configurada</AlertTitle>
                <AlertDescription className="text-xs">
                  Para habilitar o envio direto via WhatsApp neste ambiente, configure as variáveis{" "}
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
                    Gere o QR Code e escaneie pelo aplicativo do WhatsApp.
                  </p>
                </div>
              </div>
              <Button
                onClick={handleConnectWhatsapp}
                disabled={isLoading || !whatsappConfigured}
                className="btn-fitness px-5 py-2.5"
              >
                <QrCode className="mr-2 h-4 w-4" />
                {isLoading ? "Conectando..." : "Conectar WhatsApp"}
              </Button>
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
