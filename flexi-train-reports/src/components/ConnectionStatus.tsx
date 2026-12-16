import { useState, useEffect, useCallback } from "react";
import { CheckCircle2, WifiOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

function setOfflineFlag(value: "true" | "false") {
  try {
    localStorage.setItem("supabase_connection_status", value === "true" ? "error" : "connected");
    localStorage.setItem("supabase_offline", value);
  } catch {
    void 0;
  }
}

const ConnectionStatus = () => {
  const [status, setStatus] = useState<"checking" | "connected" | "error">("checking");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const checkConnection = useCallback(async () => {
    const browserOffline =
      typeof navigator !== "undefined" && navigator.onLine === false;

    if (browserOffline) {
      setStatus("error");
      setErrorMessage("Sem conexão com a internet. Exibindo dados em cache.");
      setOfflineFlag("true");
      return;
    }

    try {
      const { error } = await supabase.from("alunos").select("id").limit(1);

      if (error) {
        setStatus("error");
        setErrorMessage(error.message || "Falha temporária ao consultar servidor");
        // Não bloqueia leituras/escritas em falhas pontuais enquanto navegador está online
        setOfflineFlag("false");
      } else {
        setStatus("connected");
        setErrorMessage(null);
        setOfflineFlag("false");
      }
    } catch {
      setStatus("error");
      setErrorMessage("Oscilação de rede detectada — tentando reconectar...");
      setOfflineFlag(browserOffline ? "true" : "false");
    }
  }, []);

  useEffect(() => {
    checkConnection();

    const handleOnline = () => {
      setOfflineFlag("false");
      checkConnection();
    };
    const handleOffline = () => {
      setStatus("error");
      setErrorMessage("Sem conexão com a internet.");
      setOfflineFlag("true");
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    const interval = setInterval(checkConnection, 30000);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      clearInterval(interval);
    };
  }, [checkConnection]);

  if (status === "connected") return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-md animate-in slide-in-from-bottom-5">
      <Alert variant={status === "error" ? "destructive" : "default"} className="shadow-lg">
        {status === "error" ? (
          <WifiOff className="h-4 w-4" />
        ) : (
          <CheckCircle2 className="h-4 w-4" />
        )}
        <AlertTitle>
          {status === "error" ? "Conexão instável" : "Verificando Conexão..."}
        </AlertTitle>
        <AlertDescription>
          {errorMessage || "Tentando reconectar ao servidor..."}
        </AlertDescription>
      </Alert>
    </div>
  );
};

export default ConnectionStatus;
