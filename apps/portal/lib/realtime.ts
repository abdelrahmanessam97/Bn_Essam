"use client";

import { io, type Socket } from "socket.io-client";
import { notifySuccess } from "@/lib/toast";
import type { NotificationItem } from "@/types/api";

const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:5000";

let socketInstance: Socket | null = null;
let activeToken: string | null = null;

export function dispatchNotificationEvent(detail?: {
  title?: string;
  body?: string;
  href?: string;
}) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("portal-notification", { detail }));
}

export function connectAdminSocket(
  accessToken: string,
  onNewNotification: (unreadCount?: number) => void,
): () => void {
  if (typeof window === "undefined" || !accessToken) return () => {};

  if (socketInstance && activeToken !== accessToken) {
    socketInstance.disconnect();
    socketInstance = null;
  }

  if (!socketInstance) {
    activeToken = accessToken;
    socketInstance = io(`${SOCKET_URL}/admin`, {
      auth: { token: accessToken },
      transports: ["websocket", "polling"],
      reconnectionAttempts: 5,
    });
  }

  const handleIncoming = (payload?: {
    title?: string;
    body?: string;
    subject?: string;
    name?: string;
    href?: string;
    unreadCount?: number;
    notification?: Pick<NotificationItem, "title" | "body">;
  }) => {
    const title =
      payload?.notification?.title ?? payload?.title ?? "New inbox message";
    const body =
      payload?.notification?.body ??
      payload?.body ??
      (payload?.name && payload?.subject
        ? `${payload.name}: ${payload.subject}`
        : "A visitor sent a new contact message.");
    onNewNotification(payload?.unreadCount);
    notifySuccess(title, body);
    dispatchNotificationEvent({ title, body, href: payload?.href });
  };

  socketInstance.on("notification:new", handleIncoming);
  socketInstance.on("message:new", handleIncoming);

  return () => {
    socketInstance?.off("notification:new", handleIncoming);
    socketInstance?.off("message:new", handleIncoming);
  };
}

export function disconnectAdminSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
    activeToken = null;
  }
}
