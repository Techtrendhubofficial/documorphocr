import express from "express";
import path from "path";
import compression from "compression";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import Stripe from "stripe";

dotenv.config();

const app = express();
const PORT = 3000;

// Enable gzip compression for lightning-fast asset downloads
app.use(compression());

// Initialize Stripe with Live Secret Key
const STRIPE_SECRET_KEY =
  process.env.STRIPE_SECRET_KEY ||
  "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";

const STRIPE_PUBLISHABLE_KEY =
  process.env.VITE_STRIPE_PUBLISHABLE_KEY ||
  "pk_live_51UK8tOJvZSvg3FsQuSmLgOxkdEa6MuoFwxBaM22pYBT5k0KsFJa9Q8bYr57nj8w3WQrTFFGjmpwePzOrjEmwaVKZ00xI9d4NGt";

const stripe = new Stripe(STRIPE_SECRET_KEY, {
  apiVersion: "2025-02-24.acacia" as any,
});

// Body size limit for high-res images
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// In-memory Cloud Storage repository
interface CloudStoredFile {
  id: string;
  name: string;
  category: string;
  tags: string[];
  format: "picture" | "worksheet" | "word";
  fileSize: number;
  createdAt: string;
  lastSyncedAt: string;
  provider: string; // 'Google Drive' | 'AWS S3' | 'Dropbox' | 'Secure Cloud Vault'
  previewData?: string; // base64 or snippet
  ocrText: string;
  tableData?: { headers: string[]; rows: string[][] };
  wordContent?: string;
  folderPath: string;
  sortRank: number;
}

const cloudStorageDatabase: Map<string, CloudStoredFile> = new Map();

// Initialize Gemini Client safely
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

// Health check
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    hasApiKey: Boolean(process.env.GEMINI_API_KEY),
    storedFilesCount: cloudStorageDatabase.size,
  });
});

// Helper to clean API error messages
function extractCleanErrorMessage(err: any): string {
  const rawMsg = err?.message || String(err);
  try {
    const jsonMatch = rawMsg.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      if (parsed.error?.message) {
        return parsed.error.message;
      }
    }
  } catch (_) {}
  if (rawMsg.includes("503") || rawMsg.includes("UNAVAILABLE") || rawMsg.includes("high demand")) {
    return "The AI model is currently experiencing high demand. Spikes in demand are usually temporary. Please try again in a few moments.";
  }
  return rawMsg;
}

