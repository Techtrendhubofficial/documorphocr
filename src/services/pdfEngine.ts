import { PDFDocument, rgb, degrees, StandardFonts } from "pdf-lib";

export interface TextAnnotation {
  id: string;
  x: number; // percentage (0 - 100) of page width
  y: number; // percentage (0 - 100) of page height
  text: string;
  fontSize: number; // in pt
  color: string; // hex
  isBold?: boolean;
}

export interface ImageAnnotation {
  id: string;
  x: number; // percentage
  y: number; // percentage
  width: number; // percentage
  height: number; // percentage
  dataUrl: string; // PNG base64
  rotation?: number; // degrees
}

export interface RedactionAnnotation {
  id: string;
  x: number; // percentage
  y: number; // percentage
  width: number; // percentage
  height: number; // percentage
  color: string; // hex, usually #000000 or #ffffff
}

export interface DrawingAnnotation {
  id: string;
  dataUrl: string; // transparent canvas PNG covering whole page
}

export interface PageEdits {
  texts: TextAnnotation[];
  images: ImageAnnotation[]; // Signatures and stamps
  redactions: RedactionAnnotation[];
  drawings?: DrawingAnnotation[];
}

export interface PageEditsMap {
  [pageNumber: number]: PageEdits;
}

// Convert Hex to RGB (0-1)
export function hexToRgb01(hex: string): { r: number; g: number; b: number } {
  let c = hex.replace("#", "");
  if (c.length === 3) {
    c = c.split("").map((x) => x + x).join("");
  }
  const num = parseInt(c, 16);
  return {
    r: ((num >> 16) & 255) / 255,
    g: ((num >> 8) & 255) / 255,
    b: (num & 255) / 255,
  };
}

/**
 * Render text to a transparent PNG dataUrl using high-resolution Canvas.
 * This guarantees 100% cross-platform support for Simplified Chinese, Traditional Chinese,
 * Malay, English, numbers, and symbols without missing glyphs in pdf-lib.
 */
export function renderTextToImage(
  text: string,
  fontSize: number,
  color: string,
  isBold: boolean = false
): { dataUrl: string; widthPx: number; heightPx: number } {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context failed");

  const fontScale = 3; // 3x retina scale for crisp export
  const scaledSize = fontSize * fontScale;
  ctx.font = `${isBold ? "bold " : ""}${scaledSize}px "Segoe UI", -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif`;

  const lines = text.split("\n");
  let maxLineWidth = 0;
  for (const line of lines) {
    const metrics = ctx.measureText(line);
    if (metrics.width > maxLineWidth) maxLineWidth = metrics.width;
  }

  const lineHeight = scaledSize * 1.35;
  const totalHeight = lineHeight * lines.length + 10;
  const totalWidth = maxLineWidth + 20;

  canvas.width = Math.ceil(totalWidth);
  canvas.height = Math.ceil(totalHeight);

  // Re-apply font after canvas resize
  ctx.font = `${isBold ? "bold " : ""}${scaledSize}px "Segoe UI", -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif`;
  ctx.fillStyle = color;
  ctx.textBaseline = "top";

  lines.forEach((line, idx) => {
    ctx.fillText(line, 10, idx * lineHeight + 5);
  });

  return {
    dataUrl: canvas.toDataURL("image/png"),
    widthPx: totalWidth / fontScale,
    heightPx: totalHeight / fontScale,
  };
}

/**
 * Generate a high-resolution Malaysian/International double-circle rubber company stamp.
 */
