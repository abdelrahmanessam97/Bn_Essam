import type {
  AdminPublic,
  MessageResponse,
  NotificationPreferences,
} from "../../types/index.js";

export interface ProfileResponse {
  success: true;
  data: AdminPublic;
}

export interface UpdateProfileRequest {
  name?: string;
  email?: string;
  avatarUrl?: string | null;
  notificationPreferences?: Partial<NotificationPreferences>;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export type ChangePasswordResponse = MessageResponse;
