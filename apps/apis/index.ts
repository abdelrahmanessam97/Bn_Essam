import http from "node:http";
import express from "express";
import mongoose from "mongoose";
import { env } from "./src/config/env.js";
import bootstrap from "./src/app.controller.js";
import { startCleanupJob, stopCleanupJob } from "./src/jobs/cleanup.js";
import { closeSocketServer, startSocketServer } from "./src/sockets/index.js";

const app = express();
const server = http.createServer(app);

await bootstrap(app);
startSocketServer(server);
startCleanupJob();

const LISTEN_RETRY_DELAY_MS = 1000;
const MAX_LISTEN_RETRIES = 5;
let listenAttempts = 0;

server.on("error", (error: NodeJS.ErrnoException) => {
  if (error.code === "EADDRINUSE" && listenAttempts < MAX_LISTEN_RETRIES) {
    listenAttempts += 1;
    console.warn(
      `Port ${env.PORT} is already in use. Retrying in ${LISTEN_RETRY_DELAY_MS / 1000}s (${listenAttempts}/${MAX_LISTEN_RETRIES})...`,
    );
    setTimeout(() => server.listen(env.PORT), LISTEN_RETRY_DELAY_MS);
    return;
  }

  if (error.code === "EADDRINUSE") {
    console.error(
      `Port ${env.PORT} is already in use by another process. Stop the process that is using port ${env.PORT}, or set a different PORT in apps/apis/.env, then start the API again.`,
    );
  } else {
    console.error("HTTP server failed to start:", error);
  }

  void mongoose.disconnect().finally(() => process.exit(1));
});

server.listen(env.PORT, () => {
  console.log(`API listening on port ${env.PORT} (${env.API_BASE_URL})`);
  if (env.API_DOCS_ENABLED) {
    console.log(`Swagger UI available at ${env.API_BASE_URL}/api/docs`);
  }
});

async function shutdown(signal: string): Promise<void> {
  console.log(`Received ${signal}, shutting down HTTP server...`);
  try {
    await stopCleanupJob();
    await closeSocketServer();
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error("Shutdown failed:", error);
    process.exit(1);
  }
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
