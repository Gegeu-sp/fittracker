const RAW_BASE_URL = (import.meta.env.VITE_WHATSAPP_API_URL || "").trim();
const BASE_URL = RAW_BASE_URL.replace(/\/+$/, "");
const API_KEY = (import.meta.env.VITE_WHATSAPP_API_KEY || "").trim();

export function isWhatsappConfigured(): boolean {
  return Boolean(BASE_URL && API_KEY);
}

function assertWhatsappConfigured(): { baseUrl: string; apiKey: string } {
  if (!BASE_URL || !API_KEY) {
    throw new Error(
      "Integração WhatsApp não configurada neste ambiente (defina VITE_WHATSAPP_API_URL e VITE_WHATSAPP_API_KEY).",
    );
  }
  return { baseUrl: BASE_URL, apiKey: API_KEY };
}

function normalizeBrazilPhone(phone: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  return digits.startsWith("55") ? digits : `55${digits}`;
}

export async function createInstance(name: string): Promise<unknown> {
  const { baseUrl, apiKey } = assertWhatsappConfigured();
  const res = await fetch(`${baseUrl}/instance/create`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: apiKey,
    },
    body: JSON.stringify({ instanceName: name }),
  });
  if (!res.ok) throw new Error(`Falha ao criar instância: ${res.status}`);
  return res.json();
}

export async function connectInstance(name: string): Promise<string> {
  const { baseUrl, apiKey } = assertWhatsappConfigured();
  const res = await fetch(`${baseUrl}/instance/connect/${encodeURIComponent(name)}`, {
    headers: { apikey: apiKey },
  });
  if (!res.ok) throw new Error(`Falha ao conectar instância: ${res.status}`);
  const data = await res.json();
  const base64 = data?.qr?.base64 || data?.base64 || data?.qrCode || data?.qrcode || data?.qr;
  if (!base64) throw new Error("QR Code não retornado pela API");
  return base64 as string;
}

export async function sendWorkoutImage(
  instance: string,
  phone: string,
  base64Image: string,
  caption: string,
): Promise<unknown> {
  const { baseUrl, apiKey } = assertWhatsappConfigured();
  const cleanedPhone = normalizeBrazilPhone(phone);
  const res = await fetch(`${baseUrl}/message/sendMedia`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: apiKey,
    },
    body: JSON.stringify({
      instance,
      phone: cleanedPhone,
      media: base64Image,
      caption,
      mimeType: "image/png",
    }),
  });
  if (!res.ok) throw new Error(`Falha ao enviar mídia: ${res.status}`);
  return res.json();
}
