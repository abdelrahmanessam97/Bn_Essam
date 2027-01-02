import type { ThemeColors } from "@/types/api";

export const DEFAULT_THEME_COLORS: ThemeColors = {
  bg: "#09090B",
  surface: "#111113",
  ink: "#F4F4F5",
  muted: "#A1A1AA",
  border: "rgba(244,244,245,0.14)",
  accent: "#FE6601",
};

export function parseRgb(value: string): { r: number; g: number; b: number } {
  const raw = String(value || "").trim();
  const rgbMatch = raw.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgbMatch) {
    return {
      r: Number(rgbMatch[1]),
      g: Number(rgbMatch[2]),
      b: Number(rgbMatch[3]),
    };
  }
  let hex = raw.replace("#", "");
  if (hex.length === 3) {
    hex = hex
      .split("")
      .map((ch) => ch + ch)
      .join("");
  }
  const parsed = Number.parseInt(hex.slice(0, 6), 16);
  if (!hex || Number.isNaN(parsed)) {
    return { r: 244, g: 244, b: 245 };
  }
  return {
    r: (parsed >> 16) & 255,
    g: (parsed >> 8) & 255,
    b: parsed & 255,
  };
}

export function colorLuminance(value: string): number {
  const { r, g, b } = parseRgb(value);
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastForeground(bgValue: string): string {
  return colorLuminance(bgValue) > 0.22 ? "#09090B" : "#F8FAFC";
}

export function buildBrandLogoSvg(colors: ThemeColors): string {
  const accent = colors.accent || "#FE6601";
  const bg = colors.bg || "#050507";
  const ink = colors.ink || "#F4F4F5";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none">
    <defs>
      <linearGradient id="g" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.34"/>
        <stop offset="100%" stop-color="${bg}" stop-opacity="0.98"/>
      </linearGradient>
    </defs>
    <rect x="2.5" y="2.5" width="43" height="43" rx="12" fill="url(#g)" stroke="${ink}" stroke-opacity="0.26" stroke-width="1.4"/>
    <circle cx="24" cy="24" r="19" stroke="${accent}" stroke-opacity="0.48" stroke-width="1" stroke-dasharray="5 5"/>
    <path d="M10.5 34.5L19.5 13.5H23.2L28.2 26" stroke="${accent}" stroke-opacity="0.45" stroke-width="3.2" stroke-linecap="square" transform="translate(1.4,1.4)"/>
    <path d="M10.5 34.5L19.5 13.5H23.2L28.2 26" stroke="${ink}" stroke-width="3.1" stroke-linecap="square"/>
    <path d="M14 27.5H23.5" stroke="${accent}" stroke-width="2.8" stroke-linecap="square"/>
    <path d="M37.5 14.5H28.8V33.5H37.5" stroke="${ink}" stroke-width="3.1" stroke-linecap="square"/>
    <path d="M28.8 24H35.8" stroke="${accent}" stroke-width="2.8" stroke-linecap="square"/>
    <circle cx="38" cy="14.5" r="2.8" fill="${accent}"/>
  </svg>`;
}

let lastAppliedKey = "";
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

function ensurePngIcon32() {
  if (document.querySelector('link[rel="icon"][sizes="32x32"]')) return;
  const link = document.createElement("link");
  link.rel = "icon";
  link.sizes = "32x32";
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
      if (el.getAttribute("sizes") === "32x32") return !href.startsWith("/icons/32");
      if (el.getAttribute("sizes") === "192x192") return !href.startsWith("/icon");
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
  ensurePngIcon32();
  const stamp = Date.now();
  const icoHref = `/favicon.ico?v=${stamp}`;
  const png32 = `/icons/32?v=${stamp}`;
  iconLinks().forEach((link) => {
    const rel = link.getAttribute("rel") || "";
    if (rel.includes("apple-touch-icon")) {
      paintIconLink(link, href, type);
      return;
    }
    if (link.getAttribute("sizes") === "32x32") {
      paintIconLink(link, png32, "image/png");
      return;
    }
    if (link.getAttribute("sizes") === "192x192") {
      paintIconLink(link, href, type);
      return;
    }
    paintIconLink(link, icoHref, "image/x-icon");
  });
  watchIconLinks();
}

function syncThemeBrowserAssets(
  colors: ThemeColors,
  logoUrl?: string | null,
): void {
  if (typeof document === "undefined") return;
  applyIconLinks(`/icon?v=${Date.now()}`, "image/png");

  void import("@/lib/notificationIcon").then((mod) => {
    void mod.syncNotificationIcon(colors, logoUrl);
  });
}

export function applyStudioThemeToDom(
  colors: ThemeColors,
  logoUrl?: string | null,
  _options?: { immediateAssets?: boolean },
): void {
  if (typeof document === "undefined") return;
  const nextKey = `${colors.bg}|${colors.surface}|${colors.ink}|${colors.muted}|${colors.border}|${colors.accent}|${logoUrl ?? ""}`;
  if (nextKey !== lastAppliedKey) {
    lastAppliedKey = nextKey;
    const root = document.documentElement;
    const isLight = colorLuminance(colors.bg) > 0.42;
    const onPrimary = contrastForeground(colors.accent);
    const inkRgb = parseRgb(colors.ink);
    const subtleFill = isLight
      ? `rgba(${inkRgb.r}, ${inkRgb.g}, ${inkRgb.b}, 0.055)`
      : `rgba(${inkRgb.r}, ${inkRgb.g}, ${inkRgb.b}, 0.07)`;
    const accentFill = isLight
      ? `rgba(${inkRgb.r}, ${inkRgb.g}, ${inkRgb.b}, 0.08)`
      : `rgba(${inkRgb.r}, ${inkRgb.g}, ${inkRgb.b}, 0.1)`;
    const sidebarBg = isLight
      ? `color-mix(in srgb, ${colors.surface} 72%, ${colors.bg})`
      : `color-mix(in srgb, ${colors.surface} 65%, ${colors.bg})`;

    root.classList.toggle("dark", !isLight);
    root.style.colorScheme = isLight ? "light" : "dark";

    root.style.setProperty("--background", colors.bg);
    root.style.setProperty("--foreground", colors.ink);
    root.style.setProperty("--card", colors.surface);
    root.style.setProperty("--card-foreground", colors.ink);
    root.style.setProperty("--popover", colors.surface);
    root.style.setProperty("--popover-foreground", colors.ink);
    root.style.setProperty("--primary", colors.accent);
    root.style.setProperty("--primary-foreground", onPrimary);
    root.style.setProperty("--ring", colors.accent);
    root.style.setProperty("--muted", subtleFill);
    root.style.setProperty("--muted-foreground", colors.muted);
    root.style.setProperty("--secondary", subtleFill);
    root.style.setProperty("--secondary-foreground", colors.ink);
    root.style.setProperty("--accent", accentFill);
    root.style.setProperty("--accent-foreground", colors.ink);
    root.style.setProperty("--border", colors.border);
    root.style.setProperty("--input", colors.border);
    root.style.setProperty("--chart-1", colors.accent);
    root.style.setProperty("--sidebar", sidebarBg);
    root.style.setProperty("--sidebar-foreground", colors.ink);
    root.style.setProperty("--sidebar-primary", colors.accent);
    root.style.setProperty("--sidebar-primary-foreground", onPrimary);
    root.style.setProperty("--sidebar-accent", accentFill);
    root.style.setProperty("--sidebar-accent-foreground", colors.ink);
    root.style.setProperty("--sidebar-border", colors.border);
    root.style.setProperty("--sidebar-ring", colors.accent);
  }

  syncThemeBrowserAssets(colors, logoUrl);
}