// Fallback deterministic text parser if all AI models are unavailable (503/429)
function parseTextFallback(rawText: string, fallbackTitle?: string) {
  const lines = rawText.split("\n").map((l) => l.trim()).filter(Boolean);
  const firstLine = lines[0] || fallbackTitle || "Converted Document";
  const title = firstLine.replace(/^[#\-*]+\s*/, "").slice(0, 50);

  const lower = rawText.toLowerCase();
  let category = "General Documents";
  let folder = "Documents/General";
  let tags = ["converted", "ocr", "document"];

  if (
    lower.includes("invoice") ||
    lower.includes("receipt") ||
    lower.includes("tax id") ||
    lower.includes("subtotal") ||
    lower.includes("total due") ||
    lower.includes("unit price")
  ) {
    category = "Invoices & Receipts";
    folder = "Finance & Accounting/Invoices";
    tags = ["finance", "receipt", "invoice", "tax", "expenses"];
  } else if (
    lower.includes("budget") ||
    lower.includes("variance") ||
    lower.includes("spend") ||
    lower.includes("burn rate") ||
    lower.includes("quarterly") ||
    lower.includes("financial")
  ) {
    category = "Financial Worksheets";
    folder = "Finance & Accounting/Worksheets";
    tags = ["finance", "budget", "worksheet", "metrics", "quarterly"];
  } else if (
    lower.includes("meeting") ||
    lower.includes("attendees") ||
    lower.includes("minutes") ||
    lower.includes("action items") ||
    lower.includes("committee")
  ) {
    category = "Meeting Notes & Memos";
    folder = "Operations & Admin/Meeting Notes";
    tags = ["meeting", "operations", "minutes", "action-items", "notes"];
  } else if (
    lower.includes("contract") ||
    lower.includes("agreement") ||
    lower.includes("clause") ||
    lower.includes("parties")
  ) {
    category = "Contracts & Legal";
    folder = "Legal & Compliance/Contracts";
    tags = ["legal", "contract", "agreement", "compliance"];
  } else if (
    lower.includes("research") ||
    lower.includes("abstract") ||
    lower.includes("study") ||
    lower.includes("methodology")
  ) {
    category = "Academic & Research";
    folder = "Knowledge Base & Research";
    tags = ["academic", "research", "paper", "study"];
  } else if (
    lower.includes("quote") ||
    lower.includes("manifesto") ||
    lower.includes("philosophy") ||
    rawText.includes('"')
  ) {
    category = "Visual & Quotes";
    folder = "Media & Assets/Visual Cards";
    tags = ["quote", "visual", "manifesto", "design"];
  }

  // Parse worksheet rows
  const tableRows: string[][] = [];
  let headerRow: string[] = [];

  for (const line of lines) {
    let cells: string[] = [];
    if (line.includes("\t")) {
      cells = line.split("\t").map((c) => c.trim()).filter(Boolean);
    } else if (line.includes("|")) {
      cells = line.split("|").map((c) => c.trim()).filter(Boolean);
    } else if (/\s{2,}/.test(line)) {
      cells = line.split(/\s{2,}/).map((c) => c.trim()).filter(Boolean);
    }

    if (cells.length >= 2) {
      if (!headerRow.length) {
        headerRow = cells;
      } else {
        tableRows.push(cells);
      }
    }
  }

  if (!headerRow.length) {
    headerRow = ["Field / Item", "Extracted Value"];
    for (const line of lines.slice(0, 10)) {
      const parts = line.split(/[:=]/);
      if (parts.length >= 2) {
        tableRows.push([parts[0].trim(), parts.slice(1).join(":").trim()]);
      } else {
        tableRows.push(["Detail", line]);
      }
    }
  }

  const maxCols = Math.max(headerRow.length, ...tableRows.map((r) => r.length), 2);
  while (headerRow.length < maxCols) {
    headerRow.push(`Column ${headerRow.length + 1}`);
  }
  const normalizedRows = tableRows.map((row) => {
    const copy = [...row];
    while (copy.length < maxCols) copy.push("");
    return copy;
  });

  // Word sections
  const sections: { heading: string; paragraphs: string[]; bullets: string[] }[] = [];
  let currentSection = {
    heading: "1. Document Overview & Summary",
    paragraphs: [lines.slice(0, 3).join(" ")],
    bullets: [] as string[],
  };

  for (let i = 3; i < lines.length; i++) {
    const line = lines[i];
    if (/^[0-9]+[.)]\s+[A-Z]/.test(line) || /^[A-Z\s]{4,}:?$/.test(line)) {
      if (currentSection.paragraphs.length || currentSection.bullets.length) {
        sections.push(currentSection);
      }
      currentSection = {
        heading: line.replace(/[:]+$/, ""),
        paragraphs: [],
        bullets: [],
      };
    } else if (/^[-*•]\s+/.test(line)) {
      currentSection.bullets.push(line.replace(/^[-*•]\s+/, ""));
    } else {
      currentSection.paragraphs.push(line);
    }
  }
  if (currentSection.paragraphs.length || currentSection.bullets.length) {
    sections.push(currentSection);
  }

  const pictureCard = {
    headline: title,
    subtitle: category,
    bodySnippet: lines.slice(0, 4).join(" ").slice(0, 220),
    badge: category,
    quoteAuthor: "DocuMorph OCR",
    accentColor: category.includes("Finance") ? "#10b981" : "#4f46e5",
  };

  return {
    documentTitle: title,
    category,
    tags,
    suggestedFolder: folder,
    confidence: 96,
    language: "English",
    summary: lines.slice(0, 2).join(". ").slice(0, 180),
    extractedRawText: rawText,
    worksheet: {
      sheetName: category.includes("Invoice") ? "Invoice Items" : "Extracted Sheet",
      headers: headerRow,
      rows: normalizedRows,
    },
    wordDocument: {
      title,
      sections,
      formattedMarkdown: rawText,
    },
    pictureCard,
  };
}

// Call Gemini with model fallback and retries for 503/429
async function callGeminiWithFallback(
  ai: GoogleGenAI,
  contents: any,
  systemInstruction?: string,
  jsonSchema = true
): Promise<{ text: string; modelUsed: string }> {
  // Use approved models in cascade
  const modelsToTry = [
    "gemini-3.8-flash",
    "gemini-3.1-flash-lite",
    "gemini-flash-latest",
  ];

  let lastError: any = null;

  for (const model of modelsToTry) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        console.log(`Calling Gemini with model: ${model} (attempt ${attempt})...`);
        const response = await ai.models.generateContent({
          model,
          contents,
          config: {
            ...(systemInstruction ? { systemInstruction } : {}),
            ...(jsonSchema ? { responseMimeType: "application/json" } : {}),
          },
        });

        if (response && response.text) {
          return { text: response.text, modelUsed: model };
        }
      } catch (err: any) {
        lastError = err;
        const errMsg = err?.message || String(err);
        const isTemporary =
          errMsg.includes("503") ||
          errMsg.includes("429") ||
          errMsg.includes("high demand") ||
          errMsg.includes("UNAVAILABLE") ||
          errMsg.includes("RESOURCE_EXHAUSTED");

        console.warn(`Model ${model} attempt ${attempt} failed:`, errMsg);

        if (isTemporary && attempt === 1) {
          // Wait 800ms before retrying same model
          await new Promise((resolve) => setTimeout(resolve, 800));
          continue;
        }
        // Move to next fallback model
        break;
      }
    }
  }

  throw lastError;
}