export function generateCompanyStamp(options: {
  companyName: string;
  regNo?: string;
  stampType?: "APPROVED" | "PAID" | "OFFICIAL SEAL" | "CONFIDENTIAL" | "VERIFIED";
  dateText?: string;
  color?: string; // default #dc2626
}): string {
  const size = 600; // high-dpi
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const color = options.color || "#dc2626";
  const center = size / 2;
  const radius = size * 0.44;

  ctx.clearRect(0, 0, size, size);

  // Outer thick circle
  ctx.strokeStyle = color;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(center, center, radius, 0, Math.PI * 2);
  ctx.stroke();

  // Inner thin circle
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(center, center, radius - 20, 0, Math.PI * 2);
  ctx.stroke();

  // Draw circular curved text for Company Name (Top Arc)
  const drawCurvedText = (
    text: string,
    r: number,
    startAngle: number,
    isReversed: boolean = false
  ) => {
    ctx.save();
    ctx.translate(center, center);
    ctx.font = `bold 32px "Segoe UI", sans-serif`;
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const totalChars = text.length;
    const angleSpan = Math.min(Math.PI * 1.1, totalChars * 0.12);
    const step = angleSpan / Math.max(totalChars - 1, 1);
    const initialAngle = startAngle - angleSpan / 2;

    for (let i = 0; i < totalChars; i++) {
      const char = text[i];
      const angle = isReversed ? initialAngle + (totalChars - 1 - i) * step : initialAngle + i * step;

      ctx.save();
      ctx.rotate(angle);
      ctx.translate(0, isReversed ? r : -r);
      if (isReversed) ctx.rotate(Math.PI);
      ctx.fillText(char, 0, 0);
      ctx.restore();
    }
    ctx.restore();
  };

  // Company Name on Top Arc
  const comp = (options.companyName || "PAVILION VENTURE SDN BHD").toUpperCase();
  drawCurvedText(comp, radius - 55, 0, false);

  // Reg No or Bottom Arc
  const bottomText = (options.regNo ? `REG: ${options.regNo}` : "MALAYSIA").toUpperCase();
  drawCurvedText(bottomText, radius - 55, Math.PI, true);

  // Center Badge Box or Center Text
  const stampType = options.stampType || "OFFICIAL SEAL";
  ctx.font = `900 46px "Segoe UI", sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(stampType, center, center - 18);

  // Date
  const dateStr = options.dateText || new Date().toISOString().split("T")[0];
  ctx.font = `bold 26px "Segoe UI", sans-serif`;
  ctx.fillText(dateStr, center, center + 34);

  // Decorative Stars
  const drawStar = (cx: number, cy: number, spikes: number, outerRadius: number, innerRadius: number) => {
    let rot = (Math.PI / 2) * 3;
    let x = cx;
    let y = cy;
    let step = Math.PI / spikes;

    ctx.beginPath();
    ctx.moveTo(cx, cy - outerRadius);
    for (let i = 0; i < spikes; i++) {
      x = cx + Math.cos(rot) * outerRadius;
      y = cy + Math.sin(rot) * outerRadius;
      ctx.lineTo(x, y);
      rot += step;

      x = cx + Math.cos(rot) * innerRadius;
      y = cy + Math.sin(rot) * innerRadius;
      ctx.lineTo(x, y);
      rot += step;
    }
    ctx.lineTo(cx, cy - outerRadius);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };

  drawStar(center - 130, center - 18, 5, 14, 7);
  drawStar(center + 130, center - 18, 5, 14, 7);

  return canvas.toDataURL("image/png");
}

/**
 * Merge multiple PDF ArrayBuffers into a single combined PDF
 */
export async function mergePdfs(pdfBuffers: ArrayBuffer[]): Promise<Uint8Array> {
  const mergedDoc = await PDFDocument.create();

  for (const buffer of pdfBuffers) {
    const srcDoc = await PDFDocument.load(buffer);
    const pageIndices = srcDoc.getPageIndices();
    const copiedPages = await mergedDoc.copyPages(srcDoc, pageIndices);
    copiedPages.forEach((page) => mergedDoc.addPage(page));
  }

  return await mergedDoc.save();
}

/**
 * Extract specific pages from a PDF
 */
export async function splitPdf(
  pdfBuffer: ArrayBuffer,
  pageNumbers: number[] // 1-based indices
): Promise<Uint8Array> {
  const srcDoc = await PDFDocument.load(pdfBuffer);
  const newDoc = await PDFDocument.create();

  const zeroBasedIndices = pageNumbers
    .map((p) => p - 1)
    .filter((idx) => idx >= 0 && idx < srcDoc.getPageCount());

  const copiedPages = await newDoc.copyPages(srcDoc, zeroBasedIndices);
  copiedPages.forEach((page) => newDoc.addPage(page));

  return await newDoc.save();
}

/**
 * Add a full diagonal watermark to all pages of a PDF
 */
export async function addWatermarkToPdf(
  pdfBuffer: ArrayBuffer,
  watermarkText: string,
  opacity: number = 0.2,
  colorHex: string = "#dc2626"
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(pdfBuffer);
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const rgbColor = hexToRgb01(colorHex);

  const pages = doc.getPages();
  for (const page of pages) {
    const { width, height } = page.getSize();
    const textSize = Math.min(width, height) * 0.12;

    // Approximate text width
    const textWidth = font.widthOfTextAtSize(watermarkText, textSize);

    page.drawText(watermarkText, {
      x: (width - textWidth) / 2,
      y: height / 2 - 30,
      size: textSize,
      font: font,
      color: rgb(rgbColor.r, rgbColor.g, rgbColor.b),
      opacity: Math.max(0.05, Math.min(1.0, opacity)),
      rotate: degrees(45),
    });
  }

  return await doc.save();
}

/**
 * Rotate a specific page in a PDF (clockwise 90, 180, 270)
 */
export async function rotatePdfPage(
  pdfBuffer: ArrayBuffer,
  pageNumber: number, // 1-based
  angleDegrees: number = 90
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(pdfBuffer);
  const page = doc.getPage(pageNumber - 1);
  const currentRotation = page.getRotation().angle;
  page.setRotation(degrees((currentRotation + angleDegrees) % 360));
  return await doc.save();
}

/**
 * Delete a specific page from a PDF
 */
export async function deletePdfPage(
  pdfBuffer: ArrayBuffer,
  pageNumber: number // 1-based
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(pdfBuffer);
  if (doc.getPageCount() <= 1) {
    throw new Error("Cannot delete the only page in a PDF.");
  }
  doc.removePage(pageNumber - 1);
  return await doc.save();
}

/**
 * Add a new blank A4 page to the PDF
 */
export async function addBlankPage(pdfBuffer: ArrayBuffer): Promise<Uint8Array> {
  const doc = await PDFDocument.load(pdfBuffer);
  doc.addPage([595.28, 841.89]); // Standard A4 in points
  return await doc.save();
}

/**
 * Export composite PDF: bake all user additions (texts, signatures, stamps, redactions, drawings)
 * directly into the PDF pages using pdf-lib.
 */
export async function exportCompositePdf(
  originalPdfBuffer: ArrayBuffer,
  pageEditsMap: PageEditsMap
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(originalPdfBuffer);
  const totalPages = doc.getPageCount();

  for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
    const edits = pageEditsMap[pageNum];
    if (!edits) continue;

    const page = doc.getPage(pageNum - 1);
    const { width, height } = page.getSize();

    // 1. Redactions (Draw opaque boxes first to cover underneath content)
    if (edits.redactions && edits.redactions.length > 0) {
      for (const red of edits.redactions) {
        const boxX = (red.x / 100) * width;
        const boxWidth = (red.width / 100) * width;
        const boxHeight = (red.height / 100) * height;
        // In PDF coordinates, (0,0) is bottom-left, whereas web is top-left
        const boxY = height - (red.y / 100) * height - boxHeight;

        const rgbColor = hexToRgb01(red.color || "#000000");
        page.drawRectangle({
          x: boxX,
          y: boxY,
          width: boxWidth,
          height: boxHeight,
          color: rgb(rgbColor.r, rgbColor.g, rgbColor.b),
        });
      }
    }

    // 2. Drawings / Highlighter layer
    if (edits.drawings && edits.drawings.length > 0) {
      for (const draw of edits.drawings) {
        if (!draw.dataUrl) continue;
        try {
          const drawBytes = Uint8Array.from(atob(draw.dataUrl.split(",")[1]), (c) =>
            c.charCodeAt(0)
          );
          const drawImage = await doc.embedPng(drawBytes);
          page.drawImage(drawImage, {
            x: 0,
            y: 0,
            width: width,
            height: height,
          });
        } catch (e) {
          console.error("Failed to embed drawing layer:", e);
        }
      }
    }

    // 3. Images (Signatures, Stamps)
    if (edits.images && edits.images.length > 0) {
      for (const img of edits.images) {
        if (!img.dataUrl) continue;
        try {
          const base64Data = img.dataUrl.split(",")[1];
          const imgBytes = Uint8Array.from(atob(base64Data), (c) => c.charCodeAt(0));
          const embeddedImage = img.dataUrl.includes("image/jpeg") || img.dataUrl.includes("image/jpg")
            ? await doc.embedJpg(imgBytes)
            : await doc.embedPng(imgBytes);

          const imgWidth = (img.width / 100) * width;
          const imgHeight = (img.height / 100) * height;
          const imgX = (img.x / 100) * width;
          const imgY = height - (img.y / 100) * height - imgHeight;

          page.drawImage(embeddedImage, {
            x: imgX,
            y: imgY,
            width: imgWidth,
            height: imgHeight,
          });
        } catch (e) {
          console.error("Failed to embed image annotation:", e);
        }
      }
    }

    // 4. Texts (Rendered as crisp PNG overlays to guarantee 100% CJK & symbol font fidelity)
    if (edits.texts && edits.texts.length > 0) {
      for (const txt of edits.texts) {
        if (!txt.text.trim()) continue;
        try {
          const rendered = renderTextToImage(txt.text, txt.fontSize, txt.color, txt.isBold);
          const textBytes = Uint8Array.from(atob(rendered.dataUrl.split(",")[1]), (c) =>
            c.charCodeAt(0)
          );
          const embeddedTextPng = await doc.embedPng(textBytes);

          const txtX = (txt.x / 100) * width;
          const txtY = height - (txt.y / 100) * height - rendered.heightPx;

          page.drawImage(embeddedTextPng, {
            x: txtX,
            y: txtY,
            width: rendered.widthPx,
            height: rendered.heightPx,
          });
        } catch (e) {
          console.error("Failed to embed text annotation:", e);
        }
      }
    }
  }

  return await doc.save();
}

/**
 * Creates a clean professional sample commercial invoice/contract PDF for immediate testing
 */
export async function createSampleInvoicePdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]); // A4
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

  const { width, height } = page.getSize();

  // Header Bar
  page.drawRectangle({
    x: 0,
    y: height - 100,
    width: width,
    height: 100,
    color: rgb(0.06, 0.09, 0.16),
  });

  page.drawText("PAVILION VENTURE SDN BHD", {
    x: 40,
    y: height - 55,
    size: 20,
    font: fontBold,
    color: rgb(1, 1, 1),
  });

  page.drawText("COMMERCIAL INVOICE & SERVICE CONTRACT", {
    x: 40,
    y: height - 80,
    size: 11,
    font: fontRegular,
    color: rgb(0.32, 0.73, 0.54), // emerald
  });

  // Invoice Details
  page.drawText("INVOICE NO: PV-2026-8899", {
    x: width - 220,
    y: height - 55,
    size: 11,
    font: fontBold,
    color: rgb(1, 1, 1),
  });

  page.drawText("DATE: 2026-10-01", {
    x: width - 220,
    y: height - 75,
    size: 10,
    font: fontRegular,
    color: rgb(0.8, 0.8, 0.8),
  });

  // Bill To Box
  let y = height - 140;
  page.drawText("CLIENT / BILL TO:", { x: 40, y, size: 10, font: fontBold, color: rgb(0.4, 0.4, 0.4) });
  y -= 18;
  page.drawText("GLOBAL ENTERPRISE HOLDINGS (M) SDN BHD", { x: 40, y, size: 11, font: fontBold, color: rgb(0.1, 0.1, 0.1) });
  y -= 15;
  page.drawText("Level 28, Menara Pavilion, Jalan Bukit Bintang, 55100 Kuala Lumpur", { x: 40, y, size: 9, font: fontRegular, color: rgb(0.3, 0.3, 0.3) });
  y -= 14;
  page.drawText("SST ID: W10-1808-32000000 | Contact: billing@globalent.com.my", { x: 40, y, size: 9, font: fontRegular, color: rgb(0.3, 0.3, 0.3) });

  // Table Header
  y -= 35;
  page.drawRectangle({
    x: 40,
    y: y - 8,
    width: width - 80,
    height: 26,
    color: rgb(0.94, 0.96, 0.98),
  });

  page.drawText("ITEM DESCRIPTION", { x: 50, y, size: 10, font: fontBold, color: rgb(0.2, 0.2, 0.3) });
  page.drawText("QTY", { x: 340, y, size: 10, font: fontBold, color: rgb(0.2, 0.2, 0.3) });
  page.drawText("UNIT PRICE (MYR)", { x: 390, y, size: 10, font: fontBold, color: rgb(0.2, 0.2, 0.3) });
  page.drawText("AMOUNT (MYR)", { x: 495, y, size: 10, font: fontBold, color: rgb(0.2, 0.2, 0.3) });

  // Table Rows
  const items = [
    { desc: "DocuMorph AI Enterprise License (Annual)", qty: "1", price: "2,400.00", total: "2,400.00" },
    { desc: "AutoCount & SQL Accounting API Direct Integration", qty: "1", price: "800.00", total: "800.00" },
    { desc: "WhatsApp Business Cloud Automation Setup", qty: "1", price: "500.00", total: "500.00" },
  ];

  y -= 25;
  for (const item of items) {
    page.drawText(item.desc, { x: 50, y, size: 9, font: fontRegular, color: rgb(0.1, 0.1, 0.1) });
    page.drawText(item.qty, { x: 348, y, size: 9, font: fontRegular, color: rgb(0.2, 0.2, 0.2) });
    page.drawText(item.price, { x: 410, y, size: 9, font: fontRegular, color: rgb(0.2, 0.2, 0.2) });
    page.drawText(item.total, { x: 505, y, size: 9, font: fontBold, color: rgb(0.1, 0.1, 0.1) });
    y -= 22;
  }

  // Totals Box
  y -= 15;
  page.drawLine({
    start: { x: 340, y: y + 10 },
    end: { x: width - 40, y: y + 10 },
    thickness: 1,
    color: rgb(0.8, 0.8, 0.8),
  });

  page.drawText("Subtotal:", { x: 370, y, size: 10, font: fontRegular, color: rgb(0.3, 0.3, 0.3) });
  page.drawText("MYR 3,700.00", { x: 480, y, size: 10, font: fontRegular, color: rgb(0.2, 0.2, 0.2) });
  y -= 18;
  page.drawText("SST (8%):", { x: 370, y, size: 10, font: fontRegular, color: rgb(0.3, 0.3, 0.3) });
  page.drawText("MYR 296.00", { x: 480, y, size: 10, font: fontRegular, color: rgb(0.2, 0.2, 0.2) });
  y -= 22;
  page.drawRectangle({
    x: 350,
    y: y - 8,
    width: width - 390,
    height: 28,
    color: rgb(0.06, 0.09, 0.16),
  });
  page.drawText("TOTAL PAYABLE:", { x: 365, y, size: 11, font: fontBold, color: rgb(1, 1, 1) });
  page.drawText("MYR 3,996.00", { x: 475, y, size: 11, font: fontBold, color: rgb(0.32, 0.73, 0.54) });

  // Sign & Stamp placeholders
  y -= 90;
  page.drawText("ISSUED & VERIFIED BY:", { x: 60, y, size: 9, font: fontBold, color: rgb(0.4, 0.4, 0.4) });
  page.drawText("CUSTOMER ACCEPTANCE / SIGNATURE:", { x: 320, y, size: 9, font: fontBold, color: rgb(0.4, 0.4, 0.4) });

  y -= 50;
  page.drawLine({ start: { x: 60, y }, end: { x: 230, y }, thickness: 1, color: rgb(0.7, 0.7, 0.7) });
  page.drawLine({ start: { x: 320, y }, end: { x: 490, y }, thickness: 1, color: rgb(0.7, 0.7, 0.7) });

  y -= 14;
  page.drawText("Authorized Signatory & Stamp", { x: 60, y, size: 8, font: fontRegular, color: rgb(0.5, 0.5, 0.5) });
  page.drawText("Authorized Signature & Date", { x: 320, y, size: 8, font: fontRegular, color: rgb(0.5, 0.5, 0.5) });

  // Footer
  page.drawText("DocuMorph PDF Pro Studio · 100% Free · Client-Side Private Document Processing", {
    x: 120,
    y: 25,
    size: 8,
    font: fontRegular,
    color: rgb(0.6, 0.6, 0.6),
  });

  return await doc.save();
}
