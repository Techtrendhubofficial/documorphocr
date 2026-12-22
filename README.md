---
AIGC:
    Label: "1"
    ContentProducer: 001191440300708461136T1XGW3
    ProduceID: 6fe4197f9e876e5f9c55ff3f074135e3_cb422133fe3411f1b7a2525400f8a581
    ReservedCode1: HcJmd6chrXcbciXlqLxq33O5NqXToMhCw2EI3Rc0XfGHA9IOjZKSErhEMWN88G0hwJjUAOASTjgjNKrX1QkbovKlQLgsWWlgaUpG80wo85u2qj38i6+sQDUuMX03dx89uLYPnv8IsWUW6+pFY/QnNFW3soMfXWnQL5/dwyvpHx/ha1gDfRSS+nRxbCk=
    ContentPropagator: 001191440300708461136T1XGW3
    PropagateID: 6fe4197f9e876e5f9c55ff3f074135e3_cb422133fe3411f1b7a2525400f8a581
    ReservedCode2: HcJmd6chrXcbciXlqLxq33O5NqXToMhCw2EI3Rc0XfGHA9IOjZKSErhEMWN88G0hwJjUAOASTjgjNKrX1QkbovKlQLgsWWlgaUpG80wo85u2qj38i6+sQDUuMX03dx89uLYPnv8IsWUW6+pFY/QnNFW3soMfXWnQL5/dwyvpHx/ha1gDfRSS+nRxbCk=
---

# DocuMorph OCR

Photo / PDF -> Excel & Word. One job, done properly.

## What this build does

1. Upload photos or a multi-page PDF (up to 30 pages per run).
2. Every page is rendered client-side, then OCR'd by the server (`/api/ocr` -> Gemini).
3. You get an editable table plus a document outline, and download:
   - **Excel (.xlsx)** — numbers stay numbers, so `SUM()` and accountant imports work
   - **Word (.docx)** — headings, paragraphs, bullets and the extracted table
   - **CSV** — UTF-8 with BOM for Excel on Windows

Removed on purpose: PDF editor (text/signature/stamp/redaction/watermark/merge/split),
Picture card, WhatsApp automation, Meta Ads tutorial, AI support chat, fake
15 TB cloud sync, and the RM 199 / RM 599 tiers that were never implemented.

## Trial and payment

- 3 free runs, counted per completed conversion. The result is shown **before** the
  trial credit is consumed, so a scan is never swallowed by a paywall.
- After that, one purchase unlocks everything: product id `documorph_pro_unlock`
  (create it in Play Console > Monetise > Products > In-app products, price RM 49.00).
- The purchase goes through **Google Play Billing** only. The server verifies the
  `purchaseToken` against the Play Developer API and acknowledges it, so Google does
  not auto-refund after 3 days.
- There is **no** hard-coded admin code and no client-side unlock flag that grants
  access by itself. For free access while testing, add your account to
  Play Console > Setup > License testing.
- On the plain web build (no Play Billing available) the paywall says so instead of
  pretending to charge you.

## Run locally

```bash
npm install
cp .env.example .env      # then set GEMINI_API_KEY
npm run dev               # http://localhost:3000
```

`npm install` needs to execute native binaries (esbuild, rollup). If your machine
blocks that, run the install from a normal local folder such as `C:\dev\documorph`.

Useful endpoints:

- `GET /api/health` — reports whether the Gemini key and Play billing are configured
- `POST /api/ocr` — `{ imageBase64, mimeType }` -> structured JSON
- `POST /api/play/verify` — `{ productId, purchaseToken }` -> unlock decision
- `GET /privacy`, `GET /terms` — the legal pages Google Play requires

## Publish to Google Play

1. `npm run build` (outputs `dist/`), deploy the Node server somewhere with HTTPS.
2. Package the site as a Trusted Web Activity:

   ```bash
   npm i -g @bubblewrap/cli
   bubblewrap init --manifest https://your-domain/manifest.webmanifest
   bubblewrap build
   ```

   TWA is what makes `getDigitalGoodsService` exist inside the app; a plain WebView
   will never see it.
3. Play Console:
   - Create the in-app product `documorph_pro_unlock`, price RM 49.00.
   - Setup > API access: link a Google Cloud service account, grant it
     "View financial data" + "Manage orders", download the JSON key.
   - Set `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` (single-line JSON) and
     `PLAY_PACKAGE_NAME` on the server.
4. Data safety form: declare that uploaded documents are sent to a third-party OCR
   provider and are not retained. Paste your `/privacy` URL.
5. Billing permission is declared by Play Billing itself — do not add
   `com.android.vending.BILLING` manually in the TWA manifest.

## Structure

```
server.ts                  Express + Gemini OCR + Play purchase verification + legal pages
src/App.tsx                Screen flow: upload -> progress -> result
src/components/            UploadPanel, ResultPanel (editable grid + 3 exports), PaywallModal
src/lib/ocr.ts             Per-page OCR with retry, multi-page table merge
src/lib/pdfToImages.ts     pdf.js rendering, bundled worker, white background
src/lib/exporters.ts       xlsx / docx / csv writers
src/lib/usage.ts           Trial counter, unlock flag, Play Billing availability
src/lib/billing.ts         Digital Goods API + PaymentRequest purchase flow
```
*（内容由AI生成，仅供参考）*
