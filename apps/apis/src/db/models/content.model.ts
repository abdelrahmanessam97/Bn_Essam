import mongoose, { Schema, type HydratedDocument, type Model } from "mongoose";

export interface ContentSection {
  id: string;
  label: string;
  visible: boolean;
  order: number;
  paddingY?: number;
  fields: Record<string, unknown>;
}

export interface CapabilityItem {
  title: string;
  desc: string;
  iconType: "lucide" | "svg" | "image";
  iconVal: string;
  tags: string[];
}

export interface HeroVisualSettings {
  mode: string;
  frame: string;
  avatarUrl: string | null;
  zoom: number;
  focusX: number;
  focusY: number;
  badgeText: string;
  badgeShow: boolean;
  hintText: string;
  hintShow: boolean;
}

export interface AboutAvatarSettings {
  url: string | null;
  show: boolean;
  frame: string;
  zoom: number;
}

export interface SiteLinks {
  email: string;
  phone: string;
  location: string;
  whatsapp?: string;
  github?: string;
  linkedin?: string;
  resumeMediaId?: string | null;
}

export interface ISiteContent {
  key: string;
  spacing: number;
  sections: ContentSection[];
  customText: Record<string, string>;
  heroVisual: HeroVisualSettings;
  aboutAvatar: AboutAvatarSettings;
  capabilities: CapabilityItem[];
  links: SiteLinks;
  createdAt: Date;
  updatedAt: Date;
}

export type SiteContentDocument = HydratedDocument<ISiteContent>;

const contentSectionSchema = new Schema<ContentSection>(
  {
    id: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    visible: { type: Boolean, default: true },
    order: { type: Number, required: true },
    paddingY: { type: Number, default: 64 },
    fields: { type: Schema.Types.Mixed, default: {} },
  },
  { _id: false },
);

const capabilitySchema = new Schema<CapabilityItem>(
  {
    title: { type: String, required: true, trim: true },
    desc: { type: String, required: true, trim: true },
    iconType: {
      type: String,
      enum: ["lucide", "svg", "image"],
      default: "lucide",
    },
    iconVal: { type: String, required: true, trim: true },
    tags: { type: [String], default: [] },
  },
  { _id: false },
);

const siteContentSchema = new Schema<ISiteContent>(
  {
    key: { type: String, required: true, unique: true, default: "main" },
    spacing: { type: Number, default: 64 },
    sections: { type: [contentSectionSchema], default: [] },
    customText: { type: Schema.Types.Mixed, default: {} },
    heroVisual: { type: Schema.Types.Mixed, default: {} },
    aboutAvatar: { type: Schema.Types.Mixed, default: {} },
    capabilities: { type: [capabilitySchema], default: [] },
    links: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, collection: "site_contents" },
);

export const SiteContentModel: Model<ISiteContent> =
  (mongoose.models.SiteContent as Model<ISiteContent> | undefined) ??
  mongoose.model<ISiteContent>("SiteContent", siteContentSchema);
