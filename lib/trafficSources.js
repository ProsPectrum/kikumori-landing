export const TRAFFIC_SOURCES = [
  {
    id: "ig-itskiorae",
    network: "instagram",
    networkLabel: "Instagram",
    handle: "itskiorae",
    account: "itskiorae",
    entryHost: "insti",
    destEnv: "EXCLUSIVE_DESTINATION_URL_IG_ITSKIORAE",
  },
  {
    id: "ig-realkiorae",
    network: "instagram",
    networkLabel: "Instagram",
    handle: "realkiorae",
    account: "realkiorae",
    entryHost: "instr",
    destEnv: "EXCLUSIVE_DESTINATION_URL_IG_REALKIORAE",
  },
  {
    id: "ig-kikuraes",
    network: "instagram",
    networkLabel: "Instagram",
    handle: "kikuraes",
    account: "kikuraes",
    entryHost: "instk",
    destEnv: "EXCLUSIVE_DESTINATION_URL_IG_KIKURAES",
  },
  {
    id: "ig-kikuraecos",
    network: "instagram",
    networkLabel: "Instagram",
    handle: "kikuraecos",
    account: "kikuraecos",
    entryHost: "instc",
    destEnv: "EXCLUSIVE_DESTINATION_URL_IG_KIKURAECOS",
  },
  {
    id: "ig-kikudollxo",
    network: "instagram",
    networkLabel: "Instagram",
    handle: "kikudollxo",
    account: "kikudollxo",
    entryHost: "instd",
    destEnv: "EXCLUSIVE_DESTINATION_URL_IG_KIKUDOLLXO",
  },
  {
    id: "x-kikumorii",
    network: "x",
    networkLabel: "X",
    handle: "KikuMorii",
    account: "kikumorii",
    entryHost: "xk",
    destEnv: "EXCLUSIVE_DESTINATION_URL_X_KIKUMORII",
  },
  {
    id: "x-realkiorae",
    network: "x",
    networkLabel: "X",
    handle: "RealKioRae",
    account: "realkiorae",
    entryHost: "xr",
    destEnv: "EXCLUSIVE_DESTINATION_URL_X_REALKIORAE",
  },
  {
    id: "reddit-kikumori",
    network: "reddit",
    networkLabel: "Reddit",
    handle: "kikumori",
    account: "kikumori",
    entryHost: "rd",
    destEnv: "EXCLUSIVE_DESTINATION_URL_REDDIT_KIKUMORI",
  },
  {
    id: "fb-kikumori",
    network: "facebook",
    networkLabel: "Facebook",
    handle: "Kiku Mori",
    account: "kikumori",
    entryHost: "fb",
    destEnv: "EXCLUSIVE_DESTINATION_URL_FB_KIKUMORI",
  },
];

export const SOURCE_COOKIE = "kiku_src";

const SOURCE_IDS = new Set(TRAFFIC_SOURCES.map((row) => row.id));

export function isKnownSourceId(value) {
  return typeof value === "string" && SOURCE_IDS.has(value);
}

export function legacySourceIdFromPathname(pathname = "") {
  const path = String(pathname).split("?")[0].replace(/\/$/, "") || "/";
  const match = path.match(/^\/s\/([^/]+)$/);
  if (!match) return "";
  return isKnownSourceId(match[1]) ? match[1] : "";
}

/** @deprecated Use query params. Kept as an alias for old /s/ redirects. */
export function sourceIdFromPathname(pathname = "") {
  return legacySourceIdFromPathname(pathname);
}

export function isInterstitialPath(pathname = "") {
  const path = String(pathname).split("?")[0].replace(/\/$/, "") || "/";
  return path === "/" || path.startsWith("/s/");
}

export function getTrafficSource(id) {
  return TRAFFIC_SOURCES.find((row) => row.id === id) || null;
}

export const CLICK_TARGETS = [
  { id: "exclusive", label: "OF clicks" },
  { id: "instagram", label: "Instagram clicks" },
  { id: "x", label: "X clicks" },
];

export const CHART_METRICS = [
  { id: "views", label: "Page views", color: "#fafafa" },
  { id: "exclusive", label: "OnlyFans clicks", color: "#67e8f9" },
  { id: "instagram", label: "Instagram clicks", color: "#E1306C" },
  { id: "x", label: "X clicks", color: "#a3a3a3" },
];
