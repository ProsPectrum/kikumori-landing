import { getHandoffPageUrl } from "./browser.js";
import { getEntryOrigin, sourceIdFromHostname } from "./hosts.js";
import {
  TRAFFIC_SOURCES,
  getTrafficSource,
  isInterstitialPath,
  isKnownSourceId,
  legacySourceIdFromPathname,
} from "./trafficSources.js";

export const ATTRIBUTION_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "account",
];

const NETWORK_ALIASES = {
  ig: "instagram",
  instagram: "instagram",
  fb: "facebook",
  facebook: "facebook",
  x: "x",
  twitter: "x",
  reddit: "reddit",
};

const ALLOWED_NETWORKS = new Set(["instagram", "x", "facebook", "reddit"]);
const ALLOWED_CAMPAIGNS = new Set(["bio", "main", "social"]);
const ALLOWED_MEDIUMS = new Set(["bio", "social"]);

const ALLOWED_ACCOUNTS = new Set(
  TRAFFIC_SOURCES.map((row) => row.account),
);

function clean(value = "") {
  return String(value).trim().toLowerCase().replace(/\s+/g, "");
}

function firstParam(search, keys) {
  for (const key of keys) {
    const value = search.get(key);
    if (value) return value;
  }
  return "";
}

export function normalizeNetwork(value = "") {
  const key = clean(value);
  const network = NETWORK_ALIASES[key] || key;
  return ALLOWED_NETWORKS.has(network) ? network : "";
}

export function normalizeAccount(value = "") {
  const account = clean(value);
  return ALLOWED_ACCOUNTS.has(account) ? account : "";
}

export function normalizeCampaign(value = "") {
  const campaign = clean(value);
  return ALLOWED_CAMPAIGNS.has(campaign) ? campaign : "";
}

export function normalizeMedium(value = "") {
  const medium = clean(value);
  return ALLOWED_MEDIUMS.has(medium) ? medium : "";
}

export function parseAttribution(incoming) {
  const search =
    incoming instanceof URLSearchParams
      ? incoming
      : new URLSearchParams(incoming || "");

  const sourceRaw = firstParam(search, ["utm_source", "source", "src"]);
  const accountRaw = firstParam(search, ["account", "source_account"]);
  const campaignRaw = firstParam(search, ["utm_campaign", "campaign"]);
  const mediumRaw = firstParam(search, ["utm_medium", "medium"]);

  if (isKnownSourceId(sourceRaw)) {
    const row = getTrafficSource(sourceRaw);
    return {
      sourceId: row.id,
      network: row.network,
      account: row.account,
      campaign: normalizeCampaign(campaignRaw) || "social",
      medium: normalizeMedium(mediumRaw) || "bio",
    };
  }

  const network = normalizeNetwork(sourceRaw);
  const account = normalizeAccount(accountRaw);
  const campaign = normalizeCampaign(campaignRaw);
  const medium = normalizeMedium(mediumRaw);

  const sourceId =
    network && account
      ? TRAFFIC_SOURCES.find(
          (row) => row.network === network && row.account === account,
        )?.id || ""
      : "";

  if (!sourceId) {
    return {
      sourceId: "",
      network: "",
      account: "",
      campaign: "",
      medium: "",
    };
  }

  return {
    sourceId,
    network,
    account,
    campaign: campaign || "social",
    medium: medium || "bio",
  };
}

export function sourceIdFromAttribution(input = {}) {
  if (input instanceof URLSearchParams || typeof input === "string") {
    return parseAttribution(input).sourceId;
  }
  const search = new URLSearchParams();
  if (input.src) search.set("src", input.src);
  if (input.source) search.set("source", input.source);
  if (input.utm_source) search.set("utm_source", input.utm_source);
  if (input.account) search.set("account", input.account);
  if (input.campaign) search.set("campaign", input.campaign);
  if (input.utm_campaign) search.set("utm_campaign", input.utm_campaign);
  if (input.utm_medium) search.set("utm_medium", input.utm_medium);
  return parseAttribution(search).sourceId;
}

export function canonicalAttributionParams(sourceId = "", incoming) {
  const parsed = parseAttribution(incoming);
  const source = getTrafficSource(sourceId || parsed.sourceId);
  const params = new URLSearchParams();
  if (!source) return params;

  params.set("utm_source", source.network);
  params.set("utm_medium", parsed.medium || "bio");
  params.set("utm_campaign", parsed.campaign || "social");
  params.set("account", source.account);
  return params;
}

export function trackingPath(sourceId = "") {
  const params = canonicalAttributionParams(sourceId);
  const query = params.toString();
  return query ? `/?${query}` : "/";
}

export function attributionFromHostAndQuery(hostname = "", incoming) {
  const parsed = parseAttribution(incoming);
  const hostId = sourceIdFromHostname(hostname);
  if (!hostId) return parsed;

  const mapped = getTrafficSource(hostId);
  if (!mapped) return parsed;

  return {
    sourceId: mapped.id,
    network: mapped.network,
    account: mapped.account,
    campaign: parsed.campaign || "social",
    medium: parsed.medium || "bio",
  };
}

export function legacyRedirectLocation(pathname = "", currentHref = "") {
  const sourceId = legacySourceIdFromPathname(pathname);
  if (!sourceId) return "";
  return `${getEntryOrigin(sourceId, currentHref)}${trackingPath(sourceId)}`;
}

export function sourceIdFromLocation(href = "") {
  let parsed;
  try {
    parsed = new URL(href);
  } catch {
    return "";
  }
  return parseAttribution(parsed.searchParams).sourceId;
}

export function buildAttributionParams(sourceId = "", incoming) {
  return canonicalAttributionParams(sourceId, incoming);
}

function attributedSameOriginHref(currentHref = "", pathname = "/") {
  let current;
  try {
    current = new URL(currentHref);
  } catch {
    return "";
  }

  const sourceId =
    sourceIdFromHostname(current.hostname) ||
    sourceIdFromLocation(currentHref) ||
    legacySourceIdFromPathname(current.pathname);
  const dest = new URL(pathname, current.origin);
  const params = canonicalAttributionParams(sourceId, current.searchParams);
  for (const [key, value] of params.entries()) {
    dest.searchParams.set(key, value);
  }
  return getHandoffPageUrl(dest.toString());
}

export function getLinksHandoffHref(currentHref = "") {
  return attributedSameOriginHref(currentHref, "/links");
}

export function getEntryHandoffHref(currentHref = "") {
  return attributedSameOriginHref(currentHref, "/");
}

export function getExternalHandoffHref(currentHref = "") {
  let path = "/";
  try {
    path = new URL(currentHref).pathname;
  } catch {
    return "";
  }
  return isInterstitialPath(path)
    ? getEntryHandoffHref(currentHref)
    : getLinksHandoffHref(currentHref);
}
