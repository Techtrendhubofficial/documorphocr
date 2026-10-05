/**
 * Meta (Facebook) Pixel & Conversion Tracking Service
 * Allows the owner to easily configure their Meta Pixel ID from the Admin Panel
 * and track standard e-commerce & lead conversion events.
 */

const PIXEL_STORAGE_KEY = "documorph_meta_pixel_id";
export const DEFAULT_PIXEL_ID = "1106170858552120";

// Declare global fbq function
declare global {
  interface Window {
    fbq?: any;
    _fbq?: any;
  }
}

export function getStoredPixelId(): string {
  try {
    return localStorage.getItem(PIXEL_STORAGE_KEY) || DEFAULT_PIXEL_ID;
  } catch {
    return "";
  }
}

export function setStoredPixelId(pixelId: string): void {
  const cleanId = pixelId.trim();
  try {
    if (cleanId) {
      localStorage.setItem(PIXEL_STORAGE_KEY, cleanId);
    } else {
      localStorage.removeItem(PIXEL_STORAGE_KEY);
    }
  } catch (e) {
    console.error("Failed to store Meta Pixel ID:", e);
  }

  if (cleanId) {
    initMetaPixel(cleanId);
  }
}

export function initMetaPixel(customPixelId?: string): void {
  if (typeof window === "undefined") return;

  const pixelId = customPixelId || getStoredPixelId();
  if (!pixelId) return;

  // If already initialized with this ID, don't duplicate
  if (window.fbq && (window as any).__meta_pixel_initialized_id === pixelId) {
    return;
  }

  // Official Meta Pixel Base Code
  /* eslint-disable */
  (function (f: any, b: any, e: any, v: any, n?: any, t?: any, s?: any) {
    if (f.fbq) return;
    n = f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    };
    if (!f._fbq) f._fbq = n;
    n.push = n;
    n.loaded = true;
    n.version = "2.0";
    n.queue = [];
    t = b.createElement(e);
    t.async = true;
    t.src = v;
    s = b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t, s);
  })(
    window,
    document,
    "script",
    "https://connect.facebook.net/en_US/fbevents.js"
  );
  /* eslint-enable */

  if (window.fbq) {
    window.fbq("init", pixelId);
    window.fbq("track", "PageView");
    (window as any).__meta_pixel_initialized_id = pixelId;
    console.log(`[Meta Pixel] Successfully initialized with ID: ${pixelId}`);
  }
}

export function trackMetaEvent(
  eventName: string,
  params?: Record<string, any>
): void {
  if (typeof window === "undefined" || !window.fbq) return;

  try {
    if (params) {
      window.fbq("track", eventName, params);
      console.log(`[Meta Pixel] Tracked event "${eventName}":`, params);
    } else {
      window.fbq("track", eventName);
      console.log(`[Meta Pixel] Tracked event "${eventName}"`);
    }
  } catch (err) {
    console.error(`[Meta Pixel] Error tracking event "${eventName}":`, err);
  }
}

// Pre-defined convenient track helpers
export const MetaAnalytics = {
  // Page view
  pageView: () => trackMetaEvent("PageView"),

  // OCR Document Processed or Feature viewed
  viewContent: (contentName: string, category: string = "OCR Document") => {
    trackMetaEvent("ViewContent", {
      content_name: contentName,
      content_category: category,
    });
  },

  // User clicked to upgrade or opened pricing
  initiateCheckout: (planName: string, priceMYR: number) => {
    trackMetaEvent("InitiateCheckout", {
      content_name: planName,
      value: priceMYR,
      currency: "MYR",
      num_items: 1,
    });
  },

  // User clicked WhatsApp order button (High Value Lead)
  contactWhatsApp: (planName: string, priceMYR: number) => {
    trackMetaEvent("Contact", {
      content_name: `WhatsApp Order: ${planName}`,
      value: priceMYR,
      currency: "MYR",
      contact_method: "whatsapp",
    });
    // Also track Lead
    trackMetaEvent("Lead", {
      content_name: planName,
      value: priceMYR,
      currency: "MYR",
    });
  },

  // Successful payment (Stripe or Admin license generated)
  purchase: (planName: string, priceMYR: number, transactionId?: string) => {
    trackMetaEvent("Purchase", {
      content_name: planName,
      value: priceMYR,
      currency: "MYR",
      num_items: 1,
      order_id: transactionId || `TX_${Date.now()}`,
    });
  },
};
