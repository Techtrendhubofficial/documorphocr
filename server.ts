import express from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
const app = express();
app.use(express.json({ limit: "40mb" }));

/* ------------------------------------------------------------------ */
/* Gemini client                                                       */
/* ------------------------------------------------------------------ */

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
}

const MODEL_CASCADE = ["gemini-3.8-flash", "gemini-3.1-flash-lite", "gemini-flash-latest"];

async function callGemini(
  ai: GoogleGenAI,
  contents: any,
  systemInstruction: string
): Promise<string> {
  let lastError: any = null;

  for (const model of MODEL_CASCADE) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents,
          config: { systemInstruction, responseMimeType: "application/json" },
        });
        if (response?.text) return response.text;
      } catch (err: any) {
        lastError = err;
        const msg = err?.message || String(err);
        const transient =
          msg.includes("503") ||
          msg.includes("429") ||
          msg.includes("UNAVAILABLE") ||
          msg.includes("RESOURCE_EXHAUSTED") ||
          msg.includes("high demand");
        if (transient && attempt === 1) {
          await new Promise((r) => setTimeout(r, 800));
          continue;
        }
        break;
      }
    }
  }
  throw lastError ?? new Error("All Gemini models failed.");
}

/* ------------------------------------------------------------------ */
/* OCR prompt — one job only: text + table + document outline          */
/* ------------------------------------------------------------------ */

const OCR_SYSTEM_PROMPT = `You are a precise OCR engine for business documents (invoices, receipts, delivery orders, statements, worksheets).

Return ONLY valid JSON in this exact shape:
{
  "documentTitle": "short human title",
  "language": "detected language",
  "summary": "one sentence",
  "extractedRawText": "all visible text, reading order, keep line breaks",
  "worksheet": {
    "sheetName": "short sheet name",
    "headers": ["..."],
    "rows": [["..."]]
  },
  "wordDocument": {
    "title": "document title",
    "sections": [
      { "heading": "...", "paragraphs": ["..."], "bullets": ["..."] }
    ]
  }
}

Rules:
1. Numbers must be copied exactly as printed. Never invent or recompute totals.
2. Every line item becomes one row. Do not merge rows, do not skip rows because the table continues.
3. If the page has no table, build a 2-column key/value table from the document fields.
4. Keep currency symbols out of numeric cells where the column header already states the currency.
5. If a value is unreadable, use "" — never guess.`;

/* ------------------------------------------------------------------ */
/* Routes                                                              */
/* ------------------------------------------------------------------ */

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    hasApiKey: Boolean(process.env.GEMINI_API_KEY),
    playBillingConfigured: Boolean(process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON),
  });
});

app.post("/api/ocr", async (req, res) => {
  const { imageBase64, mimeType, textInput } = req.body ?? {};

  try {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(500).json({
        error: "GEMINI_API_KEY is not configured on the server.",
      });
    }

    if (!imageBase64 && !textInput) {
      return res.status(400).json({ error: "Missing imageBase64 or textInput." });
    }

    let contents: any;
    if (imageBase64) {
      const clean = String(imageBase64).replace(/^data:[^;]+;base64,/, "").replace(/\s/g, "");
      contents = {
        parts: [
          { inlineData: { mimeType: mimeType || "image/png", data: clean } },
          { text: "Extract this page. Return the JSON described in the system instruction." },
        ],
      };
    } else {
      contents = {
        parts: [
          {
            text: `Extract and structure this text:\n\n${String(textInput).slice(0, 200_000)}`,
          },
        ],
      };
    }

    const raw = await callGemini(ai, contents, OCR_SYSTEM_PROMPT);

    let data: any;
    try {
      data = JSON.parse(raw);
    } catch {
      const match = raw.match(/\{[\s\S]*\}/);
      if (!match) throw new Error("Model did not return valid JSON.");
      data = JSON.parse(match[0]);
    }

    return res.json({ success: true, data });
  } catch (err: any) {
    const message = String(err?.message || err);
    console.error("[ocr]", message);
    const friendly = /503|UNAVAILABLE|high demand/i.test(message)
      ? "The OCR model is busy right now. Please try again in a few seconds."
      : message;
    return res.status(500).json({ error: friendly });
  }
});

/* ------------------------------------------------------------------ */
/* Google Play purchase verification                                   */
/* ------------------------------------------------------------------ */

const b64url = (input: Buffer | string): string => Buffer.from(input).toString("base64url");

async function getPlayAccessToken(): Promise<string | null> {
  const raw = process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON;
  if (!raw) return null;

  const sa = JSON.parse(raw);
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64url(
    JSON.stringify({
      iss: sa.client_email,
      scope: "https://www.googleapis.com/auth/androidpublisher",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3300,
    })
  );
  const input = `${header}.${claim}`;
  const signature = crypto.createSign("RSA-SHA256").update(input).sign(sa.private_key);
  const assertion = `${input}.${b64url(signature)}`;

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });

  if (!tokenRes.ok) {
    console.error("[play] token error", await tokenRes.text());
    return null;
  }
  const json: any = await tokenRes.json();
  return json.access_token ?? null;
}