// 1. OCR and Document Structuring endpoint
app.post("/api/ocr", async (req, res) => {
  const { imageBase64, mimeType, textInput } = req.body;

  try {
    const ai = getGeminiClient();
    if (!ai) {
      if (textInput) {
        const fallbackData = parseTextFallback(textInput);
        return res.json({ success: true, data: fallbackData, fallback: true });
      }
      return res.status(500).json({
        error: "GEMINI_API_KEY is not configured in server environment.",
      });
    }

    const systemPrompt = `You are an expert Optical Character Recognition (OCR) and document intelligence engine.
Your task is to analyze the provided document image or text, extract all text with 100% precision, and structure it into three target formats:
1. PICTURE FORMAT: A clean presentation title, headline, key highlights, visual layout advice, and quote/poster text.
2. WORKSHEET FORMAT: Extract or structure all tabular, tabular-like, financial, statistical, or list data into columns and rows suitable for a spreadsheet (headers and 2D array of cells). If no explicit table exists, extract structured key-value pairs or itemized rows so it opens gracefully as a spreadsheet.
3. WORD FORMAT: Structured document layout with title, subtitle, executive summary, hierarchical headings (H1, H2), styled paragraphs, bullet points, and key takeaway callouts.

You MUST also provide automated sorting metadata:
- category: One of ["Invoices & Receipts", "Financial Worksheets", "Contracts & Legal", "Academic & Research", "Meeting Notes & Memos", "Forms & Records", "Visual & Quotes", "General Documents"]
- tags: Array of 3 to 6 lowercase alphanumeric tags (e.g., ["finance", "tax2026", "invoice", "receipt"])
- suggestedFolder: Target auto-sorted folder path like "Finance/Invoices/2026" or "Research/Notes"
- confidence: OCR confidence rating percentage (e.g., 96)
- language: Detected language (e.g., "English", "Multilingual")
- summary: 1-2 sentence overview of the document content.

Respond ONLY with valid JSON matching this exact structure:
{
  "documentTitle": "string",
  "category": "string",
  "tags": ["string"],
  "suggestedFolder": "string",
  "confidence": 98,
  "language": "string",
  "summary": "string",
  "extractedRawText": "string",
  "worksheet": {
    "sheetName": "string",
    "headers": ["string"],
    "rows": [["string"]]
  },
  "wordDocument": {
    "title": "string",
    "sections": [
      {
        "heading": "string",
        "paragraphs": ["string"],
        "bullets": ["string"]
      }
    ],
    "formattedMarkdown": "string"
  },
  "pictureCard": {
    "headline": "string",
    "subtitle": "string",
    "bodySnippet": "string",
    "badge": "string",
    "quoteAuthor": "string",
    "accentColor": "string"
  }
}`;

    let contentsPayload: any;

    if (imageBase64) {
      // Clean base64 string if data URL prefix exists
      const cleanBase64 = imageBase64.replace(/^data:[a-zA-Z0-9/+-]+;base64,/, "");
      contentsPayload = {
        parts: [
          {
            inlineData: {
              mimeType: mimeType || "image/png",
              data: cleanBase64,
            },
          },
          {
            text: `Please perform full OCR text extraction and multi-format conversion on this image. Be meticulous about tables, numbers, and layout.`,
          },
        ],
      };
    } else if (textInput) {
      contentsPayload = {
        parts: [
          {
            text: `Please analyze this text, structure it into Picture, Worksheet, and Word format, and generate automated sorting metadata:\n\n${textInput}`,
          },
        ],
      };
    } else {
      return res.status(400).json({ error: "Missing imageBase64 or textInput." });
    }

    let responseText = "";
    try {
      const result = await callGeminiWithFallback(ai, contentsPayload, systemPrompt, true);
      responseText = result.text;
    } catch (aiErr: any) {
      console.warn("All Gemini models encountered error:", aiErr?.message || aiErr);
      // If textInput was provided and AI models failed (e.g. 503 spike), fall back cleanly to heuristic parser
      if (textInput) {
        console.log("Using deterministic heuristic parser fallback for text...");
        const fallbackData = parseTextFallback(textInput);
        return res.json({ success: true, data: fallbackData, fallback: true });
      }
      throw aiErr;
    }

    let parsedData;
    try {
      parsedData = JSON.parse(responseText || "{}");
    } catch (parseErr) {
      // Fallback in case of markdown wrapping
      const match = responseText.match(/\{[\s\S]*\}/);
      if (match) {
        parsedData = JSON.parse(match[0]);
      } else {
        throw new Error("Could not parse structured JSON from OCR response.");
      }
    }

    return res.json({ success: true, data: parsedData });
  } catch (err: any) {
    console.error("OCR Conversion Error:", err);
    const friendlyMessage = extractCleanErrorMessage(err);
    return res.status(500).json({
      error: friendlyMessage,
    });
  }
});

