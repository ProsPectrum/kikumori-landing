import { TRAFFIC_SOURCES, getTrafficSource } from "./trafficSources.js";

export const PRODUCTION_HUB_ORIGIN = "https://itsraecos.com";
export const PRODUCTION_APEX = "itsraecos.com";

const HUB_HOSTS = new Set([
  "itsraecos.com",
  "www.itsraecos.com",
  "kikurae.com",
  "www.kikurae.com",
]);

export function stripHostPort(host = "") {
  return String(host).split(":")[0].trim().toLowerCase();
}

export function isLocalHost(host = "") {
  const name = stripHostPort(host);
  return name === "localhost" || name === "127.0.0.1";
}

export function sourceIdFromHostname(host = "") {
  const name = stripHostPort(host);
  const suffix = `.${PRODUCTION_APEX}`;
  if (!name.endsWith(suffix)) return "";
  const sub = name.slice(0, -suffix.length);
  return TRAFFIC_SOURCES.find((row) => row.entryHost === sub)?.id || "";
}

export function classifyHostname(host = "") {
  const name = stripHostPort(host);
  if (isLocalHost(name)) return { kind: "local", sourceId: "" };
  if (HUB_HOSTS.has(name)) return { kind: "hub", sourceId: "" };
  const sourceId = sourceIdFromHostname(name);
  if (sourceId) return { kind: "entry", sourceId };
  return { kind: "unknown", sourceId: "" };
}

export function getHubOrigin(currentHref = "") {
  let currentHost = "";
  try {
    if (currentHref) currentHost = new URL(currentHref).hostname;
  } catch {
    currentHost = "";
  }

  if (isLocalHost(currentHost)) {
    return new URL(currentHref).origin;
  }

  const envHub = (process.env.NEXT_PUBLIC_HUB_URL || "").replace(/\/$/, "");
  if (envHub) {
    try {
      if (!isLocalHost(new URL(envHub).hostname)) return envHub;
    } catch {
      return envHub;
    }
  }

  if (currentHost) return PRODUCTION_HUB_ORIGIN;

  const site = (process.env.SITE_URL || "").replace(/\/$/, "");
  if (site) {
    try {
      if (isLocalHost(new URL(site).hostname)) return site;
      return site;
    } catch {
      return site;
    }
  }

  return PRODUCTION_HUB_ORIGIN;
}

export function getEntryOrigin(sourceId, currentHref = "") {
  const hub = getHubOrigin(currentHref);
  let hubUrl;
  try {
    hubUrl = new URL(hub);
  } catch {
    return hub;
  }
  if (isLocalHost(hubUrl.hostname)) return hub;
  const source = getTrafficSource(sourceId);
  if (!source?.entryHost) return hub;
  const apex = hubUrl.hostname.replace(/^www\./, "");
  return `${hubUrl.protocol}//${source.entryHost}.${apex}`;
}

export function cookieDomainForHost(host = "") {
  const name = stripHostPort(host);
  if (isLocalHost(name)) return "";
  if (name === PRODUCTION_APEX || name.endsWith(`.${PRODUCTION_APEX}`)) {
    return `.${PRODUCTION_APEX}`;
  }
  return "";
}

export function allTrustedOrigins(currentHref = "") {
  const hub = getHubOrigin(currentHref);
  const origins = new Set([hub, PRODUCTION_HUB_ORIGIN, "https://www.itsraecos.com"]);
  for (const row of TRAFFIC_SOURCES) {
    origins.add(getEntryOrigin(row.id, PRODUCTION_HUB_ORIGIN));
  }
  return origins;
}
