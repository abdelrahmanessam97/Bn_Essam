import mongoose, {
  Schema,
  type HydratedDocument,
  type Model,
  type Types,
} from "mongoose";

export type DevicePlatform = "web" | "android" | "ios";

export interface IDeviceToken {
  token: string;
  adminId: Types.ObjectId;
  platform: DevicePlatform;
  lastSeenAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export type DeviceTokenDocument = HydratedDocument<IDeviceToken>;

const deviceTokenSchema = new Schema<IDeviceToken>(
  {
    token: {
      type: String,
      required: [true, "errors.validation.required"],
      unique: true,
      trim: true,
    },
    adminId: {
      type: Schema.Types.ObjectId,
      ref: "Admin",
      required: [true, "errors.validation.required"],
      index: true,
    },
    platform: {
      type: String,
      enum: ["web", "android", "ios"],
      required: [true, "errors.validation.required"],
    },
    lastSeenAt: { type: Date, required: true, index: true },
  },
  { timestamps: true },
);

export const DeviceTokenModel: Model<IDeviceToken> =
  (mongoose.models.DeviceToken as Model<IDeviceToken> | undefined) ??
  mongoose.model<IDeviceToken>("DeviceToken", deviceTokenSchema);
