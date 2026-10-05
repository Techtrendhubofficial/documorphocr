import express from "express";
import path from "path";
import fs from "fs";
import compression from "compression";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import Stripe from "stripe";
import {
  getWhatsAppConfig,
  updateWhatsAppConfig,
  getWhatsAppLogs,
  getWhatsAppStats,
  getGeneratedFile,
  sendWhatsAppMessage,
  sendWhatsAppDocument,
  generateReceiptExcel,
  generateAiSalesReply,
  processWhatsAppReceiptImage,
  deliverWhatsAppLicenseOnPayment,
  handleWhatsAppWebhookEvent,
  formatPhoneNumber,
} from "./whatsappEngine.ts";

dotenv.config();

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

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

    let unitAmount = 4900; // Default: RM 49.00 (in sen)
    let productName = "DocuMorph OCR - 入门版 Starter Plan (100张收据 一次性付款)";
    let productDesc =
      "适合Freelancer & 小型SME · 100张收据/月 · 一次性付款无自动扣费 · PAVILION VENTURE ENTERPRISE";

    if (planId === "pro" || planId === "vip_monthly") {
      unitAmount = 19900; // RM 199.00 (in sen)
      productName = "DocuMorph OCR - 专业版 Pro Plan (30天无限量 最热门)";
      productDesc =
        "适合收据多的SME & 会计师 · 30天无限张收据 · 99%准确率 · 兼容AutoCount/SQL · PAVILION VENTURE ENTERPRISE";
    } else if (planId === "enterprise") {
      unitAmount = 59900; // RM 599.00 (in sen)
      productName = "DocuMorph OCR - 企业版 Enterprise Plan (团队旗舰定制)";
      productDesc =
        "适合大公司团队与会计所 · 5000+张收据 · API对接+会计软件格式深度定制+24h VIP客服 · PAVILION VENTURE ENTERPRISE";
    } else if (planId === "starter" || planId === "pack_50") {
      unitAmount = 4900; // RM 49.00 (in sen)
      productName = "DocuMorph OCR - 入门版 Starter Plan (100张收据 一次性付款)";
      productDesc =
        "适合Freelancer & 小型SME · 100张收据/月 · 绝无自动续费扣款 · PAVILION VENTURE ENTERPRISE";
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card", "fpx", "grabpay"],
      phone_number_collection: {
        enabled: true,
      },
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
    const sessionId = (req.query.session_id || req.query.sessionId) as string;
    if (!sessionId || typeof sessionId !== "string") {
      return res.status(400).json({ error: "Missing session_id" });
    }
    const session_id = sessionId;

    const session = await stripe.checkout.sessions.retrieve(session_id);

    if (session.payment_status === "paid") {
      const customerPhone = session.customer_details?.phone || session.metadata?.customerPhone;
      const customerName = session.customer_details?.name || session.metadata?.customerName || "贵宾客户";
      let licenseCode = "";
      let whatsAppDelivered = false;

      if (customerPhone) {
        const prefix = session.metadata?.planId === "enterprise" ? "DOCU-ENT" : "DOCU-PRO";
        licenseCode = `${prefix}-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
        try {
          await deliverWhatsAppLicenseOnPayment(
            customerPhone,
            customerName,
            session.metadata?.planId || "pro",
            licenseCode
          );
          whatsAppDelivered = true;
        } catch (waErr) {
          console.error("Auto WhatsApp delivery error:", waErr);
        }
      }

      return res.json({
        success: true,
        paid: true,
        planId: session.metadata?.planId,
        deviceId: session.metadata?.deviceId,
        amountTotal: session.amount_total,
        currency: session.currency,
        customerEmail: session.customer_details?.email,
        customerPhone,
        customerName,
        licenseCode: licenseCode || undefined,
        whatsAppDelivered,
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

// 24/7 AI Customer Support Assistant endpoint
app.post("/api/support/chat", async (req, res) => {
  try {
    const { messages } = req.body;
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Messages array is required." });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.json({
        reply: "您好！我是 DocuMorph OCR 24小时智能客服助手。欢迎咨询任何关于收据识别、AutoCount/SQL做账导出或套餐问题！",
      });
    }

    const systemPrompt = `You are the official 24/7 dedicated AI Customer Service Specialist for DocuMorph OCR (PAVILION VENTURE ENTERPRISE).
Your role: Provide instant, highly professional, polite, and practical help to users.
Knowledge Base:
1. DocuMorph OCR Features:
   - High-precision OCR receipt/invoice recognition into Excel (.xlsx), CSV, Word (.docx), and visual formats.
   - Batch uploading (drag & drop multi-file upload), auto-sorting by vendor/date/category.
2. Malaysian Accounting Software Integration (AutoCount & SQL Accounting):
   - AutoCount: On the Worksheet view, click "AutoCount 格式" to download an official standard CSV. In AutoCount Accounting, go to Tools > Import > Import Purchase / Cash Book.
   - SQL Accounting: Click "SQL Acc 格式" to download the CSV. In SQL Accounting, choose File > Import > Purchase Invoice.
   - Malaysia LHDN E-Invoice: Click "LHDN 电子发票表" to download an Excel sheet with SST (6%/8%), Subtotal, Supplier TIN/BRN, and grand totals ready for tax audit filing.
3. Pricing & Activation:
   - Free Trial: 5 free scans.
   - Starter Plan (入门版): RM 49 (100 receipts/month, one-time payment, no recurring auto-debit).
   - Pro Plan (专业版): RM 199 (30 days unlimited, 99% accuracy, most popular).
   - Enterprise Plan (企业版): RM 599 (Unlimited receipts & team, API access, accounting software auto integration, custom templates, 24/7 VIP AI support).
   - Payment: Instant Stripe checkout with FPX Malaysian Online Banking & Credit Cards.
   - Card Key Activation: If the user received an activation key, they can enter it in the upgrade window and click "立即激活代码".
4. Language & Tone:
   - Always reply in the same language the user asks in (Chinese, Malay, or English).
   - Be concise, friendly, and structured. Keep responses clean and helpful.`;

    const contentsPayload = messages.map((m) => ({
      role: m.role === "user" ? "user" : "model",
      parts: [{ text: m.content || "" }],
    }));

    const response = await callGeminiWithFallback(ai, contentsPayload, systemPrompt, false);
    const replyText = response.text || "您好！请问有什么我可以协助您的吗？";
    return res.json({ success: true, reply: replyText });
  } catch (err) {
    console.error("AI Support Chat Error:", err);
    return res.json({
      success: true,
      reply: "您好！我是 DocuMorph 24小时智能客服。请问有什么关于收据识别、Excel 导出或 AutoCount / SQL Accounting 会计对接的问题我可以为您解答吗？",
    });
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


// ==================== WHATSAPP AUTOMATION ENGINE ROUTES ====================

// 1. Meta Webhook Verification (GET /api/webhook/whatsapp)
app.get("/api/webhook/whatsapp", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];
  const config = getWhatsAppConfig();

  if (mode === "subscribe" && token === config.verifyToken) {
    console.log("Meta WhatsApp webhook challenge verified successfully!");
    res.status(200).send(challenge);
  } else {
    console.warn("Meta WhatsApp webhook verification failed. Token mismatch.");
    res.status(403).send("Forbidden");
  }
});

// 2. Meta Webhook Inbound Event Receiver (POST /api/webhook/whatsapp)
app.post("/api/webhook/whatsapp", async (req, res) => {
  // Always return 200 OK fast to Meta Graph API
  res.status(200).send("EVENT_RECEIVED");

  try {
    const baseUrl = getBaseUrl(req);
    const aiClient = getGeminiClient();
    await handleWhatsAppWebhookEvent(req.body, baseUrl, aiClient);
  } catch (err: any) {
    console.error("Error processing WhatsApp webhook event:", err);
  }
});

// 3. Status, Statistics & Activity Logs (GET /api/whatsapp/status)
app.get("/api/whatsapp/status", (req, res) => {
  const config = getWhatsAppConfig();
  const stats = getWhatsAppStats();
  const logs = getWhatsAppLogs();
  const baseUrl = getBaseUrl(req);
  res.json({
    success: true,
    config: {
      ...config,
      accessTokenMasked: config.accessToken ? config.accessToken.slice(0, 10) + "..." + config.accessToken.slice(-6) : "",
    },
    webhookUrl: `${baseUrl}/api/webhook/whatsapp`,
    stats,
    logs,
  });
});

// 4. Update WhatsApp Configuration (POST /api/whatsapp/config)
app.post("/api/whatsapp/config", (req, res) => {
  try {
    const updated = updateWhatsAppConfig(req.body);
    res.json({ success: true, config: updated });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Send Real WhatsApp Test Message (POST /api/whatsapp/test-message)
app.post("/api/whatsapp/test-message", async (req, res) => {
  const { phone, message } = req.body;
  if (!phone) {
    return res.status(400).json({ error: "Missing phone number" });
  }
  const text = message || "🤖 您好！这是来自 DocuMorph OCR（PAVILION VENTURE ENTERPRISE）的 WhatsApp 官方自动化测试消息。连接状态：100% 正常！";
  const result = await sendWhatsAppMessage(phone, text);
  res.json(result);
});

// 6. Interactive Simulator: 3 Core Workflows (POST /api/whatsapp/simulate-event)
app.post("/api/whatsapp/simulate-event", async (req, res) => {
  const { eventType, phone, customerName, planId, question, receiptVendor } = req.body;
  const targetPhone = phone || "60166787883";
  const baseUrl = getBaseUrl(req);
  const aiClient = getGeminiClient();

  // Workflow 1: 有人付款 → 自动 WhatsApp 发货
  if (eventType === "simulate_payment") {
    const prefix = planId === "enterprise" ? "DOCU-ENT" : "DOCU-PRO";
    const fakeKey = `${prefix}-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    const result = await deliverWhatsAppLicenseOnPayment(
      targetPhone,
      customerName || "Jason Ang (贵宾客户)",
      planId || "pro",
      fakeKey
    );
    return res.json({ success: true, eventType, result, licenseKey: fakeKey });
  }

  // Workflow 2: 有人丢收据来 → 自动识别回 Excel
  if (eventType === "simulate_receipt") {
    const fakeBuffer = Buffer.from("sample receipt binary image");
    const { parsedData, fileId, filename } = await processWhatsAppReceiptImage(
      fakeBuffer,
      "image/jpeg",
      "receipt.jpg",
      aiClient
    );
    if (receiptVendor) {
      parsedData.vendorName = receiptVendor;
    }
    const downloadUrl = `${baseUrl}/api/whatsapp/download/${fileId}`;
    const replySummary = `🧾 【DocuMorph 单据识别完成！】
━━━━━━━━━━━━━━━━━━━━
🏢 供应商: ${parsedData.vendorName}
📅 日期: ${parsedData.date}
🔢 单据号: ${parsedData.invoiceNo}
💰 总金额: RM ${Number(parsedData.totalAmount || 0).toFixed(2)} (含税: RM ${Number(parsedData.taxAmount || 0).toFixed(2)})
📊 建议会计科目: ${parsedData.autoCountAccountCode}
━━━━━━━━━━━━━━━━━━━━
📁 已为您自动生成符合马来西亚 AutoCount & SQL Accounting 标准凭证工作表！

📥 Excel 下载链接:
${downloadUrl}

💡 提示：在 AutoCount / SQL Accounting 中选择【Import Transactions】即可秒级完成录账！`;

    await sendWhatsAppMessage(targetPhone, replySummary);
    await sendWhatsAppDocument(targetPhone, downloadUrl, filename, `DocuMorph - ${parsedData.vendorName} 会计凭证表`);

    return res.json({
      success: true,
      eventType,
      parsedData,
      downloadUrl,
      filename,
      replySummary,
    });
  }

  // Workflow 3: 有人问问题 → AI 自动回 + 促成成交
  if (eventType === "simulate_question") {
    const q = question || "请问你们支持 AutoCount 和 SQL Accounting 导入吗？识别准确率如何？怎么买？";
    const reply = await generateAiSalesReply(q, customerName || "老板", aiClient);
    await sendWhatsAppMessage(targetPhone, reply);
    return res.json({ success: true, eventType, question: q, reply });
  }

  return res.status(400).json({ error: "Unknown eventType" });
});

