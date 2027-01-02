import { buildBrandLogoSvg } from "@/lib/themeDom";
import type { ThemeColors } from "@/types/api";

export const NOTIFICATION_ICON_CACHE = "studio-notification-icon-v4";
export const NOTIFICATION_ICON_PATH = "/notification-icon-theme.png";
const NOTIFICATION_ICON_VERSION_PATH = "/notification-icon-theme-version";
const NOTIFICATION_ICON_KEY_PATH = "/notification-icon-theme-key";
const ICON_SIZE = 256;

let lastKey = "";
let inflight: Promise<void> | null = null;
let pendingSync: { colors: ThemeColors; logoUrl?: string | null } | null = null;

function iconKey(colors: ThemeColors, logoUrl?: string | null): string {
  return JSON.stringify({
    accent: colors.accent,
    bg: colors.bg,
    ink: colors.ink,
    logoUrl: logoUrl || "",
  });
}

function loadImage(src: string, cors = false): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    if (cors) image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("icon-image"));
    image.src = src;
  });
}

function canvasBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("icon-blob"));
    }, "image/png");
  });
}

function paintTile(
  ctx: CanvasRenderingContext2D,
  colors: ThemeColors,
): void {
  ctx.fillStyle = colors.bg || "#09090B";
  ctx.fillRect(0, 0, ICON_SIZE, ICON_SIZE);
}

async function drawBrandIcon(colors: ThemeColors): Promise<Blob> {
  const svg = buildBrandLogoSvg(colors);
  const image = await loadImage(
    `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
  );
  const canvas = document.createElement("canvas");
  canvas.width = ICON_SIZE;
  canvas.height = ICON_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("icon-canvas");
  paintTile(ctx, colors);
  ctx.drawImage(image, 0, 0, ICON_SIZE, ICON_SIZE);
  return canvasBlob(canvas);
}

async function drawUploadedLogo(
  logoUrl: string,
  colors: ThemeColors,
): Promise<Blob> {
  const image = await loadImage(logoUrl, true);
  const canvas = document.createElement("canvas");
  canvas.width = ICON_SIZE;
  canvas.height = ICON_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("icon-canvas");
  paintTile(ctx, colors);
  const pad = 28;
  const box = ICON_SIZE - pad * 2;
  const scale = Math.min(box / image.width, box / image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  ctx.drawImage(image, (ICON_SIZE - width) / 2, (ICON_SIZE - height) / 2, width, height);
  return canvasBlob(canvas);
}

async function renderNotificationIcon(
  colors: ThemeColors,
  logoUrl?: string | null,
): Promise<Blob> {
  if (logoUrl) {
    try {
      return await drawUploadedLogo(logoUrl, colors);
    } catch {
      return drawBrandIcon(colors);
    }
  }
  return drawBrandIcon(colors);
}

async function ensureMessagingWorker(): Promise<void> {
  if (!("serviceWorker" in navigator)) return;
  try {
    await navigator.serviceWorker.register("/firebase-messaging-sw.js", {
      updateViaCache: "none",
    });
  } catch {
    // Push registration still continues through the existing Firebase path.
  }
}

export async function syncNotificationIcon(
  colors: ThemeColors,
  logoUrl?: string | null,
): Promise<void> {
  if (typeof window === "undefined" || !("caches" in window)) return;
  const key = iconKey(colors, logoUrl);
  if (inflight) {
    if (key !== lastKey) {
      pendingSync = { colors, logoUrl };
    }
    return inflight;
  }
  if (key === lastKey) {
    const cache = await caches.open(NOTIFICATION_ICON_CACHE);
    const existing = await cache.match(NOTIFICATION_ICON_PATH);
    if (existing) return;
  }

  inflight = (async () => {
    try {
      const blob = await renderNotificationIcon(colors, logoUrl);
      const version = String(Date.now());
      const cache = await caches.open(NOTIFICATION_ICON_CACHE);
      await cache.put(
        NOTIFICATION_ICON_PATH,
        new Response(blob, {
          headers: {
            "Content-Type": "image/png",
            "Cache-Control": "no-store",
          },
        }),
      );
      await cache.put(
        NOTIFICATION_ICON_VERSION_PATH,
        new Response(version, {
          headers: { "Content-Type": "text/plain", "Cache-Control": "no-store" },
        }),
      );
      await cache.put(
        NOTIFICATION_ICON_KEY_PATH,
        new Response(key, {
          headers: { "Content-Type": "text/plain", "Cache-Control": "no-store" },
        }),
      );
      lastKey = key;
      await ensureMessagingWorker();
      const registration = await navigator.serviceWorker?.getRegistration(
        "/firebase-messaging-sw.js",
      );
      registration?.active?.postMessage({
        type: "STUDIO_NOTIFICATION_ICON",
        version,
        key,
      });
    } catch {
      lastKey = "";
    } finally {
      inflight = null;
      const next = pendingSync;
      pendingSync = null;
      if (next && iconKey(next.colors, next.logoUrl) !== lastKey) {
        void syncNotificationIcon(next.colors, next.logoUrl);
      }
    }
  })();

  return inflight;
}
