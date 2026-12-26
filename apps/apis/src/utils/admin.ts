import { AdminModel, type AdminDocument } from "../db/models/index.js";
import type { AdminPublic } from "../types/index.js";
import { AppError } from "./error/index.js";

export function toAdminPublic(admin: AdminDocument): AdminPublic {
  return {
    id: admin.id,
    name: admin.name,
    email: admin.email,
    avatarUrl: admin.avatarUrl,
    role: admin.role,
    notificationPreferences: admin.notificationPreferences,
    createdAt: admin.createdAt.toISOString(),
    updatedAt: admin.updatedAt.toISOString(),
  };
}

export async function findAdminOrFail(
  adminId: string,
  includePassword = false,
): Promise<AdminDocument> {
  const query = AdminModel.findById(adminId);
  if (includePassword) {
    query.select("+password");
  }

  const admin = await query;
  if (!admin) {
    throw new AppError("errors.admin.notFound", 404);
  }

  return admin;
}
