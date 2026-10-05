// PDF Rendering service for browser using pdfjs-dist
import * as pdfjsLib from "pdfjs-dist";

// Set worker source
if (typeof window !== "undefined") {
  // Use official stable cdn worker or bundled worker
  try {
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version || "3.11.174"}/pdf.worker.min.js`;
  } catch (e) {
    console.warn("Could not set workerSrc", e);
  }
}

export interface RenderedPageInfo {
  pageNumber: number;
  width: number;
  height: number;
  aspectRatio: number;
}

export async function loadPdfDocument(data: ArrayBuffer | Uint8Array) {
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(data),
    cMapUrl: "https://unpkg.com/pdfjs-dist@3.11.174/cmaps/",
    cMapPacked: true,
  });
  return await loadingTask.promise;
}

export async function renderPageToCanvas(
  pdfDoc: any,
  pageNumber: number,
  canvas: HTMLCanvasElement,
  targetWidth?: number
): Promise<RenderedPageInfo> {
  const page = await pdfDoc.getPage(pageNumber);
  const unscaledViewport = page.getViewport({ scale: 1.0 });

  let scale = 1.5; // High crisp resolution
  if (targetWidth) {
    scale = (targetWidth / unscaledViewport.width) * 1.5;
  }
  const viewport = page.getViewport({ scale });

  canvas.width = viewport.width;
  canvas.height = viewport.height;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not get 2d context");

  const renderContext = {
    canvasContext: ctx,
    viewport: viewport,
  };

  await page.render(renderContext).promise;

  return {
    pageNumber,
    width: unscaledViewport.width,
    height: unscaledViewport.height,
    aspectRatio: unscaledViewport.width / unscaledViewport.height,
  };
}

/**
 * Converts a specific page of a PDF into a high-res base64 PNG image for OCR processing
 */
export async function convertPdfPageToImage(
  pdfData: ArrayBuffer | Uint8Array,
  pageNumber: number = 1
): Promise<{ base64: string; mimeType: string; pageCount: number }> {
  const pdfDoc = await loadPdfDocument(pdfData);
  const pageCount = pdfDoc.numPages || 1;
  const page = await pdfDoc.getPage(pageNumber);
  const unscaledViewport = page.getViewport({ scale: 1.0 });

  // Scale up for crystal clear OCR text recognition (target ~1800-2400px width)
  const targetScale = Math.max(1.5, Math.min(2.5, 2048 / unscaledViewport.width));
  const viewport = page.getViewport({ scale: targetScale });

  const canvas = document.createElement("canvas");
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not initialize 2D canvas context");

  // White background for transparent PDF pages
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({
    canvasContext: ctx,
    viewport: viewport,
  }).promise;

  const base64 = canvas.toDataURL("image/png");
  return { base64, mimeType: "image/png", pageCount };
}

