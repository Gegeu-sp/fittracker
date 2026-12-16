import { useState } from "react";
import { MessageSquare, Palette, QrCode, Smartphone } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { createInstance, connectInstance } from "@/services/apiWhatsapp";
import { useAuth } from "@/hooks/useAuth";
import { getScopedStorageKey } from "@/lib/authValidation";
import ThemeToggle from "@/components/ThemeToggle";

const Settings = () => {
  const { user } = useAuth();
  const [qrBase64, setQrBase64] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleConnectWhatsapp = async () => {
    try {
      setIsLoading(true);
      const instanceName = "Personal";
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
        description: "Verifique o servidor Evolution API (porta 8082).",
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
            Personalize a aparência do FitTracker Pro e gerencie sua integração com o WhatsApp.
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
            <CardTitle className="flex items-center gap-2 text-lg">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-success/15 text-success">
                <MessageSquare className="h-4 w-4" />
              </span>
              Integração WhatsApp
            </CardTitle>
            <CardDescription>
              Conecte a instância da Evolution API para enviar treinos e relatórios diretamente aos alunos.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/75 bg-muted/40 p-4">
              <div className="flex items-center gap-3">
                <Smartphone className="h-5 w-5 text-muted-foreground shrink-0" />
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Instância Personal
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Gere o QR Code abaixo e escaneie pelo aplicativo do WhatsApp.
                  </p>
                </div>
              </div>
              <Button
                onClick={handleConnectWhatsapp}
                disabled={isLoading}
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
