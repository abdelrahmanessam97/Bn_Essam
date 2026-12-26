import { schedule, type ScheduledTask } from "node-cron";
import { env } from "../config/env.js";
import { DeviceTokenModel, NotificationModel } from "../db/models/index.js";

const DAILY_AT_3_AM = "0 3 * * *";
const DAY_MS = 24 * 60 * 60 * 1000;

export interface CleanupResult {
  notifications: number;
  deviceTokens: number;
}

let task: ScheduledTask | null = null;

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * DAY_MS);
}

export async function runCleanup(): Promise<CleanupResult> {
  const [notifications, deviceTokens] = await Promise.all([
    NotificationModel.deleteMany({
      read: true,
      readAt: { $lt: daysAgo(env.NOTIFICATION_RETENTION_DAYS) },
    }),
    DeviceTokenModel.deleteMany({
      lastSeenAt: { $lt: daysAgo(env.DEVICE_TOKEN_RETENTION_DAYS) },
    }),
  ]);
  return {
    notifications: notifications.deletedCount,
    deviceTokens: deviceTokens.deletedCount,
  };
}

export function startCleanupJob(): void {
  task = schedule(DAILY_AT_3_AM, async () => {
    try {
      const result = await runCleanup();
      console.log(
        `Cleanup removed ${result.notifications} read notifications and ${result.deviceTokens} inactive device tokens`,
      );
    } catch (error) {
      console.error("Cleanup failed:", error);
    }
  });
}

export async function stopCleanupJob(): Promise<void> {
  await task?.stop();
  task = null;
}
