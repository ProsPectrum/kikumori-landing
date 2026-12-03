import { NextResponse } from "next/server";

import {
  attributionFromHostAndQuery,
  canonicalAttributionParams,
  legacyRedirectLocation,
} from "./lib/attribution";
import { classifyHostname, cookieDomainForHost, getHubOrigin } from "./lib/hosts";
import { SECURITY_HEADERS } from "./lib/securityHeaders";
import { SOURCE_COOKIE, legacySourceIdFromPathname } from "./lib/trafficSources";

function randomSessionId() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function withSecurity(response) {
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    response.headers.set(key, value);
  }
  return response;
}

function applyCookies(request, response, sourceId) {
  const domain = cookieDomainForHost(request.headers.get("host") || "");
  const cookie = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
    ...(domain ? { domain } : {}),
  };

  if (sourceId) {
    response.cookies.set(SOURCE_COOKIE, sourceId, cookie);
  }

  if (!request.cookies.get("kiku_sid")) {
    response.cookies.set("kiku_sid", randomSessionId(), {
      ...cookie,
      maxAge: 60 * 60 * 24 * 14,
    });
  }
}

export function middleware(request) {
  const host = request.headers.get("host") || "";
  const classified = classifyHostname(host);
  const path = request.nextUrl.pathname;
  const requestUrl = request.url;

  const legacy = legacyRedirectLocation(path, requestUrl);
  if (legacy) {
    const response = NextResponse.redirect(legacy, 301);
    applyCookies(
      request,
      response,
      classified.sourceId || legacySourceIdFromPathname(path),
    );
    return withSecurity(response);
  }

  const parsed = attributionFromHostAndQuery(host, request.nextUrl.searchParams);
  const hub = getHubOrigin(requestUrl);
  const params = canonicalAttributionParams(parsed.sourceId, request.nextUrl.searchParams);
  const query = params.toString();
  const querySuffix = query ? `?${query}` : "";

  if (classified.kind === "hub" && path === "/") {
    const dest = new URL(`/links${querySuffix}`, hub);
    const response = NextResponse.redirect(dest, 302);
    applyCookies(request, response, parsed.sourceId);
    return withSecurity(response);
  }

  if (classified.kind === "entry") {
    if (/^\/(links|privacy|terms|report|stats)(\/|$)/.test(path)) {
      const dest = new URL(`${path}${querySuffix || request.nextUrl.search}`, hub);
      const response = NextResponse.redirect(dest, 302);
      applyCookies(request, response, parsed.sourceId);
      return withSecurity(response);
    }
  }

  const response = NextResponse.next();
  applyCookies(request, response, parsed.sourceId);
  return withSecurity(response);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
