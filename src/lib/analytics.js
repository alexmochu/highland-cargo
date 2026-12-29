import posthog from "posthog-js";

const UTM_STORAGE_KEY = "hc_utm_attribution";

/**
 * Captures UTM parameters and referrer from the current URL into sessionStorage
 * so multi-page browsing preserves attribution up to conversion.
 */
export function captureUtmAttribution() {
  if (typeof window === "undefined") return {};
  try {
    const params = new URLSearchParams(window.location.search);
    const fresh = {
      utm_source: params.get("utm_source") || "",
      utm_medium: params.get("utm_medium") || "",
      utm_campaign: params.get("utm_campaign") || "",
      referrer: document.referrer || "",
    };

    const hasFreshUtm = Boolean(fresh.utm_source || fresh.utm_medium || fresh.utm_campaign);
    if (hasFreshUtm) {
      window.sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }

    const stored = window.sessionStorage.getItem(UTM_STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
    return fresh;
  } catch {
    return {};
  }
}

/**
 * Fires conversion events across PostHog, optional Meta Pixel (`fbq`),
 * and optional Google Analytics / Ads (`gtag`).
 */
export function trackConversion(eventName, properties = {}) {
  if (typeof window === "undefined") return;

  try {
    if (posthog?.__loaded) {
      posthog.capture(eventName, properties);
    }
  } catch {
    // ignore analytics errors
  }

  try {
    if (typeof window.fbq === "function") {
      if (eventName === "inquiry_submitted" || eventName === "shipping_quote_requested") {
        window.fbq("track", "Lead", properties);
      } else if (eventName === "product_viewed") {
        window.fbq("track", "ViewContent", properties);
      } else if (eventName === "whatsapp_clicked" || eventName === "call_clicked") {
        window.fbq("track", "Contact", properties);
      } else {
        window.fbq("trackCustom", eventName, properties);
      }
    }
  } catch {
    // ignore pixel errors
  }

  try {
    if (typeof window.gtag === "function") {
      window.gtag("event", eventName, properties);
    }
  } catch {
    // ignore gtag errors
  }
}

export function buildWhatsAppLink({ phone = "254707126666", message }) {
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
