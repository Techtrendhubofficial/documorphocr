import React, { useEffect, useState } from "react";
import { Check, Loader2, X } from "lucide-react";
import { getLocalPrice, purchaseUnlock } from "../lib/billing";
import { isPlayBillingAvailable } from "../lib/usage";

interface Props {
  open: boolean;
  onClose: () => void;
  onUnlocked: () => void;
}

const FEATURES = [
  "Unlimited scans — photos and multi-page PDFs",
  "Editable Excel (.xlsx), Word (.docx) and CSV export",
  "One-time purchase, no subscription",
  "Works offline for PDF rendering",
];

export function PaywallModal({ open, onClose, onUnlocked }: Props) {
  const [price, setPrice] = useState("RM 49.00");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) getLocalPrice().then(setPrice).catch(() => {});
  }, [open]);

  if (!open) return null;

  const play = isPlayBillingAvailable();

  const buy = async () => {
    setBusy(true);
    setError(null);
    const outcome = await purchaseUnlock();
    setBusy(false);
    if (outcome.ok) {
      onUnlocked();
      return;
    }
    if (outcome.reason === "cancelled") return;
    if (outcome.reason === "unsupported") {
      setError(
        "Purchases are handled by Google Play. Install the DocuMorph Android app from Google Play to unlock."
      );
      return;
    }
    setError(outcome.message || "Purchase failed. Please try again.");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Unlock DocuMorph</h2>
            <p className="mt-1 text-sm text-slate-500">One price. Everything included.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-100"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 rounded-xl bg-slate-900 px-5 py-4 text-white">
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold">{price}</span>
            <span className="text-sm text-slate-300">one-time</span>
          </div>
          <p className="mt-1 text-xs text-slate-400">No subscription. No hidden tiers.</p>
        </div>

        <ul className="mt-5 space-y-2.5">
          {FEATURES.map((f) => (
            <li key={f} className="flex items-start gap-2 text-sm text-slate-700">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              {f}
            </li>
          ))}
        </ul>

        {error && (
          <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800">
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={buy}
          disabled={busy}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          {play ? `Buy on Google Play — ${price}` : "Available on Google Play"}
        </button>

        <p className="mt-3 text-center text-[11px] text-slate-400">
          Payment is processed by Google Play. Refunds follow Google Play policy.
        </p>
      </div>
    </div>
  );
}
