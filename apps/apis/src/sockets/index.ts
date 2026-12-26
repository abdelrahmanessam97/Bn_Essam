import type { Server as HttpServer } from "node:http";

export interface ContentUpdatedEvent {
  resource: "content" | "theme";
  updatedAt: string;
}

export function startSocketServer(_server: HttpServer): void {}
export async function closeSocketServer(): Promise<void> {}
export function emitNewNotification(_adminId: string, _event: unknown): void {}
export function emitContentUpdated(_event: ContentUpdatedEvent): void {}
export function disconnectAdminSockets(_adminId: string): void {}
