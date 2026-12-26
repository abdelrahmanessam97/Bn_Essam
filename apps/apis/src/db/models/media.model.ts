import mongoose, { Schema, type HydratedDocument, type Model } from "mongoose";

export type MediaKind = "image" | "logo" | "project" | "avatar" | "resume";

export interface IMedia {
  kind: MediaKind;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  publicId: string;
  resourceType: string;
  width: number | null;
  height: number | null;
  alt: string;
  isActiveResume: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type MediaDocument = HydratedDocument<IMedia>;

const mediaSchema = new Schema<IMedia>(
  {
    kind: {
      type: String,
      enum: ["image", "logo", "project", "avatar", "resume"],
      default: "image",
      index: true,
    },
    originalName: { type: String, required: true, trim: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    url: { type: String, required: true },
    publicId: { type: String, required: true, unique: true },
    resourceType: { type: String, default: "image" },
    width: { type: Number, default: null },
    height: { type: Number, default: null },
    alt: { type: String, default: "", trim: true },
    isActiveResume: { type: Boolean, default: false },
  },
  { timestamps: true, collection: "media" },
);

export const MediaModel: Model<IMedia> =
  (mongoose.models.Media as Model<IMedia> | undefined) ??
  mongoose.model<IMedia>("Media", mediaSchema);
