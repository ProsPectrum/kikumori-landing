import { NextResponse } from "next/server";

import { parseAttribution, legacyRedirectLocation } from "./lib/attribution";
import { SECURITY_HEADERS } from "./lib/securityHeaders";
import { SOURCE_COOKIE } from "./lib/trafficSources";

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

export function middleware(request) {
  const legacy = legacyRedirectLocation(request.nextUrl.pathname);
  if (legacy) {
    return withSecurity(
      NextResponse.redirect(new URL(legacy, request.nextUrl.origin), 301),
    );
  }

  const response = NextResponse.next();
  withSecurity(response);

  const parsed = parseAttribution(request.nextUrl.searchParams);
  if (parsed.sourceId) {
    response.cookies.set(SOURCE_COOKIE, parsed.sourceId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }

  if (!request.cookies.get("kiku_sid")) {
    response.cookies.set("kiku_sid", randomSessionId(), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 14,
    });
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
