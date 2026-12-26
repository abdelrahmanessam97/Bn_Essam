import type { NextFunction, Request, Response } from "express";
import { AdminModel, type AdminDocument } from "../db/models/index.js";
import type { AuthenticatedAdmin } from "../types/index.js";
import { AppError, asyncHandler, verifyAccessToken } from "../utils/index.js";

export function getAuthenticatedAdmin(req: Request): AuthenticatedAdmin {
  if (!req.admin) {
    throw new AppError("errors.auth.required", 401);
  }

  return req.admin;
}

function readBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    return null;
  }

  return authHeader.slice("Bearer ".length).trim() || null;
}

// shared by HTTP requests and Socket.IO connections
export async function verifyAdminToken(
  token: string,
): Promise<{ admin: AdminDocument; expiresAt: number }> {
  const payload = verifyAccessToken(token);
  const admin = await AdminModel.findById(payload.sub);
  if (!admin || (payload.tv ?? 0) !== (admin.tokenVersion ?? 0)) {
    throw new AppError("errors.auth.sessionExpired", 401);
  }
  return { admin, expiresAt: (payload.exp ?? 0) * 1000 };
}

export const authentication = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    const token = readBearerToken(req);
    if (!token) {
      next(new AppError("errors.auth.required", 401));
      return;
    }

    const { admin } = await verifyAdminToken(token);

    req.admin = {
      id: admin.id,
      name: admin.name,
      email: admin.email,
      avatarUrl: admin.avatarUrl,
      role: admin.role,
      notificationPreferences: admin.notificationPreferences,
    };
    next();
  },
);

export function authorization(...allowedRoles: Array<"admin">) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.admin) {
      next(new AppError("errors.auth.required", 401));
      return;
    }

    if (!allowedRoles.includes(req.admin.role)) {
      next(
        new AppError(
          "errors.auth.forbidden",
          403,
        ),
      );
      return;
    }

    next();
  };
}
