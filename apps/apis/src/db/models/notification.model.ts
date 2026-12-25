import mongoose, {
  Schema,
  type HydratedDocument,
  type Model,
  type Types,
} from "mongoose";

export type NotificationType = "message";

export interface INotification {
  adminId: Types.ObjectId;
  type: NotificationType;
  title: string;
  body: string;
  messageId: Types.ObjectId | null;
  read: boolean;
  readAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export type NotificationDocument = HydratedDocument<INotification>;

const notificationSchema = new Schema<INotification>(
  {
    adminId: {
      type: Schema.Types.ObjectId,
      ref: "Admin",
      required: [true, "errors.validation.required"],
    },
    type: { type: String, enum: ["message"], default: "message" },
    title: {
      type: String,
      required: [true, "errors.validation.required"],
      trim: true,
    },
    body: { type: String, default: "", trim: true },
    messageId: {
      type: Schema.Types.ObjectId,
      ref: "Message",
      default: null,
      index: true,
    },
    read: { type: Boolean, default: false },
    readAt: { type: Date, default: null },
  },
  { timestamps: true },
);

notificationSchema.index({ adminId: 1, createdAt: -1, _id: -1 });
notificationSchema.index({ adminId: 1, read: 1, createdAt: -1, _id: -1 });
notificationSchema.index({ read: 1, readAt: 1 });

export const NotificationModel: Model<INotification> =
  (mongoose.models.Notification as Model<INotification> | undefined) ??
  mongoose.model<INotification>("Notification", notificationSchema);
