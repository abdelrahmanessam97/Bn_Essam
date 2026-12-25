import type { NextFunction, Request, Response } from "express";
import { getAuthenticatedAdmin } from "../../middleware/auth.js";
import { AdminModel, type AdminDocument } from "../../db/models/index.js";
import {
  AppError,
  asyncHandler,
  findAdminOrFail,
  toAdminPublic,
} from "../../utils/index.js";
import { hashPassword, isPasswordMatch } from "../../utils/password.js";
import { invalidateAdminSessions } from "../auth/auth.service.js";
import type {
  ChangePasswordRequest,
  UpdateProfileRequest,
} from "./profile.types.js";

async function updateAdminEmail(
  admin: AdminDocument,
  email: string | undefined,
  next: NextFunction,
): Promise<boolean> {
  if (!email) {
    return true;
  }

  const normalizedEmail = email.toLowerCase();
  if (normalizedEmail === admin.email) {
    return true;
  }

  const existingAdmin = await AdminModel.findOne({ email: normalizedEmail });
  if (existingAdmin) {
    const message = "errors.email.inUse";
    next(new AppError(message, 409, [{ field: "email", message }]));
    return false;
  }

  admin.email = normalizedEmail;
  return true;
}

//------------------------------------------ getAdminProfile ------------------------------------------------
export const getAdminProfile = asyncHandler(
  async (req: Request, res: Response) => {
    const adminId = getAuthenticatedAdmin(req).id;

    // get admin
    const admin = await findAdminOrFail(adminId);

    return res.status(200).json({
      success: true,
      data: toAdminPublic(admin),
    });
  },
);

//------------------------------------------ updateAdminProfile ------------------------------------------------
export const updateAdminProfile = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const adminId = getAuthenticatedAdmin(req).id;
    const input: UpdateProfileRequest = req.body;

    // get admin
    const admin = await findAdminOrFail(adminId);

    // update email
    const emailUpdated = await updateAdminEmail(admin, input.email, next);
    if (!emailUpdated) {
      return;
    }

    // update profile
    if (input.name !== undefined) {
      admin.name = input.name;
    }

    if (input.avatarUrl !== undefined) {
      admin.avatarUrl = input.avatarUrl || null;
    }

    if (input.notificationPreferences) {
      admin.notificationPreferences = {
        ...admin.notificationPreferences,
        ...input.notificationPreferences,
      };
    }

    await admin.save();

    return res.status(200).json({
      success: true,
      data: toAdminPublic(admin),
    });
  },
);

//------------------------------------------ changeAdminPassword ------------------------------------------------
export const changeAdminPassword = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const adminId = getAuthenticatedAdmin(req).id;
    const input: ChangePasswordRequest = req.body;

    // get admin
    const admin = await findAdminOrFail(adminId, true);

    // check if current password is valid
    if (!(await isPasswordMatch(input.currentPassword, admin.password))) {
      const message = "errors.password.currentIncorrect";
      return next(
        new AppError(message, 400, [{ field: "currentPassword", message }]),
      );
    }

    // update password
    admin.password = await hashPassword(input.newPassword);
    await admin.save();
    await invalidateAdminSessions(admin.id);

    return res.status(200).json({
      success: true,
      message: "Password updated successfully",
    });
  },
);
