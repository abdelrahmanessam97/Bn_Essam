import { NextResponse, type NextRequest } from "next/server";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_KEY,
  isLocaleSegment,
  stripLocale,
} from "@/lib/localePath";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api"
).replace(/\/+$/, "");

const PORTFOLIO_PAGES = new Set(["about", "contact", "projects"]);
const MISSING_SEGMENT = "__missing";

async function fetchEnabledLocales(): Promise<string[]> {
  try {
    const response = await fetch(`${API_BASE}/web/languages?page=1&limit=100`);
    if (!response.ok) return [];
    const payload = (await response.json()) as {
      data?: Array<{ code?: string; enabled?: boolean }>;
    };
    return (payload.data ?? [])
      .filter((language) => language.enabled !== false && language.code)
      .map((language) => String(language.code).toLowerCase());
  } catch {
    return [];
  }
}

function matchEnabled(code: string | undefined, enabled: string[]): string | null {
  if (!code) return null;
  const lower = code.toLowerCase();
  if (enabled.length === 0) {
    return isLocaleSegment(lower) ? lower : null;
  }
  if (enabled.includes(lower)) return lower;
  const base = lower.split("-")[0] ?? lower;
  return enabled.includes(base) ? base : null;
}

function pickLocale(request: NextRequest, enabled: string[]): string {
  const cookie = matchEnabled(
    request.cookies.get(LOCALE_COOKIE_KEY)?.value,
    enabled,
  );
  if (cookie) return cookie;

  const header = request.headers.get("accept-language") ?? "";
  for (const part of header.split(",")) {
    const tag = part.trim().split(";")[0]?.trim().toLowerCase();
    const matched = matchEnabled(tag, enabled) ?? matchEnabled(tag?.slice(0, 2), enabled);
    if (matched) return matched;
  }

  return matchEnabled(DEFAULT_LOCALE, enabled) ?? enabled[0] ?? DEFAULT_LOCALE;
}

function redirectToLocale(request: NextRequest, locale: string, pathname: string) {
  const url = request.nextUrl.clone();
  const bare = stripLocale(pathname);
  url.pathname = bare === "/" ? `/${locale}` : `/${locale}${bare}`;
  return NextResponse.redirect(url);
}

async function missingResponse(request: NextRequest, locale: string) {
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}/${MISSING_SEGMENT}`;
  try {
    const headers = new Headers(request.headers);
    headers.delete("host");
    headers.set("accept-encoding", "identity");
    const rendered = await fetch(url, { headers, redirect: "manual" });
    const responseHeaders = new Headers(rendered.headers);
    responseHeaders.delete("content-encoding");
    responseHeaders.delete("content-length");
    responseHeaders.delete("transfer-encoding");
    responseHeaders.delete("x-middleware-rewrite");
    return new NextResponse(rendered.body, {
      status: 404,
      statusText: "Not Found",
      headers: responseHeaders,
    });
  } catch {
    return NextResponse.rewrite(url);
  }
}

async function projectIsMissing(slug: string) {
  try {
    const response = await fetch(
      `${API_BASE}/web/projects/${encodeURIComponent(slug)}`,
      { cache: "no-store" },
    );
    return response.status === 404;
  } catch {
    return false;
  }
}

async function continueLocaleRoute(request: NextRequest, locale: string) {
  const parts = request.nextUrl.pathname.split("/").filter(Boolean);
  const rest = parts.slice(1);

  if (rest[0] === MISSING_SEGMENT) return NextResponse.next();
  if (rest.length === 0) return NextResponse.next();
  if (rest.length === 1 && PORTFOLIO_PAGES.has(rest[0])) {
    return NextResponse.next();
  }
  if (rest.length === 2 && rest[0] === "projects" && rest[1]) {
    if (await projectIsMissing(rest[1])) return missingResponse(request, locale);
    return NextResponse.next();
  }

  return missingResponse(request, locale);
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/icon" || pathname === "/favicon.ico") {
    return NextResponse.next();
  }
  const first = pathname.split("/").filter(Boolean)[0];
  const enabled = await fetchEnabledLocales();

  if (isLocaleSegment(first)) {
    const locale = first.toLowerCase();
    if (enabled.length === 0 || enabled.includes(locale)) {
      return continueLocaleRoute(request, locale);
    }
    return redirectToLocale(request, pickLocale(request, enabled), pathname);
  }

  return redirectToLocale(request, pickLocale(request, enabled), pathname);
}

export const config = {
  matcher: ["/((?!_next|.*\\..*).*)"],
};
