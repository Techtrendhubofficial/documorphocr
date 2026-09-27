import { PictureCardData, PictureCardStyle } from "../types";

export function renderPictureToCanvas(
  canvas: HTMLCanvasElement,
  data: PictureCardData,
  style: PictureCardStyle
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Determine aspect ratio dimensions
  let width = 1200;
  let height = 1200;

  if (style.aspectRatio === "4:5") {
    width = 1080;
    height = 1350;
  } else if (style.aspectRatio === "16:9") {
    width = 1920;
    height = 1080;
  } else if (style.aspectRatio === "9:16") {
    width = 1080;
    height = 1920;
  }

  canvas.width = width;
  canvas.height = height;

  // Background styling based on template
  if (style.template === "slate") {
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, "#0f172a");
    gradient.addColorStop(1, "#1e293b");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // Subtle grid lines
    ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  } else if (style.template === "warm") {
    ctx.fillStyle = "#faf5ee";
    ctx.fillRect(0, 0, width, height);
    // Warm border
    ctx.strokeStyle = "#e5ded3";
    ctx.lineWidth = 24;
    ctx.strokeRect(30, 30, width - 60, height - 60);
  } else if (style.template === "receipt") {
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, width, height);
    // Receipt dashed border
    ctx.setLineDash([12, 10]);
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 4;
    ctx.strokeRect(40, 40, width - 80, height - 80);
    ctx.setLineDash([]);
  } else if (style.template === "vibrant") {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, "#4f46e5");
    grad.addColorStop(0.5, "#7c3aed");
    grad.addColorStop(1, "#2563eb");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  } else if (style.template === "notion") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    // Clean minimal frame
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 4;
    ctx.strokeRect(40, 40, width - 80, height - 80);
  } else {
    // Editorial default
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 8;
    ctx.strokeRect(36, 36, width - 72, height - 72);
  }

  // Draw Card Container
  const pad = 100;
  let currentY = pad + 40;

  const isDark = style.template === "slate" || style.template === "vibrant";
  const primaryText = isDark ? "#ffffff" : "#0f172a";
  const secondaryText = isDark ? "rgba(255,255,255,0.75)" : "#475569";
  const accentColor = style.customColor || (isDark ? "#38bdf8" : "#2563eb");

  // Badge pill
  if (data.badge) {
    ctx.font = "600 24px sans-serif";
    const badgeText = data.badge.toUpperCase();
    const badgeWidth = ctx.measureText(badgeText).width + 36;
    const badgeHeight = 44;

    ctx.fillStyle = isDark ? "rgba(255,255,255,0.15)" : "#e2e8f0";
    ctx.beginPath();
    ctx.roundRect(pad, currentY, badgeWidth, badgeHeight, 22);
    ctx.fill();

    ctx.fillStyle = isDark ? "#ffffff" : "#1e293b";
    ctx.fillText(badgeText, pad + 18, currentY + 30);
    currentY += 80;
  }

  // Headline
  ctx.fillStyle = primaryText;
  const headlineFont =
    style.template === "editorial"
      ? "700 52px serif"
      : style.template === "receipt"
      ? "700 48px monospace"
      : "700 52px sans-serif";
  ctx.font = headlineFont;

  const maxLineWidth = width - pad * 2;
  const headlineLines = wrapText(ctx, data.headline || "Extracted OCR Document", maxLineWidth);
  for (const line of headlineLines) {
    ctx.fillText(line, pad, currentY);
    currentY += 64;
  }

  currentY += 20;

  // Subtitle
  if (data.subtitle) {
    ctx.fillStyle = accentColor;
    ctx.font = "600 28px sans-serif";
    const subLines = wrapText(ctx, data.subtitle, maxLineWidth);
    for (const line of subLines) {
      ctx.fillText(line, pad, currentY);
      currentY += 40;
    }
    currentY += 24;
  }

  // Divider Line
  ctx.strokeStyle = isDark ? "rgba(255,255,255,0.2)" : "#cbd5e1";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad, currentY);
  ctx.lineTo(width - pad, currentY);
  ctx.stroke();
  currentY += 50;

  // Body Snippet / Main Extract
  ctx.fillStyle = secondaryText;
  const bodyFont =
    style.template === "receipt"
      ? "400 30px monospace"
      : style.template === "editorial"
      ? "400 32px serif"
      : "400 32px sans-serif";
  ctx.font = bodyFont;

  const bodySnippet = data.bodySnippet || "";
  const bodyLines = wrapText(ctx, bodySnippet, maxLineWidth);
  // Cap lines to prevent overflow
  const maxLines = Math.floor((height - currentY - 180) / 46);
  const visibleLines = bodyLines.slice(0, Math.max(3, maxLines));

  for (const line of visibleLines) {
    ctx.fillText(line, pad, currentY);
    currentY += 46;
  }

  if (bodyLines.length > visibleLines.length) {
    ctx.fillText("...", pad, currentY);
    currentY += 46;
  }

  // Quote Author or Footer
  if (data.quoteAuthor) {
    currentY += 30;
    ctx.fillStyle = primaryText;
    ctx.font = "600 28px sans-serif";
    ctx.fillText(`— ${data.quoteAuthor}`, pad, currentY);
  }

  // Watermark / Brand stamp
  if (style.showWatermark) {
    const bottomY = height - 60;
    ctx.fillStyle = isDark ? "rgba(255,255,255,0.4)" : "#94a3b8";
    ctx.font = "500 22px sans-serif";
    ctx.fillText(style.watermarkText || "DocuMorph OCR Converter", pad, bottomY);

    const dateStr = new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    const dateWidth = ctx.measureText(dateStr).width;
    ctx.fillText(dateStr, width - pad - dateWidth, bottomY);
  }
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let currentLine = "";

  for (let i = 0; i < words.length; i++) {
    const testLine = currentLine ? `${currentLine} ${words[i]}` : words[i];
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = words[i];
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) {
    lines.push(currentLine);
  }
  return lines;
}

export function downloadCanvasAsImage(canvas: HTMLCanvasElement, filename = "ocr-picture-card.png") {
  const dataUrl = canvas.toDataURL("image/png");
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
