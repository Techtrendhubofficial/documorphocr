import React, { useEffect, useState } from "react";
import { FileScan, Loader2 } from "lucide-react";
import { UploadPanel } from "./components/UploadPanel";
import { ResultPanel } from "./components/ResultPanel";
import { PaywallModal } from "./components/PaywallModal";
import { runOcr } from "./lib/ocr";
import { fileToImage, isImage, isPdf, pdfToImages } from "./lib/pdfToImages";
import type { OcrResult, PageImage, WorksheetData } from "./types";
import {
  TRIAL_LIMIT,
  consumeTrial,
  getTrialLeft,
  isUnlocked,
} from "./lib/usage";

type Step = "upload" | "processing" | "result";

export default function App() {
  const [step, setStep] = useState<Step>("upload");
  const [progressLabel, setProgressLabel] = useState("");
  const [progressPct, setProgressPct] = useState(0);
  const [result, setResult] = useState<OcrResult | null>(null);
  const [sheet, setSheet] = useState<WorksheetData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [paywall, setPaywall] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [trialLeft, setTrialLeft] = useState(TRIAL_LIMIT);

  useEffect(() => {
    setUnlocked(isUnlocked());
    setTrialLeft(getTrialLeft());
  }, []);

  const collectImages = async (files: File[]): Promise<PageImage[]> => {
    const images: PageImage[] = [];
    for (const file of files) {
      if (isPdf(file)) {
        const pages = await pdfToImages(file, (cur, total) => {
          setProgressLabel(`Rendering PDF page ${cur} of ${total}…`);
          setProgressPct(Math.round((cur / total) * 20));
        });
        images.push(...pages);
      } else if (isImage(file)) {
        images.push(await fileToImage(file));
      }
    }
    return images;
  };

  const handleStart = async (files: File[]) => {
    if (!unlocked && trialLeft <= 0) {
      setPaywall(true);
      return;
    }
    setError(null);
    setStep("processing");
    setProgressPct(2);
    setProgressLabel("Reading your file…");

    try {
      const images = await collectImages(files);
      if (images.length === 0) {
        throw new Error("No readable pages found. Supported: images and PDFs.");
      }

      const outcome = await runOcr(images, files[0].name, (done, total) => {
        setProgressLabel(`Recognising page ${done} of ${total}…`);
        setProgressPct(20 + Math.round((done / total) * 78));
      });

      // Show the result first, then charge the trial credit — a scan the user
      // can actually see is never interrupted by a paywall again.
      setResult(outcome);
      setSheet(outcome.worksheet);
      setProgressPct(100);

      if (!unlocked) setTrialLeft(consumeTrial(1));
      setStep("result");
    } catch (err: any) {
      setError(err?.message || "Conversion failed. Please try again.");
      setStep("upload");
    }
  };

  const reset = () => {
    setResult(null);
    setSheet(null);
    setError(null);
    setProgressLabel("");
    setProgressPct(0);
    setStep("upload");
  };

  return (
    <div className="flex min-h-full flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex w-full max-w-5xl items-center gap-3 px-4 py-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900">
            <FileScan className="h-5 w-5 text-white" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-semibold text-slate-900">DocuMorph OCR</h1>
            <p className="text-xs text-slate-500">Photos and PDFs → Excel &amp; Word</p>
          </div>
          <div className="ml-auto">
            {unlocked ? (
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                Unlimited
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setPaywall(true)}
                className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200"
              >
                {trialLeft > 0
                  ? `Free runs left: ${trialLeft}`
                  : "Unlock — RM 49"}
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 px-4 py-8 sm:py-12">
        {step === "upload" && (
          <UploadPanel
            onStart={handleStart}
            busy={false}
            error={error}
            trialLeft={trialLeft}
            unlocked={unlocked}
            onNeedUnlock={() => setPaywall(true)}
          />
        )}

        {step === "processing" && (
          <div className="mx-auto w-full max-w-md text-center">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-indigo-600" />
            <p className="mt-4 text-sm font-medium text-slate-800">{progressLabel}</p>
            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-slate-400">
              Long PDFs take a little longer — keep this screen open.
            </p>
          </div>
        )}

        {step === "result" && result && sheet && (
          <ResultPanel
            result={result}
            sheet={sheet}
            onSheetChange={setSheet}
            onReset={reset}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white px-4 py-4">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
          <span>© {new Date().getFullYear()} Pavilion Venture Enterprise</span>
          <a className="hover:text-slate-600" href="/privacy">
            Privacy Policy
          </a>
          <a className="hover:text-slate-600" href="/terms">
            Terms
          </a>
        </div>
      </footer>

      <PaywallModal
        open={paywall}
        onClose={() => setPaywall(false)}
        onUnlocked={() => {
          setUnlocked(true);
          setTrialLeft(TRIAL_LIMIT);
          setPaywall(false);
        }}
      />
    </div>
  );
}
