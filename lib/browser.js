const IN_APP_CATEGORIES = new Set([
  "instagram",
  "facebook",
  "tiktok",
  "snapchat",
]);

export function classifyUserAgent(userAgent = "") {
  const ua = userAgent || "";

  if (/Instagram/i.test(ua)) {
    return { browserCategory: "instagram", inAppBrowser: true };
  }
  if (/FBAN|FBAV|FB_IAB|FB4A|FBIOS/i.test(ua)) {
    return { browserCategory: "facebook", inAppBrowser: true };
  }
  if (/BytedanceWebview|TikTok|musical_ly/i.test(ua)) {
    return { browserCategory: "tiktok", inAppBrowser: true };
  }
  if (/Snapchat|SnapchatWebView/i.test(ua)) {
    return { browserCategory: "snapchat", inAppBrowser: true };
  }

  return { browserCategory: "browser", inAppBrowser: false };
}

export function classifyDevice(userAgent = "") {
  const ua = userAgent || "";
  if (/iPad|Tablet/i.test(ua)) return "tablet";
  if (/Mobi|Android.+Mobile/i.test(ua)) return "mobile";
  return "desktop";
}

export function isInAppBrowserCategory(category) {
  return IN_APP_CATEGORIES.has(category);
}

export function getClientBrowserInfo() {
  if (typeof navigator === "undefined") {
    return {
      browserCategory: "browser",
      deviceCategory: "unknown",
      inAppBrowser: false,
    };
  }

  const { browserCategory, inAppBrowser } = classifyUserAgent(
    navigator.userAgent,
  );
  return {
    browserCategory,
    deviceCategory: classifyDevice(navigator.userAgent),
    inAppBrowser,
  };
}

export const HANDOFF_SESSION_KEY = "kiku_ext_handoff";
export const HANDOFF_WATCH_MS = 1300;

const HANDOFF_NETWORKS = new Set(["instagram", "facebook", "tiktok"]);

export function isCrawlerUserAgent(userAgent = "") {
  return /bot|crawler|crawl|spider|slurp|facebookexternalhit|facebookcatalog|twitterbot|linkedinbot|embedly|quora link preview|pinterest|redditbot|applebot|bingpreview|whatsapp|telegram|skypeuripreview|ia_archiver|semrush|ahrefs|bytespider|yandex|duckduckbot|preview/i.test(
    userAgent,
  );
}

export function isIosUserAgent(userAgent = "") {
  return /iPhone|iPad|iPod/i.test(userAgent);
}

export function isAndroidUserAgent(userAgent = "") {
  return /Android/i.test(userAgent);
}

export function getHandoffPageUrl(href = "") {
  let parsed;
  try {
    parsed = new URL(href);
  } catch {
    return "";
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return "";
  const host = parsed.hostname.replace(/^www\./i, "").toLowerCase();
  if (host === "onlyfans.com" || host.endsWith(".onlyfans.com")) return "";
  return parsed.toString();
}

export function buildInstagramIosHandoffUrl(href) {
  const pageUrl = getHandoffPageUrl(href);
  if (!pageUrl) return "";
  return `instagram://extbrowser/?url=${encodeURIComponent(pageUrl)}`;
}

export function buildAndroidIntentUrl(href) {
  const pageUrl = getHandoffPageUrl(href);
  if (!pageUrl) return "";
  const parsed = new URL(pageUrl);
  const path = `${parsed.host}${parsed.pathname}${parsed.search}`;
  return `intent://${path}#Intent;scheme=${parsed.protocol.replace(":", "")};action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end`;
}

export function getExternalHandoff({ userAgent = "", href = "" } = {}) {
  const pageUrl = getHandoffPageUrl(href);
  if (!pageUrl) return { type: "none", pageUrl: "", schemeUrl: "" };
  if (isCrawlerUserAgent(userAgent)) {
    return { type: "none", pageUrl, schemeUrl: "" };
  }

  const { browserCategory, inAppBrowser } = classifyUserAgent(userAgent);
  if (!inAppBrowser || !HANDOFF_NETWORKS.has(browserCategory)) {
    return { type: "none", pageUrl, schemeUrl: "" };
  }

  if (isAndroidUserAgent(userAgent)) {
    const schemeUrl = buildAndroidIntentUrl(pageUrl);
    return schemeUrl
      ? { type: "scheme", pageUrl, schemeUrl }
      : { type: "fallback", pageUrl, schemeUrl: "" };
  }

  if (isIosUserAgent(userAgent) && browserCategory === "instagram") {
    const schemeUrl = buildInstagramIosHandoffUrl(pageUrl);
    return schemeUrl
      ? { type: "scheme", pageUrl, schemeUrl }
      : { type: "fallback", pageUrl, schemeUrl: "" };
  }

  return { type: "fallback", pageUrl, schemeUrl: "" };
}
