import type { NotificationPreferences } from "./admin.types.js";

export interface AuthenticatedAdmin {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  role: "admin";
  notificationPreferences: NotificationPreferences;
}

declare global {
  namespace Express {
    interface Request {
      admin?: AuthenticatedAdmin;
      language: string;
    }
  }
}

export {};
