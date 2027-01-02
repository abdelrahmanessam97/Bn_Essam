export const LOCALE_STORAGE_KEY = "portfolio_locale";
export const LOCALE_COOKIE_KEY = "portfolio_locale";
export const DEFAULT_LOCALE = "en";

const LOCALE_SEGMENT = /^[a-z]{2}(?:-[a-z0-9]{2,8})?$/i;
const RTL_LANGUAGES = new Set([
  "ar",
  "he",
  "iw",
  "fa",
  "ur",
  "ps",
  "sd",
  "ug",
  "yi",
  "dv",
  "ckb",
]);

export function localeDirection(code: string): "ltr" | "rtl" {
  const [base = code, variant] = code.trim().toLowerCase().split("-");
  if (variant === "arab" || variant === "nkoo") return "rtl";
  if (variant === "latn") return "ltr";
  return RTL_LANGUAGES.has(base) ? "rtl" : "ltr";
}

export function isLocaleSegment(value: string | undefined | null): boolean {
  return Boolean(value && LOCALE_SEGMENT.test(value));
}

export function localeFromPath(pathname: string): string | null {
  const first = pathname.split("/").filter(Boolean)[0];
  return isLocaleSegment(first) ? first.toLowerCase() : null;
}

export function stripLocale(pathname: string): string {
  const parts = pathname.split("/").filter(Boolean);
  if (parts[0] && isLocaleSegment(parts[0])) {
    const rest = parts.slice(1).join("/");
    return rest ? `/${rest}` : "/";
  }
  return pathname || "/";
}

export function withLocale(href: string, locale: string): string {
  if (href.startsWith("/#")) {
    return `/${locale}/${href.slice(1)}`;
  }
  if (!href.startsWith("/") || href.startsWith("//")) {
    return href;
  }

  const hashIndex = href.indexOf("#");
  const queryIndex = href.indexOf("?");
  const cut =
    hashIndex >= 0 && queryIndex >= 0
      ? Math.min(hashIndex, queryIndex)
      : Math.max(hashIndex, queryIndex);
  const path = cut >= 0 ? href.slice(0, cut) : href;
  const suffix = cut >= 0 ? href.slice(cut) : "";
  const bare = stripLocale(path || "/");
  const localized = bare === "/" ? `/${locale}` : `/${locale}${bare}`;
  if (!suffix) return localized;
  if (suffix.startsWith("#")) return `${localized}/${suffix}`;
  return `${localized}${suffix}`;
}

export function persistLocale(code: string) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LOCALE_STORAGE_KEY, code);
  document.cookie = `${LOCALE_COOKIE_KEY}=${encodeURIComponent(code)};path=/;max-age=31536000;samesite=lax`;
}

export function readStoredLocale(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(LOCALE_STORAGE_KEY);
}

export function readLocaleCookie(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${LOCALE_COOKIE_KEY}=`));
  if (!match) return null;
  return decodeURIComponent(match.slice(LOCALE_COOKIE_KEY.length + 1));
}
