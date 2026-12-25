import mongoose, { Schema, type HydratedDocument, type Model } from "mongoose";
import type { NotificationPreferences } from "../../types/admin.types.js";

export type { NotificationPreferences };

export interface IAdmin {
  name: string;
  email: string;
  password: string;
  avatarUrl: string | null;
  role: "admin";
  notificationPreferences: NotificationPreferences;
  tokenVersion: number;
  createdAt: Date;
  updatedAt: Date;
}

export type AdminDocument = HydratedDocument<IAdmin>;

const notificationPreferencesSchema = new Schema<NotificationPreferences>(
  {
    email: { type: Boolean, default: true },
    push: { type: Boolean, default: true },
    inApp: { type: Boolean, default: true },
  },
  { _id: false },
);

const adminSchema = new Schema<IAdmin>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      default: "Admin",
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
    avatarUrl: {
      type: String,
      default: null,
    },
    role: {
      type: String,
      enum: ["admin"],
      default: "admin",
    },
    notificationPreferences: {
      type: notificationPreferencesSchema,
      default: () => ({ email: true, push: true, inApp: true }),
    },
    tokenVersion: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true },
);

export const AdminModel: Model<IAdmin> =
  (mongoose.models.Admin as Model<IAdmin> | undefined) ??
  mongoose.model<IAdmin>("Admin", adminSchema);
