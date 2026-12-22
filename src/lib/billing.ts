import { markUnlocked, isPlayBillingAvailable, PRODUCT_ID, PRICE_FALLBACK } from "./usage";

export interface PurchaseOutcome {
  ok: boolean;
  /** "unsupported" = plain web build, "cancelled" = user dismissed the sheet,
   *  "verify_failed" = Play token rejected by our server. */
  reason?: "unsupported" | "cancelled" | "verify_failed" | "error";
  message?: string;
}

/** Price string from Play Billing, or the fallback when unavailable. */
export async function getLocalPrice(): Promise<string> {
  if (!isPlayBillingAvailable()) return PRICE_FALLBACK;
  try {
    const service = await (window as any).getDigitalGoodsService(
      "https://play.google.com/billing"
    );
    const details = await service.getDetails([PRODUCT_ID]);
    const item = details?.[0];
    return item?.price?.formatted || PRICE_FALLBACK;
  } catch {
    return PRICE_FALLBACK;
  }
}

/**
 * Real Google Play purchase flow (requires the TWA build and Play Console setup).
 * On the plain web build this returns { ok:false, reason:"unsupported" } — there
 * is intentionally no hidden bypass code.
 */
export async function purchaseUnlock(): Promise<PurchaseOutcome> {
  if (!isPlayBillingAvailable()) return { ok: false, reason: "unsupported" };

  try {
    const service = await (window as any).getDigitalGoodsService(
      "https://play.google.com/billing"
    );
    const details = await service.getDetails([PRODUCT_ID]);
    const item = details?.[0];
    if (!item) {
      return {
        ok: false,
        reason: "error",
        message: `Product "${PRODUCT_ID}" is not available in Play Console yet.`,
      };
    }

    const request = new (window as any).PaymentRequest(
      [
        {
          supportedMethods: "https://play.google.com/billing",
          data: { sku: PRODUCT_ID },
        },
      ],
      {
        total: {
          label: item.title || "DocuMorph Pro",
          amount: {
            currency: item.price?.currency || "MYR",
            value: item.price?.value || "49.00",
          },
        },
      }
    );

    const response = await request.show();
    const purchaseToken: string | undefined = response?.details?.purchaseToken;
    await response.complete("success");

    if (!purchaseToken) {
      return { ok: false, reason: "error", message: "Play returned no purchase token." };
    }

    const verify = await fetch("/api/play/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId: PRODUCT_ID, purchaseToken }),
    });

    if (!verify.ok) {
      return {
        ok: false,
        reason: "verify_failed",
        message: "Purchase could not be verified. Please contact support.",
      };
    }

    markUnlocked();
    return { ok: true };
  } catch (err: any) {
    const name = String(err?.name || "");
    if (name === "AbortError" || /cancel/i.test(String(err?.message))) {
      return { ok: false, reason: "cancelled" };
    }
    return { ok: false, reason: "error", message: String(err?.message || err) };
  }
}
