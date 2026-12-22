import * as pdfjsLib from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import type { PageImage } from "../types";

// Bundled worker: no CDN dependency, works offline, and keeps the Play build
// self-contained (a CDN worker is one of the things that silently breaks on
// flaky mobile networks).
pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

/** Longest side of the rendered page, in pixels. 2000px keeps small invoice
 *  print legible without exploding the request payload. */
const MAX_SIDE = 2000;

export async function pdfToImages(
  file: File,
  onProgress?: (current: number, total: number) => void
): Promise<PageImage[]> {
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({
    data: new Uint8Array(buffer),
    // No cMap: we do not rely on CJK font packs, and fetching them from a CDN
    // fails offline. Text comes back as pixels anyway.
    isEvalSupported: false,
  }).promise;

  const total = pdf.numPages;
  const pages: PageImage[] = [];

  for (let n = 1; n <= total; n++) {
    const page = await pdf.getPage(n);
    const base = page.getViewport({ scale: 1 });
    const scale = Math.min(3, Math.max(1.5, MAX_SIDE / Math.max(base.width, base.height)));
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D unavailable in this browser.");

    // White background: PDF transparent pages otherwise turn black in PNG.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvasContext: ctx, viewport } as any).promise;

    pages.push({
      base64: canvas.toDataURL("image/jpeg", 0.9),
      mimeType: "image/jpeg",
    });

    canvas.width = 0;
    canvas.height = 0;
    onProgress?.(n, total);
  }

  return pages;
}

export function fileToImage(file: File): Promise<PageImage> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve({
        base64: String(reader.result || ""),
        mimeType: file.type || "image/png",
      });
    reader.onerror = () => reject(new Error("Could not read the image file."));
    reader.readAsDataURL(file);
  });
}

export function isPdf(file: File): boolean {
  return file.type === "application/pdf" || /\.pdf$/i.test(file.name);
}

export function isImage(file: File): boolean {
  return file.type.startsWith("image/");
}
