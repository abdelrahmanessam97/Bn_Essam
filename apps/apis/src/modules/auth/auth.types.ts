import type { AdminPublic, MessageResponse } from "../../types/index.js";

export type { MessageResponse };

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  success: true;
  data: {
    admin: AdminPublic;
    accessToken: string;
    refreshToken: string;
  };
}

export interface RefreshResponse {
  success: true;
  data: AuthTokens;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  otp: string;
  newPassword: string;
  confirmPassword: string;
}