const THEMED_ICON = "/notification-icon-theme.png";
const ICON_CACHE = "studio-notification-icon-v4";
const DYNAMIC_ICON = "/icon";
const DYNAMIC_BADGE = "/icons/32";
const ICON_SIZE = 256;
const BADGE_SIZE = 32;

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) =>
                key.startsWith("studio-notification-icon") && key !== ICON_CACHE,
            )
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type !== "STUDIO_NOTIFICATION_ICON") return;
  event.waitUntil(refreshThemedIcon());
});

function bytesToBase64(bytes) {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

async function blobToPngDataUrl(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  return `data:image/png;base64,${bytesToBase64(bytes)}`;
}

async function rasterizeToPng(response, size) {
  const blob = await response.blob();
  const type = blob.type || response.headers.get("content-type") || "";
  try {
    const bitmap = await createImageBitmap(blob);
    const canvas = new OffscreenCanvas(size, size);
    const ctx = canvas.getContext("2d");
    const scale = Math.min(size / bitmap.width, size / bitmap.height);
    const width = bitmap.width * scale;
    const height = bitmap.height * scale;
    ctx.drawImage(
      bitmap,
      (size - width) / 2,
      (size - height) / 2,
      width,
      height,
    );
    bitmap.close();
    return canvas.convertToBlob({ type: "image/png" });
  } catch {
    if (type.includes("png")) return blob;
    throw new Error("icon-raster");
  }
}

async function generatedIconResponse(path = DYNAMIC_ICON) {
  const generated = await fetch(`${path}?v=${Date.now()}`, {
    cache: "no-store",
  });
  if (!generated.ok) throw new Error("icon");
  return generated;
}

async function refreshThemedIcon() {
  try {
    const generated = await generatedIconResponse();
    const png = await rasterizeToPng(generated, ICON_SIZE);
    const cache = await caches.open(ICON_CACHE);
    await cache.put(
      THEMED_ICON,
      new Response(png, {
        headers: { "Content-Type": "image/png", "Cache-Control": "no-store" },
      }),
    );
    return png;
  } catch {
    return null;
  }
}

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.pathname !== THEMED_ICON) return;
  event.respondWith(
    caches.open(ICON_CACHE).then(async (cache) => {
      const cached = await cache.match(THEMED_ICON);
      if (cached) return cached;
      const live = await refreshThemedIcon();
      if (live) {
        return new Response(live, {
          headers: { "Content-Type": "image/png", "Cache-Control": "no-store" },
        });
      }
      return generatedIconResponse();
    }),
  );
});

async function notificationIconUrl() {
  try {
    const png = await refreshThemedIcon();
    if (png) return blobToPngDataUrl(png);
  } catch {
    // Fall through to the cached studio icon.
  }
  try {
    const cache = await caches.open(ICON_CACHE);
    const themed = await cache.match(THEMED_ICON);
    if (themed && (themed.headers.get("content-type") || "").includes("png")) {
      return blobToPngDataUrl(await themed.blob());
    }
  } catch {
    return undefined;
  }
  return undefined;
}

async function notificationBadgeUrl() {
  try {
    const generated = await generatedIconResponse(DYNAMIC_BADGE);
    const png = await rasterizeToPng(generated, BADGE_SIZE);
    return blobToPngDataUrl(png);
  } catch {
    try {
      const generated = await generatedIconResponse();
      const png = await rasterizeToPng(generated, BADGE_SIZE);
      return blobToPngDataUrl(png);
    } catch {
      return notificationIconUrl();
    }
  }
}

function asObject(value) {
  if (!value) return {};
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }
  return typeof value === "object" ? value : {};
}

function readPushPayload(raw) {
  const root = asObject(raw);
  const nested = asObject(root.data);
  const notification = asObject(root.notification);
  return {
    title:
      notification.title ||
      nested.title ||
      root.title ||
      "New inbox message",
    body:
      notification.body ||
      nested.body ||
      root.body ||
      "A visitor sent a new contact message.",
    data: Object.keys(nested).length ? nested : root,
  };
}

self.addEventListener("push", (event) => {
  if (!event.data) return;
  let raw = {};
  try {
    raw = event.data.json();
  } catch {
    raw = { title: "Admin Studio", body: event.data.text() };
  }
  const payload = readPushPayload(raw);
  event.waitUntil(
    Promise.all([notificationIconUrl(), notificationBadgeUrl()]).then(
      ([icon, badge]) =>
        self.registration.showNotification(payload.title, {
          body: payload.body,
          icon: icon || badge,
          badge: badge || icon,
          data: payload.data,
        }),
    ),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.href || "/inbox";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ("focus" in client) {
          client.focus();
          if ("navigate" in client) return client.navigate(targetUrl);
          return client;
        }
      }
      return self.clients.openWindow(targetUrl);
    }),
  );
});
