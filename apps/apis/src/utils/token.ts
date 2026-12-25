import crypto from "node:crypto";
import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "../config/env.js";

export interface JwtAccessPayload {
  sub: string;
  email: string;
  role: "admin";
  type: "access";
  tv?: number;
  exp?: number;
}

export interface JwtRefreshPayload {
  sub: string;
  jti: string;
  type: "refresh";
  tv: number;
}

export function signAccessToken(payload: Omit<JwtAccessPayload, "type">): string {
  return jwt.sign(
    { ...payload, type: "access" },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions["expiresIn"] },
  );
}

export function signRefreshToken(adminId: string, tokenVersion: number): string {
  return jwt.sign(
    {
      sub: adminId,
      jti: crypto.randomUUID(),
      type: "refresh",
      tv: tokenVersion,
    },
    env.JWT_REFRESH_SECRET,
    { expiresIn: env.JWT_REFRESH_EXPIRES_IN as SignOptions["expiresIn"] },
  );
}

export function verifyAccessToken(token: string): JwtAccessPayload {
  const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as JwtAccessPayload;
  if (payload.type !== "access") {
    throw new Error("Invalid token type");
  }
  return payload;
}

export function verifyRefreshToken(token: string): JwtRefreshPayload {
  const payload = jwt.verify(token, env.JWT_REFRESH_SECRET) as JwtRefreshPayload;
  if (payload.type !== "refresh" || typeof payload.tv !== "number") {
    throw new Error("Invalid token type");
  }
  return payload;
}
