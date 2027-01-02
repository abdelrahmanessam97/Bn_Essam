import type { Server as HttpServer } from "node:http";
import { Server, type Socket } from "socket.io";
import { env } from "../config/env.js";
import { verifyAdminToken } from "../middleware/auth.js";
import type { NewNotificationEvent } from "../modules/notifications/notifications.types.js";
import { resolveLanguage, translate } from "../utils/i18n/index.js";

const ADMIN_NAMESPACE = "/admin";
// longer timers overflow in Node.js and fire immediately
const MAX_TIMER_MS = 2_147_483_647;

export interface ContentUpdatedEvent {
  resource: "content" | "theme" | "projects" | "languages" | "media";
  updatedAt: string;
}

let io: Server | null = null;

function adminRoom(adminId: string): string {
  return `admin:${adminId}`;
}

async function authenticateSocket(
  socket: Socket,
  next: (error?: Error) => void,
): Promise<void> {
  try {
    const token: unknown = socket.handshake.auth.token;
    if (typeof token !== "string" || !token) {
      throw new Error("Missing access token");
    }

    const { admin, expiresAt } = await verifyAdminToken(token);
    socket.data.adminId = admin.id;
    socket.data.expiresAt = expiresAt;
    next();
  } catch {
    const language = resolveLanguage(
      socket.handshake.query.lang,
      socket.handshake.headers["accept-language"],
    );
    next(new Error(translate(language, "errors.auth.required")));
  }
}

function handleAdminConnection(socket: Socket): void {
  void socket.join(adminRoom(socket.data.adminId));

  const remainingMs = socket.data.expiresAt - Date.now();
  const timer = setTimeout(
    () => socket.disconnect(true),
    Math.min(Math.max(remainingMs, 0), MAX_TIMER_MS),
  );
  socket.on("disconnect", () => clearTimeout(timer));
}

export function startSocketServer(server: HttpServer): void {
  io = new Server(server, {
    cors: { origin: env.CORS_ORIGINS, credentials: true },
    // CORS does not cover WebSocket connections, so check the origin here too
    allowRequest: (req, callback) => {
      const { origin } = req.headers;
      callback(null, !origin || env.CORS_ORIGINS.includes(origin));
    },
  });

  // the default namespace is public and only receives content:updated
  const adminNamespace = io.of(ADMIN_NAMESPACE);
  adminNamespace.use((socket, next) => {
    void authenticateSocket(socket, next);
  });
  adminNamespace.on("connection", handleAdminConnection);
}

// also closes the HTTP server
export async function closeSocketServer(): Promise<void> {
  await io?.close();
  io = null;
}

export function emitNewNotification(
  adminId: string,
  event: NewNotificationEvent,
): void {
  io?.of(ADMIN_NAMESPACE)
    .to(adminRoom(adminId))
    .emit("notification:new", event);
}

export function emitContentUpdated(event: ContentUpdatedEvent): void {
  io?.emit("content:updated", event);
  io?.of(ADMIN_NAMESPACE).emit("content:updated", event);
}

export function disconnectAdminSockets(adminId: string): void {
  io?.of(ADMIN_NAMESPACE).in(adminRoom(adminId)).disconnectSockets(true);
}
