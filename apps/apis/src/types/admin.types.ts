export interface NotificationPreferences {
  email: boolean;
  push: boolean;
  inApp: boolean;
}

export interface AdminPublic {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  role: "admin";
  notificationPreferences: NotificationPreferences;
  createdAt: string;
  updatedAt: string;
}