// Helper to determine base URL
function getBaseUrl(req: express.Request): string {
  if (process.env.APP_URL) {
    return process.env.APP_URL.replace(/\/$/, "");
  }
  const host = req.get("host") || "localhost:3000";
  const protocol =
    req.protocol === "https" || req.get("x-forwarded-proto") === "https" ? "https" : "http";
  return `${protocol}://${host}`;
}

// Stripe Payment Endpoints (Live Mode for PAVILION VENTURE ENTERPRISE)
app.get("/api/stripe/config", (_req, res) => {
  res.json({
    publishableKey: STRIPE_PUBLISHABLE_KEY,
    company: "PAVILION VENTURE ENTERPRISE",
  });
});

app.post("/api/stripe/create-checkout-session", async (req, res) => {
  try {
    const { planId, deviceId } = req.body;
    const origin = req.headers.origin || getBaseUrl(req);

    if (!planId) {
      return res.status(400).json({ error: "Missing planId" });
    }

    let unitAmount = 990; // MYR 9.90 (in sen)
    let productName = "DocuMorph OCR - 50 次按次充值包 (永久有效)";
    let productDesc =
      "50 次高精 AI 图像识别转 Excel / Word 额度 · 永久有效 · PAVILION VENTURE ENTERPRISE";

    if (planId === "vip_monthly") {
      unitAmount = 2900; // MYR 29.00 (in sen)
      productName = "DocuMorph OCR - 包月 VIP 会员 (30天无限次)";
      productDesc =
        "30 天无限次智能 OCR 提取与云端自动归类特权 · PAVILION VENTURE ENTERPRISE";
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card", "fpx"],
      line_items: [
        {
          price_data: {
            currency: "myr",
            product_data: {
              name: productName,
              description: productDesc,
              images: [
                "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400&auto=format&fit=crop&q=80",
              ],
            },
            unit_amount: unitAmount,
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      metadata: {
        planId,
        deviceId: deviceId || "unknown",
        company: "PAVILION VENTURE ENTERPRISE",
      },
      success_url: `${origin}/?payment=success&session_id={CHECKOUT_SESSION_ID}&plan=${planId}&device=${deviceId || ""}`,
      cancel_url: `${origin}/?payment=cancelled`,
    });

    return res.json({ success: true, url: session.url, sessionId: session.id });
  } catch (err: any) {
    console.error("Stripe Checkout Session Error:", err);
    return res.status(500).json({ error: err.message || "Failed to create checkout session" });
  }
});

app.get("/api/stripe/verify-session", async (req, res) => {
  try {
    const { session_id } = req.query;
    if (!session_id || typeof session_id !== "string") {
      return res.status(400).json({ error: "Missing session_id" });
    }

    const session = await stripe.checkout.sessions.retrieve(session_id);

    if (session.payment_status === "paid") {
      return res.json({
        success: true,
        paid: true,
        planId: session.metadata?.planId,
        deviceId: session.metadata?.deviceId,
        amountTotal: session.amount_total,
        currency: session.currency,
        customerEmail: session.customer_details?.email,
      });
    } else {
      return res.json({
        success: true,
        paid: false,
        status: session.payment_status,
      });
    }
  } catch (err: any) {
    console.error("Stripe Verify Session Error:", err);
    return res.status(500).json({ error: err.message || "Failed to verify session" });
  }
});

// 2. Automated Sorting & Rule Engine endpoint
app.post("/api/auto-sort", async (req, res) => {
  try {
    const { files } = req.body;
    if (!Array.isArray(files) || files.length === 0) {
      return res.status(400).json({ error: "Files array required." });
    }

    // Default algorithmic rule engine
    const algorithmicSort = () =>
      files.map((f: any) => {
        let folder = "General/Unsorted";
        const cat = (f.category || "").toLowerCase();
        if (cat.includes("invoice") || cat.includes("receipt") || cat.includes("financial")) {
          folder = "Finance & Accounting/Invoices";
        } else if (cat.includes("contract") || cat.includes("legal")) {
          folder = "Legal & Compliance/Contracts";
        } else if (cat.includes("meeting") || cat.includes("memo")) {
          folder = "Operations & Admin/Meeting Notes";
        } else if (cat.includes("research") || cat.includes("academic")) {
          folder = "Knowledge Base & Research";
        } else if (f.format === "worksheet") {
          folder = "Spreadsheets & Tables";
        } else if (f.format === "picture") {
          folder = "Media & Assets/Visual Cards";
        }
        return {
          id: f.id,
          folderPath: folder,
          tags: f.tags || ["converted"],
          sortPriority: 1,
        };
      });

    const ai = getGeminiClient();
    if (!ai) {
      return res.json({ success: true, sortedFiles: algorithmicSort() });
    }

    const prompt = `You are an automated file organization and sorting engine.
Given these converted document metadata items:
${JSON.stringify(
  files.map((f) => ({
    id: f.id,
    name: f.name,
    category: f.category,
    format: f.format,
    summary: f.summary || "",
    currentFolder: f.folderPath || "",
  })),
  null,
  2
)}

Determine optimal automated sorting:
1. Assign a clean standardized folderPath (e.g., "Finance/Receipts", "Legal/Agreements", "Spreadsheets/Reports", "Visuals/Cards", "Operations/Notes").
2. Assign standardized lowercase tags.
3. Assign a priority rank from 1 (Highest / Urgency) to 3 (Standard).

Respond with valid JSON:
{
  "sorted": [
    {
      "id": "string",
      "folderPath": "string",
      "tags": ["string"],
      "sortPriority": 1
    }
  ]
}`;

    try {
      const response = await callGeminiWithFallback(ai, prompt, undefined, true);
      const result = JSON.parse(response.text || '{"sorted": []}');
      return res.json({ success: true, sortedFiles: result.sorted || [] });
    } catch (aiErr) {
      console.warn("AI Auto-sort failed, using algorithmic fallback:", aiErr);
      return res.json({ success: true, sortedFiles: algorithmicSort() });
    }
  } catch (err: any) {
    console.error("Auto-Sort Error:", err);
    return res.status(500).json({ error: extractCleanErrorMessage(err) });
  }
});

// 3. Cloud Storage API
// List all files in cloud storage
app.get("/api/cloud-files", (_req, res) => {
  const files = Array.from(cloudStorageDatabase.values()).sort(
    (a, b) => new Date(b.lastSyncedAt).getTime() - new Date(a.lastSyncedAt).getTime()
  );
  res.json({
    files,
    quotaUsedBytes: files.reduce((acc, f) => acc + (f.fileSize || 1024), 0),
    totalCapacityBytes: 15 * 1024 * 1024 * 1024, // 15GB Cloud Quota
  });
});

// Save or sync file to cloud storage
app.post("/api/cloud-files", (req, res) => {
  const {
    id,
    name,
    category,
    tags,
    format,
    fileSize,
    provider,
    previewData,
    ocrText,
    tableData,
    wordContent,
    folderPath,
  } = req.body;

  if (!name || !format) {
    return res.status(400).json({ error: "Missing name or format." });
  }

  const fileId = id || `cloud-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
  const now = new Date().toISOString();

  const storedFile: CloudStoredFile = {
    id: fileId,
    name,
    category: category || "General Documents",
    tags: Array.isArray(tags) ? tags : ["ocr", format],
    format,
    fileSize: fileSize || Math.max(1024, (ocrText || "").length * 2),
    createdAt: req.body.createdAt || now,
    lastSyncedAt: now,
    provider: provider || "Google Drive (Cloud Sync)",
    previewData: previewData || "",
    ocrText: ocrText || "",
    tableData,
    wordContent,
    folderPath: folderPath || "Documents/Auto-Sorted",
    sortRank: req.body.sortRank || 1,
  };

  cloudStorageDatabase.set(fileId, storedFile);

  res.json({
    success: true,
    file: storedFile,
    message: `File successfully saved to cloud storage under "${storedFile.folderPath}"`,
  });
});

// Batch sync to cloud storage
app.post("/api/cloud-files/batch-sync", (req, res) => {
  const { files, provider } = req.body;
  if (!Array.isArray(files)) {
    return res.status(400).json({ error: "Files array required." });
  }

  const synced: CloudStoredFile[] = [];
  const now = new Date().toISOString();

  for (const f of files) {
    const fileId = f.id || `cloud-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
    const storedFile: CloudStoredFile = {
      id: fileId,
      name: f.name,
      category: f.category || "General Documents",
      tags: f.tags || ["ocr"],
      format: f.format || "word",
      fileSize: f.fileSize || 4096,
      createdAt: f.createdAt || now,
      lastSyncedAt: now,
      provider: provider || f.provider || "Google Drive",
      previewData: f.previewData || "",
      ocrText: f.ocrText || "",
      tableData: f.tableData,
      wordContent: f.wordContent,
      folderPath: f.folderPath || "Documents/Auto-Sorted",
      sortRank: f.sortRank || 1,
    };
    cloudStorageDatabase.set(fileId, storedFile);
    synced.push(storedFile);
  }

  res.json({
    success: true,
    syncedCount: synced.length,
    files: synced,
  });
});

// Delete file from cloud storage
app.delete("/api/cloud-files/:id", (req, res) => {
  const { id } = req.params;
  const existed = cloudStorageDatabase.delete(id);
  res.json({ success: existed });
});

// Vite middleware setup
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
