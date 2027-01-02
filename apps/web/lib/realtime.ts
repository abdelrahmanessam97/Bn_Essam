"use client";

import { io, type Socket } from "socket.io-client";

const SOCKET_URL = (
  process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:5000"
).replace(/\/+$/, "");

export function connectWebSocket(onUpdate: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const socket: Socket = io(SOCKET_URL, {
    transports: ["websocket", "polling"],
    reconnectionAttempts: 8,
  });

  socket.on("content:updated", onUpdate);

  return () => {
    socket.off("content:updated", onUpdate);
    socket.disconnect();
  };
}
