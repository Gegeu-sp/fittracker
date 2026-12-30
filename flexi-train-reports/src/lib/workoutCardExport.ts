import html2canvas from "html2canvas";

type DocumentWithFonts = Document & {
  fonts?: {
    ready?: Promise<unknown>;
  };
};

export interface CapturePngOptions {
  minHeight?: number;
  backgroundColor?: string;
}

function nextAnimationFrame(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => resolve());
    } else {
      resolve();
    }
  });
}

/**
 * Selects a safe html2canvas scale factor so very tall workout cards do not
 * exceed mobile browser canvas area limits and export blank PNGs.
 */
export function computeSafeExportScale(width: number, height: number): number {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return 1;
  }

  const areaAt2x = width * height * 4;
  if (areaAt2x <= 12_000_000) return 2;
  if (areaAt2x <= 24_000_000) return 1.5;
  return 1;
}

export async function captureElementAsPngDataUrl(
  elementId: string,
  options: number | CapturePngOptions = 1280,
): Promise<string | null> {
  const element = document.getElementById(elementId);
  if (!element) return null;

  const minHeight = typeof options === "number" ? options : (options.minHeight ?? 1280);
  const backgroundColor =
    typeof options === "number" ? "#0b1120" : (options.backgroundColor ?? "#0b1120");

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
    const scale = computeSafeExportScale(width, height);

    const canvas = await html2canvas(element, {
      scale,
      useCORS: true,
      backgroundColor,
      width,
      height,
      windowWidth: width,
      windowHeight: height,
      scrollX: 0,
      scrollY: 0,
      x: 0,
      y: 0,
      onclone: (clonedDoc) => {
        const clonedEl = clonedDoc.getElementById(elementId);
        if (clonedEl) {
          clonedEl.style.position = "static";
          clonedEl.style.left = "0px";
          clonedEl.style.top = "0px";
          clonedEl.style.transform = "none";
          clonedEl.style.display = "block";
          clonedEl.querySelectorAll("svg").forEach((svg) => {
            svg.style.display = "block";
            svg.style.flexShrink = "0";
          });
        }
      },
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
