import type { CSSProperties } from "react";
import type { ThemeColors } from "@/types/api";

export const WEB_THEME_STORAGE_KEY = "ae-web-theme-colors";
export const WEB_LOGO_STORAGE_KEY = "ae-web-logo-url";

const FALLBACK_COLORS: ThemeColors = {
  bg: "#050507",
  surface: "#111113",
  ink: "#E2E0E0",
  muted: "#A1A1AA",
  border: "rgba(226,224,224,0.16)",
  accent: "#FE6601",
};

export function parseHexLuminance(color: string): number | null {
  const hex = color.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/.test(hex)) return null;
  const full =
    hex.length === 3
      ? hex
          .split("")
          .map((c) => c + c)
          .join("")
      : hex;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function isLightTheme(colors: ThemeColors): boolean {
  const lum = parseHexLuminance(colors.bg);
  return lum !== null && lum > 0.42;
}

export function primaryForegroundFor(accent: string): string {
  const accentLum = parseHexLuminance(accent);
  return accentLum !== null && accentLum < 0.42 ? "#ffffff" : "#09090b";
}

function safeCssValue(value: string): string | null {
  const trimmed = value.trim();
  return /^[#a-zA-Z0-9(),.%\s/+-]+$/.test(trimmed) ? trimmed : null;
}

export function themeCssVars(colors: ThemeColors): Record<string, string> {
  const vars: Record<string, string> = {};
  const assign = (name: string, value: string) => {
    const safe = safeCssValue(value);
    if (safe) vars[name] = safe;
  };

  assign("--background", colors.bg);
  assign("--card", colors.surface);
  assign("--popover", colors.surface);
  assign("--foreground", colors.ink);
  assign("--card-foreground", colors.ink);
  assign("--popover-foreground", colors.ink);
  assign("--muted-foreground", colors.muted);
  assign("--border", colors.border);
  assign("--input", colors.border);
  assign("--primary", colors.accent);
  assign("--ring", colors.accent);
  assign("--primary-foreground", primaryForegroundFor(colors.accent));
  return vars;
}

export function themeCssText(colors: ThemeColors): string {
  const body = Object.entries(themeCssVars(colors))
    .map(([name, value]) => `${name}:${value}`)
    .join(";");
  const scheme = isLightTheme(colors) ? "light" : "dark";
  return `:root{${body};color-scheme:${scheme}}`;
}

export function themeHtmlStyle(colors: ThemeColors): CSSProperties {
  return {
    ...themeCssVars(colors),
    backgroundColor: colors.bg,
    color: colors.ink,
    colorScheme: isLightTheme(colors) ? "light" : "dark",
  } as CSSProperties;
}

export function buildBrandLogoSvg(colors: ThemeColors): string {
  const accent = colors.accent || FALLBACK_COLORS.accent;
  const bg = colors.bg || FALLBACK_COLORS.bg;
  const ink = colors.ink || FALLBACK_COLORS.ink;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none"><defs><linearGradient id="g" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="${accent}" stop-opacity="0.38"/><stop offset="100%" stop-color="${bg}" stop-opacity="0.98"/></linearGradient></defs><rect x="2.5" y="2.5" width="43" height="43" rx="12" fill="url(#g)" stroke="${ink}" stroke-opacity="0.26" stroke-width="1.5"/><circle cx="24" cy="24" r="19" stroke="${accent}" stroke-opacity="0.52" stroke-width="1.1" stroke-dasharray="5 5"/><path d="M10.5 34.5L19.5 13.5H23.2L28.2 26" stroke="${accent}" stroke-opacity="0.48" stroke-width="3.2" stroke-linecap="square" transform="translate(1.4,1.4)"/><path d="M10.5 34.5L19.5 13.5H23.2L28.2 26" stroke="${ink}" stroke-width="3.1" stroke-linecap="square"/><path d="M14 27.5H23.5" stroke="${accent}" stroke-width="2.8" stroke-linecap="square"/><path d="M37.5 14.5H28.8V33.5H37.5" stroke="${ink}" stroke-width="3.1" stroke-linecap="square"/><path d="M28.8 24H35.8" stroke="${accent}" stroke-width="2.8" stroke-linecap="square"/><circle cx="38" cy="14.5" r="2.8" fill="${accent}"/></svg>`;
}

export function brandFaviconHref(
  colors: ThemeColors,
  logoUrl?: string | null,
): string {
  if (logoUrl) return logoUrl;
  return `data:image/svg+xml,${encodeURIComponent(buildBrandLogoSvg(colors))}`;
}

let lastIconHref = "";
let lastIconType = "image/png";
let iconObserver: MutationObserver | null = null;

function iconLinks() {
  return [
    ...document.querySelectorAll<HTMLLinkElement>(
      'link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]',
    ),
  ];
}

function paintIconLink(link: HTMLLinkElement, href: string, type: string) {
  link.type = type;
  link.href = href;
  link.setAttribute("data-dynamic-theme", "true");
}

function ensureIconRel(rel: string) {
  if (document.querySelector(`link[rel="${rel}"]`)) return;
  const link = document.createElement("link");
  link.rel = rel;
  document.head.appendChild(link);
}

function watchIconLinks() {
  if (iconObserver || typeof MutationObserver === "undefined" || !document.head) {
    return;
  }
  iconObserver = new MutationObserver(() => {
    if (!lastIconHref) return;
    const stale = iconLinks().some((el) => {
      if (el.getAttribute("data-dynamic-theme") !== "true") return true;
      const href = el.getAttribute("href") || "";
      const rel = el.getAttribute("rel") || "";
      if (rel.includes("apple-touch-icon")) return href !== lastIconHref;
      return !href.startsWith("/favicon.ico");
    });
    if (stale) applyIconLinks(lastIconHref, lastIconType);
  });
  iconObserver.observe(document.head, { childList: true, subtree: true });
}

function applyIconLinks(href: string, type: string) {
  lastIconHref = href;
  lastIconType = type;
  ensureIconRel("icon");
  ensureIconRel("shortcut icon");
  ensureIconRel("apple-touch-icon");
  const stamp = Date.now();
  const icoHref = `/favicon.ico?v=${stamp}`;
  iconLinks().forEach((link) => {
    const rel = link.getAttribute("rel") || "";
    if (rel.includes("apple-touch-icon")) {
      paintIconLink(link, href, type);
      return;
    }
    paintIconLink(link, icoHref, "image/x-icon");
  });
  watchIconLinks();
}

function updateDynamicFavicon() {
  if (typeof document === "undefined") return;
  applyIconLinks(`/icon?v=${Date.now()}`, "image/png");
}

export function applyPortfolioThemeDom(
  colors: ThemeColors,
  logoUrl?: string | null,
): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const vars = themeCssVars(colors);

  for (const [name, value] of Object.entries(vars)) {
    root.style.setProperty(name, value);
  }

  const light = isLightTheme(colors);
  root.classList.toggle("dark", !light);
  root.style.colorScheme = light ? "light" : "dark";
  root.style.backgroundColor = colors.bg;
  root.style.color = colors.ink;

  updateDynamicFavicon();

  try {
    window.localStorage.setItem(WEB_THEME_STORAGE_KEY, JSON.stringify(colors));
    if (logoUrl) window.localStorage.setItem(WEB_LOGO_STORAGE_KEY, logoUrl);
    else window.localStorage.removeItem(WEB_LOGO_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function readStoredThemeColors(): ThemeColors | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(WEB_THEME_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ThemeColors>;
    if (
      !parsed.bg ||
      !parsed.surface ||
      !parsed.ink ||
      !parsed.muted ||
      !parsed.border ||
      !parsed.accent
    ) {
      return null;
    }
    return {
      bg: parsed.bg,
      surface: parsed.surface,
      ink: parsed.ink,
      muted: parsed.muted,
      border: parsed.border,
      accent: parsed.accent,
    };
  } catch {
    return null;
  }
}

export function readStoredLogoUrl(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(WEB_LOGO_STORAGE_KEY);
  } catch {
    return null;
  }
}

export { FALLBACK_COLORS as WEB_FALLBACK_THEME_COLORS };
