import type {
  DevicePlatform,
  NotificationType,
} from "../../db/models/index.js";
import type { Pagination } from "../../utils/index.js";

export interface NotificationData {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  messageId: string | null;
  read: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationsListResponse {
  success: true;
  data: NotificationData[];
  pagination: Pagination;
}

export interface NewNotificationEvent {
  notification: NotificationData;
  unreadCount: number;
}

export interface RegisterDeviceRequest {
  platform: DevicePlatform;
}