app.post("/api/play/verify", async (req, res) => {
  const { productId, purchaseToken } = req.body ?? {};
  const packageName = process.env.PLAY_PACKAGE_NAME;

  if (!productId || !purchaseToken) {
    return res.status(400).json({ error: "productId and purchaseToken are required." });
  }
  if (!packageName) {
    return res.status(500).json({ error: "PLAY_PACKAGE_NAME is not configured." });
  }

  const accessToken = await getPlayAccessToken();
  if (!accessToken) {
    return res.status(500).json({
      error: "Play Billing is not configured (GOOGLE_PLAY_SERVICE_ACCOUNT_JSON).",
    });
  }

  const url =
    `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodeURIComponent(packageName)}` +
    `/purchases/products/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(purchaseToken)}`;

  const verifyRes = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!verifyRes.ok) {
    console.error("[play] verify failed", await verifyRes.text());
    return res.status(400).json({ error: "Purchase token rejected by Google Play." });
  }

  const purchase: any = await verifyRes.json();
  // purchaseState 0 = purchased, 1 = cancelled, 2 = pending
  if (purchase.purchaseState !== 0) {
    return res.status(400).json({ error: `Purchase not completed (state ${purchase.purchaseState}).` });
  }

  // Acknowledge within 3 days or Google auto-refunds the user.
  if (purchase.acknowledgementState === 0) {
    await fetch(`${url}:acknowledge`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: "{}",
    }).catch((e) => console.error("[play] acknowledge failed", e));
  }

  return res.json({ ok: true, unlocked: true, orderId: purchase.orderId ?? null });
});

/* ------------------------------------------------------------------ */
/* Legal pages (required by Google Play)                               */
/* ------------------------------------------------------------------ */

const legalPage = (title: string, body: string) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${title} — DocuMorph OCR</title>
<style>body{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;max-width:720px;margin:0 auto;padding:40px 20px;line-height:1.7;color:#1e293b}h1{font-size:22px}h2{font-size:16px;margin-top:28px}p,li{font-size:14px}</style>
</head><body>${body}</body></html>`;

app.get("/privacy", (_req, res) => {
  res.type("html").send(
    legalPage(
      "Privacy Policy",
      `<h1>Privacy Policy</h1>
<p>Last updated: ${new Date().toISOString().slice(0, 10)}</p>
<p>DocuMorph OCR is operated by PAVILION VENTURE ENTERPRISE.</p>
<h2>What we process</h2>
<p>When you upload a photo or PDF, the page images are sent to a Google Gemini API endpoint to extract text and tables. We do not keep a copy of your uploaded file or the extracted result on our servers; results are returned to your device and exist only in the app session.</p>
<h2>What we store on your device</h2>
<p>Your remaining free trial count and your unlock status are stored locally on your device. They are not linked to your identity.</p>
<h2>Payments</h2>
<p>Purchases are processed by Google Play. We receive a purchase token to confirm the purchase and never see your card details.</p>
<h2>Third parties</h2>
<p>Google Gemini API (text extraction) and Google Play (payments).</p>
<h2>Children</h2>
<p>The app is intended for business use and is not directed at children under 13.</p>
<h2>Contact</h2>
<p>support@pavilionventure.com</p>`
    )
  );
});

app.get("/terms", (_req, res) => {
  res.type("html").send(
    legalPage(
      "Terms of Service",
      `<h1>Terms of Service</h1>
<p>Last updated: ${new Date().toISOString().slice(0, 10)}</p>
<h2>Service</h2>
<p>DocuMorph OCR converts photos and PDFs into editable spreadsheet and document files. OCR is a machine process and may misread characters; you must verify extracted values before relying on them for accounting, tax or legal purposes.</p>
<h2>Purchase</h2>
<p>Unlocking is a one-time in-app purchase handled by Google Play. Refunds follow Google Play's refund policy.</p>
<h2>Acceptable use</h2>
<p>Do not upload documents you have no right to process.</p>
<h2>Liability</h2>
<p>The service is provided "as is". To the extent permitted by law, we are not liable for losses arising from OCR errors.</p>
<h2>Contact</h2>
<p>support@pavilionventure.com</p>`
    )
  );
});

/* ------------------------------------------------------------------ */
/* Static / Vite                                                       */
/* ------------------------------------------------------------------ */

async function startServer() {
  const distIndex = path.join(process.cwd(), "dist", "index.html");
  const isProduction =
    process.env.NODE_ENV === "production" ||
    (fs.existsSync(distIndex) && process.env.NODE_ENV !== "development");

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(process.cwd(), "dist")));
    app.get("*", (_req, res) => res.sendFile(distIndex));
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`DocuMorph OCR running on http://localhost:${PORT}`);
    console.log(`  GEMINI_API_KEY: ${process.env.GEMINI_API_KEY ? "set" : "MISSING"}`);
  });
}

startServer();
