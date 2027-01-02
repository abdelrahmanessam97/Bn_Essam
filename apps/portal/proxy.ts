import { NextResponse, type NextRequest } from "next/server";
import { PORTAL_SESSION_COOKIE } from "@/lib/sessionCookie";

const PUBLIC_PATHS = new Set([
  "/",
  "/forgot-password",
  "/reset-password",
  "/icon",
  "/favicon.ico",
]);
const STUDIO_PATHS = new Set([
  "/overview",
  "/inbox",
  "/languages",
  "/definitions",
  "/colors",
  "/media",
  "/motion",
  "/scroll",
  "/profile",
]);
const MISSING_PATH = "/__missing";

function isKnownStudioPath(pathname: string) {
  if (STUDIO_PATHS.has(pathname) || pathname === MISSING_PATH) return true;
  return /^\/sections\/[^/]+$/.test(pathname);
}

async function missingResponse(request: NextRequest) {
  const url = request.nextUrl.clone();
  url.pathname = MISSING_PATH;
  url.search = "";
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

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const signedIn = request.cookies.get(PORTAL_SESSION_COOKIE)?.value === "1";
  const isPublic =
    PUBLIC_PATHS.has(pathname) || pathname.startsWith("/icons/");

  if (!signedIn && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (signedIn && pathname === "/") {
    const url = request.nextUrl.clone();
    url.pathname = "/overview";
    return NextResponse.redirect(url);
  }

  if (signedIn && !isPublic && !isKnownStudioPath(pathname)) {
    return missingResponse(request);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next|.*\\..*).*)"],
};