// 7. Download Generated Excel (GET /api/whatsapp/download/:fileId)
app.get("/api/whatsapp/download/:fileId", (req, res) => {
  const { fileId } = req.params;
  const file = getGeneratedFile(fileId);
  if (!file) {
    return res.status(404).send("文件不存在或已过期，请重新发起识别。");
  }
  res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(file.filename)}"`);
  res.setHeader("Content-Type", file.mimeType);
  res.send(file.data);
});

// 8. Stripe Payment Success Page (GET /success & /success.html)
app.get(["/success", "/success.html"], (_req, res) => {
  const successFilePath = fs.existsSync(path.resolve(process.cwd(), "dist/success.html"))
    ? path.resolve(process.cwd(), "dist/success.html")
    : (fs.existsSync(path.resolve(process.cwd(), "public/success.html"))
        ? path.resolve(process.cwd(), "public/success.html")
        : path.resolve(process.cwd(), "success.html"));
  res.sendFile(successFilePath);
});

// Vite middleware and SPA static server setup
async function startServer() {
  const isProduction =
    process.env.NODE_ENV === "production" ||
    (fs.existsSync(path.join(process.cwd(), "dist/index.html")) && process.env.NODE_ENV !== "development");

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    app.use("*", async (req, res, next) => {
      if (req.originalUrl.startsWith("/api")) {
        return next();
      }
      try {
        const url = req.originalUrl;
        let template = fs.readFileSync(path.resolve(process.cwd(), "index.html"), "utf-8");
        template = await vite.transformIndexHtml(url, template);
        res.status(200).set({ "Content-Type": "text/html" }).end(template);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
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
