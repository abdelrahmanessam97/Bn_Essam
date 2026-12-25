import mongoose, { Schema, type HydratedDocument, type Model } from "mongoose";

export interface LocalizedText {
  en: string;
  ar?: string;
  [lang: string]: string | undefined;
}

export interface ProjectPhoto {
  label: string;
  url: string;
  mediaId?: string | null;
}

export interface IProject {
  slug: string;
  idx: string;
  order: number;
  visible: boolean;
  showImage: boolean;
  title: LocalizedText;
  category: LocalizedText;
  description: LocalizedText;
  scope: string;
  highlights: string[];
  stack: string[];
  coverUrl: string | null;
  liveUrl: string | null;
  repoUrl: string | null;
  photos: ProjectPhoto[];
  createdAt: Date;
  updatedAt: Date;
}

export type ProjectDocument = HydratedDocument<IProject>;

const projectPhotoSchema = new Schema<ProjectPhoto>(
  {
    label: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    mediaId: { type: String, default: null },
  },
  { _id: false },
);

const projectSchema = new Schema<IProject>(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    idx: { type: String, required: true, trim: true },
    order: { type: Number, required: true, index: true },
    visible: { type: Boolean, default: true },
    showImage: { type: Boolean, default: true },
    title: { type: Schema.Types.Mixed, required: true },
    category: { type: Schema.Types.Mixed, default: { en: "" } },
    description: { type: Schema.Types.Mixed, default: { en: "" } },
    scope: { type: String, default: "Web App / Next.js", trim: true },
    highlights: { type: [String], default: [] },
    stack: { type: [String], default: [] },
    coverUrl: { type: String, default: null },
    liveUrl: { type: String, default: null },
    repoUrl: { type: String, default: null },
    photos: { type: [projectPhotoSchema], default: [] },
  },
  { timestamps: true, collection: "projects" },
);

export const ProjectModel: Model<IProject> =
  (mongoose.models.Project as Model<IProject> | undefined) ??
  mongoose.model<IProject>("Project", projectSchema);
