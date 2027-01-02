"use client";

import { getApps, initializeApp } from "firebase/app";
import { getMessaging, getToken, isSupported, onMessage } from "firebase/messaging";
import { apiRequest } from "@/lib/useApi";
import { syncNotificationIcon } from "@/lib/notificationIcon";
import { dispatchNotificationEvent } from "@/lib/realtime";
import { notifySuccess } from "@/lib/toast";
import { useThemeStore } from "@/store/themeStore";

function getFirebaseConfig() {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN;
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const messagingSenderId = process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID;
  const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID;

  if (!apiKey || !projectId || !messagingSenderId || !appId) {
    return null;
  }

  return {
    apiKey,
    authDomain,
    projectId,
    messagingSenderId,
    appId,
  };
}

let registeredForToken: string | null = null;

export async function registerAdminPush(accessToken: string): Promise<void> {
  if (typeof window === "undefined" || !accessToken) return;
  if (registeredForToken === accessToken) return;

  const config = getFirebaseConfig();
  if (!config) return;
  if (!("Notification" in window) || Notification.permission === "denied") {
    return;
  }

  try {
    const supported = await isSupported();
    if (!supported) return;

    const permission =
      Notification.permission === "granted"
        ? "granted"
        : await Notification.requestPermission();
    if (permission !== "granted") return;

    const app = getApps().length > 0 ? getApps()[0] : initializeApp(config);
    const messaging = getMessaging(app);
    const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;

    const swRegistration =
      "serviceWorker" in navigator
        ? await navigator.serviceWorker
            .register("/firebase-messaging-sw.js", { updateViaCache: "none" })
            .catch(() => undefined)
        : undefined;

    const theme = useThemeStore.getState();
    await syncNotificationIcon(theme.colors, theme.logoUrl);

    const fcmToken = await getToken(messaging, {
      vapidKey: vapidKey || undefined,
      serviceWorkerRegistration: swRegistration,
    });

    if (fcmToken) {
      await apiRequest("/notifications/devices", {
        method: "POST",
        headers: { "X-Device-Token": fcmToken },
        body: { platform: "web" },
      });
      registeredForToken = accessToken;
    }

    onMessage(messaging, (payload) => {
      const title =
        payload.notification?.title ?? payload.data?.title ?? "New inbox message";
      const body =
        payload.notification?.body ??
        payload.data?.body ??
        "A visitor sent a new contact message.";
      notifySuccess(title, body);
      dispatchNotificationEvent({ title, body });
    });
  } catch {
    // Graceful fallback: in-app notifications & Socket.IO continue working.
  }
}
