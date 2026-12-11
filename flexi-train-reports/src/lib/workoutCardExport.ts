import html2canvas from "html2canvas";

type DocumentWithFonts = Document & {
  fonts?: {
    ready?: Promise<unknown>;
  };
};

function nextAnimationFrame(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => resolve());
    } else {
      resolve();
    }
  });
}

export async function captureElementAsPngDataUrl(
  elementId: string,
  minHeight = 1280
): Promise<string | null> {
  const element = document.getElementById(elementId);
  if (!element) return null;

  const originalDisplay = element.style.display;
  try {
    element.style.display = "block";

    const docFonts = (document as DocumentWithFonts).fonts;
    if (docFonts?.ready && typeof docFonts.ready.then === "function") {
      await docFonts.ready;
    }
    await nextAnimationFrame();

    const width = element.scrollWidth || 720;
    const height = Math.max(minHeight, Math.ceil(element.scrollHeight));

    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      backgroundColor: null,
      width,
      height,
      windowWidth: width,
      windowHeight: height,
    });

    return canvas.toDataURL("image/png");
  } catch (error) {
    console.error("Erro ao capturar imagem do cartão:", error);
    return null;
  } finally {
    element.style.display = originalDisplay;
  }
}

export async function downloadDataUrlAsPng(dataUrl: string, filename: string): Promise<void> {
  const response = await fetch(dataUrl);
  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);

  try {
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function extractBase64FromDataUrl(dataUrl: string): string | null {
  const parts = dataUrl.split(",");
  return parts.length > 1 && parts[1] ? parts[1] : null;
}
