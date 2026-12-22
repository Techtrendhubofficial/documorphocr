/**
 * Trial + unlock state.
 *
 * Trial: each successful OCR run (one file, all its pages) consumes one credit.
 * The counter lives in localStorage because there is no account system. It is
 * deliberately simple, and it is NOT the paid gate — the paid gate is the
 * Google Play purchase token verified on the server.
 */

const USED_KEY = "documorph.trial.used.v1";
const UNLOCK_KEY = "documorph.unlock.v1";

export const TRIAL_LIMIT = 3;

/** Google Play in-app product id. Must match Play Console > Products > In-app products. */
export const PRODUCT_ID = "documorph_pro_unlock";

/** Display price. Real price always comes from Play Billing `getDetails`. */
export const PRICE_FALLBACK = "RM 49.00";

export function getTrialUsed(): number {
  const raw = Number(localStorage.getItem(USED_KEY) || "0");
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0;
}

export function getTrialLeft(): number {
  return Math.max(0, TRIAL_LIMIT - getTrialUsed());
}

export function consumeTrial(amount = 1): number {
  const next = getTrialUsed() + amount;
  localStorage.setItem(USED_KEY, String(next));
  return Math.max(0, TRIAL_LIMIT - next);
}

export function isUnlocked(): boolean {
  return localStorage.getItem(UNLOCK_KEY) === "true";
}

export function markUnlocked(): void {
  localStorage.setItem(UNLOCK_KEY, "true");
}

/**
 * True when running inside the Play Store build (TWA) where Digital Goods API
 * and Payment Request are available. On the plain web build these are absent.
 */
export function isPlayBillingAvailable(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof (window as any).getDigitalGoodsService === "function" &&
    typeof (window as any).PaymentRequest === "function"
  );
}
