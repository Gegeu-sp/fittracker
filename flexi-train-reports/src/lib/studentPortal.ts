export function generatePortalToken(byteLength = 20): string {
  const bytes = new Uint8Array(Math.max(12, byteLength));
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function buildPortalShareUrl(
  token: string,
  origin: string = typeof window !== "undefined" ? window.location.origin : "",
): string {
  const base = origin.replace(/\/+$/, "");
  return `${base}/portal/${encodeURIComponent(token.trim())}`;
}

export function formatPortalShareText(
  studentName: string,
  url: string,
  trainerSignature?: string,
): string {
  const firstName = studentName.trim().split(" ")[0] || "aluno(a)";
  const lines = [
    `Olá, ${firstName}! 💪`,
    "Seu portal exclusivo de acompanhamento (ficha ativa, últimos treinos e evolução) já está disponível:",
    url,
    "Basta abrir o link pelo celular ou computador — não precisa criar senha.",
  ];
  if (trainerSignature?.trim()) {
    lines.push("", `— ${trainerSignature.trim()}`);
  }
  return lines.join("\n");
}
