import { attributionFromHostAndQuery, parseAttribution } from "./attribution.js";
import { SOURCE_COOKIE, isKnownSourceId } from "./trafficSources.js";

function first(value) {
  if (Array.isArray(value)) return value[0] || "";
  return value || "";
}

function searchFromParams(searchParams) {
  if (!searchParams) return new URLSearchParams();
  if (typeof searchParams.get === "function") return searchParams;

  const search = new URLSearchParams();
  for (const key of [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "source",
    "src",
    "account",
    "source_account",
    "campaign",
    "medium",
  ]) {
    const value = first(searchParams[key]);
    if (value) search.set(key, value);
  }
  return search;
}

export function resolveAttribution({
  searchParams,
  cookieValue,
  hostname = "",
} = {}) {
  const parsed = attributionFromHostAndQuery(
    hostname,
    searchFromParams(searchParams),
  );
  if (parsed.sourceId) return parsed;
  if (isKnownSourceId(cookieValue)) {
    return parseAttribution(new URLSearchParams({ src: cookieValue }));
  }
  return parsed;
}

export function resolveSourceId(input = {}) {
  return resolveAttribution(input).sourceId;
}

export { SOURCE_COOKIE };
