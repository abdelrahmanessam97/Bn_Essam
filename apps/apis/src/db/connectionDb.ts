import dns from "node:dns";
import mongoose from "mongoose";
import { env } from "../config/env.js";

export type DatabaseStatus =
  | "disconnected"
  | "connected"
  | "connecting"
  | "disconnecting";

const READY_STATE_MAP: Record<number, DatabaseStatus> = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting",
};

export function getDatabaseStatus(): DatabaseStatus {
  return READY_STATE_MAP[mongoose.connection.readyState] ?? "disconnected";
}

export default async function connectionDb(): Promise<void> {
  try {
    if (env.MONGODB_URI.startsWith("mongodb+srv://")) {
      dns.setServers(["1.1.1.1", "8.8.8.8"]);
    }
    await mongoose.connect(env.MONGODB_URI);
    console.log("MongoDB connected successfully");
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`MongoDB connection failed: ${message}`);
    process.exit(1);
  }
}
