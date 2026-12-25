import mongoose, { Schema, type HydratedDocument, type Model } from "mongoose";

export interface IMessage {
  name: string;
  email: string;
  subject: string;
  message: string;
  read: boolean;
  readAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export type MessageDocument = HydratedDocument<IMessage>;

const messageSchema = new Schema<IMessage>(
  {
    name: {
      type: String,
      required: [true, "errors.validation.required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "errors.validation.required"],
      lowercase: true,
      trim: true,
    },
    subject: { type: String, default: "", trim: true },
    message: {
      type: String,
      required: [true, "errors.validation.required"],
      trim: true,
    },
    read: { type: Boolean, default: false },
    readAt: { type: Date, default: null },
  },
  { timestamps: true },
);

messageSchema.index({ createdAt: -1, _id: -1 });
messageSchema.index({ read: 1, createdAt: -1, _id: -1 });

export const MessageModel: Model<IMessage> =
  (mongoose.models.Message as Model<IMessage> | undefined) ??
  mongoose.model<IMessage>("Message", messageSchema);
