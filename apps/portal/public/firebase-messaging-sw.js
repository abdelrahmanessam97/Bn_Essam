const NOTIFICATION_ICON = "/notification-icon.png";
const THEMED_ICON = "/notification-icon-theme.png";
const THEMED_ICON_VERSION = "/notification-icon-theme-version";
const ICON_CACHE = "studio-notification-icon";

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.pathname !== THEMED_ICON) return;
  event.respondWith(
    caches.open(ICON_CACHE).then(async (cache) => {
      const cached = await cache.match(THEMED_ICON);
      if (cached) return cached;
      return fetch(NOTIFICATION_ICON);
    }),
  );
});

function bytesToBase64(bytes) {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

async function notificationIconUrl() {
  try {
    const cache = await caches.open(ICON_CACHE);
    const themed = await cache.match(THEMED_ICON);
    if (themed) {
      const bytes = new Uint8Array(await themed.arrayBuffer());
      return `data:image/png;base64,${bytesToBase64(bytes)}`;
    }
  } catch {
    // Fall through to the static studio icon.
  }
  return new URL(NOTIFICATION_ICON, self.location.origin).href;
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
    notificationIconUrl().then((icon) =>
      self.registration.showNotification(payload.title, {
        body: payload.body,
        icon,
        badge: icon,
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
