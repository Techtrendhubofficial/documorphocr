import type { OcrResult, PageImage, PageOcrResult, WorksheetData } from "../types";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function ocrOnce(page: PageImage): Promise<PageOcrResult> {
  const res = await fetch("/api/ocr", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ imageBase64: page.base64, mimeType: page.mimeType }),
  });

  if (!res.ok) {
    let detail = `OCR failed (HTTP ${res.status})`;
    try {
      const body = await res.json();
      if (body?.error) detail = String(body.error);
    } catch {
      /* keep the status line */
    }
    throw new Error(detail);
  }

  const body = await res.json();
  const d = body?.data ?? {};
  return {
    page: 0,
    title: d.documentTitle || "",
    rawText: d.extractedRawText || "",
    worksheet: normalizeSheet(d.worksheet),
    wordDocument: {
      title: d.wordDocument?.title || d.documentTitle || "",
      sections: Array.isArray(d.wordDocument?.sections) ? d.wordDocument.sections : [],
    },
  };
}

export function normalizeSheet(input: any): WorksheetData {
  const headers = Array.isArray(input?.headers)
    ? input.headers.map((h: any) => String(h ?? ""))
    : [];
  const rows = Array.isArray(input?.rows)
    ? input.rows.map((r: any) =>
        Array.isArray(r) ? headers.map((_: string, i: number) => String(r[i] ?? "")) : []
      )
    : [];
  return {
    sheetName: input?.sheetName || "Sheet1",
    headers: headers.length ? headers : ["Column 1", "Column 2"],
    rows,
  };
}

/** OCR a single page with two retries — transient 503s are common on the free tier. */
export async function ocrPage(page: PageImage): Promise<PageOcrResult> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      return await ocrOnce(page);
    } catch (err) {
      lastError = err;
      if (attempt < 3) await sleep(700 * attempt);
    }
  }
  throw lastError instanceof Error ? lastError : new Error("OCR failed");
}

/**
 * Merge per-page tables into one sheet.
 * Pages that share the same header row (the common case for a 20-page invoice
 * run) are appended. Pages with a different header start a new block that is
 * clearly labelled, so nothing is silently dropped — this was the cause of the
 * "only some pages came back" complaint.
 */
function mergeSheets(pages: PageOcrResult[]): WorksheetData {
  const usable = pages.filter((p) => p.worksheet.headers.length > 0);
  if (usable.length === 0) return normalizeSheet(null);

  const master = usable[0].worksheet;
  const headersOf = (s: WorksheetData) =>
    s.headers.map((h) => h.trim().toLowerCase()).join("|");
  const rows: string[][] = [];

  for (const page of usable) {
    if (headersOf(page.worksheet) === headersOf(master)) {
      rows.push(...page.worksheet.rows);
      continue;
    }
    // Different layout: keep the page's own header as a labelled block.
    const label = page.title?.trim() || `Page ${page.page}`;
    rows.push([`── ${label} ──`, ...Array(Math.max(0, master.headers.length - 1)).fill("")]);
    rows.push(page.worksheet.headers.slice(0, master.headers.length));
    for (const r of page.worksheet.rows) {
      rows.push(master.headers.map((_, i) => r[i] ?? ""));
    }
  }

  return {
    sheetName: master.sheetName || "All Pages",
    headers: master.headers,
    rows,
  };
}

export async function runOcr(
  images: PageImage[],
  fileName: string,
  onProgress: (done: number, total: number) => void
): Promise<OcrResult> {
  const results: PageOcrResult[] = [];
  const failedPages: number[] = [];

  for (let i = 0; i < images.length; i++) {
    try {
      const r = await ocrPage(images[i]);
      r.page = i + 1;
      results.push(r);
    } catch (err) {
      failedPages.push(i + 1);
    }
    onProgress(i + 1, images.length);
  }

  if (results.length === 0) {
    throw new Error(
      failedPages.length
        ? `All ${failedPages.length} page(s) failed. Check your GEMINI_API_KEY and try again.`
        : "OCR returned no pages."
    );
  }

  const merged = mergeSheets(results);

  const sections = results.flatMap((r) =>
    (r.wordDocument.sections || []).map((s) => ({
      heading: results.length > 1 ? `${s.heading} (page ${r.page})` : s.heading,
      paragraphs: s.paragraphs || [],
      bullets: s.bullets || [],
    }))
  );

  return {
    title: results[0].title || fileName.replace(/\.[^.]+$/, ""),
    fileName,
    language: "auto",
    confidence: Math.round((results.length / images.length) * 100),
    pageCount: images.length,
    rawText: results.map((r) => r.rawText).filter(Boolean).join("\n\n"),
    worksheet: merged,
    wordDocument: {
      title: results[0].wordDocument.title || results[0].title || fileName,
      sections,
    },
    failedPages,
  };
}
