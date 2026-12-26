import mongoose, { Schema, type HydratedDocument, type Model } from "mongoose";

export type TextDirection = "ltr" | "rtl";

export interface ILanguage {
  code: string;
  name: string;
  nativeName: string;
  direction: TextDirection;
  isDefault: boolean;
  enabled: boolean;
  translations: Record<string, string>;
  createdAt: Date;
  updatedAt: Date;
}

export type LanguageDocument = HydratedDocument<ILanguage>;

const languageSchema = new Schema<ILanguage>(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    name: { type: String, required: true, trim: true },
    nativeName: { type: String, required: true, trim: true },
    direction: {
      type: String,
      enum: ["ltr", "rtl"],
      default: "ltr",
    },
    isDefault: { type: Boolean, default: false },
    enabled: { type: Boolean, default: true },
    translations: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, collection: "languages" },
);

export const LanguageModel: Model<ILanguage> =
  (mongoose.models.Language as Model<ILanguage> | undefined) ??
  mongoose.model<ILanguage>("Language", languageSchema);
