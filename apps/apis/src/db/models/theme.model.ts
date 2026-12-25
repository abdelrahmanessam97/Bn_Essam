import mongoose, { Schema, type HydratedDocument, type Model } from "mongoose";

export interface ThemeColors {
  bg: string;
  surface: string;
  ink: string;
  muted: string;
  border: string;
  accent: string;
}

export interface ThemePreset {
  id: string;
  label: string;
  note: string;
  swatch: string;
  colors: ThemeColors;
}

export interface ThemeMotionSettings {
  textFx: string;
  pageTransition: string;
  projectLayout: string;
  srDur: number;
  srStagger: number;
  srReplay: boolean;
  pageEnter: string;
  wordHighlight: boolean;
  countUp: boolean;
  preloaderOn: boolean;
  preloaderSpeed: number;
  brandTextStyle: string;
  photoTilt: number;
}

export interface ThemeScrollSettings {
  scrollFx: string;
  smoothScroll: boolean;
  smoothLerp: number;
  wheelMultiplier: number;
  progressBar: boolean;
  sectionRail: boolean;
  parallax: boolean;
  velocitySkew: boolean;
  scrollMarquee: boolean;
  scroll3d: boolean;
  scrollPower: number;
  photoScroll: boolean;
}

export interface ThemeCursorSettings {
  cursorMode: string;
  cursorSpeed: number;
  clickMode: string;
  clickSpark: boolean;
  floatingDock: boolean;
  langSwitcher: boolean;
  cmdPalette: boolean;
}

export interface ThemeScene3DSettings {
  shape3D: string;
  shaderBg: string;
  speed3D: number;
  showProjectImages: boolean;
}

export interface IThemeSettings {
  key: string;
  activePreset: string;
  colors: ThemeColors;
  presets: ThemePreset[];
  motion: ThemeMotionSettings;
  scroll: ThemeScrollSettings;
  cursor: ThemeCursorSettings;
  scene3d: ThemeScene3DSettings;
  createdAt: Date;
  updatedAt: Date;
}

export type ThemeSettingsDocument = HydratedDocument<IThemeSettings>;

const themeColorsSchema = new Schema<ThemeColors>(
  {
    bg: { type: String, required: true },
    surface: { type: String, required: true },
    ink: { type: String, required: true },
    muted: { type: String, required: true },
    border: { type: String, required: true },
    accent: { type: String, required: true },
  },
  { _id: false },
);

const themePresetSchema = new Schema<ThemePreset>(
  {
    id: { type: String, required: true },
    label: { type: String, required: true },
    note: { type: String, default: "" },
    swatch: { type: String, required: true },
    colors: { type: themeColorsSchema, required: true },
  },
  { _id: false },
);

const themeSettingsSchema = new Schema<IThemeSettings>(
  {
    key: { type: String, required: true, unique: true, default: "main" },
    activePreset: { type: String, default: "noir" },
    colors: { type: themeColorsSchema, required: true },
    presets: { type: [themePresetSchema], default: [] },
    motion: { type: Schema.Types.Mixed, default: {} },
    scroll: { type: Schema.Types.Mixed, default: {} },
    cursor: { type: Schema.Types.Mixed, default: {} },
    scene3d: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, collection: "theme_settings" },
);

export const ThemeSettingsModel: Model<IThemeSettings> =
  (mongoose.models.ThemeSettings as Model<IThemeSettings> | undefined) ??
  mongoose.model<IThemeSettings>("ThemeSettings", themeSettingsSchema);
