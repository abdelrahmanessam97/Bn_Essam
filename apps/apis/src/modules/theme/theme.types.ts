import type {
  ThemeColors,
  ThemeCursorSettings,
  ThemeMotionSettings,
  ThemePreset,
  ThemeScene3DSettings,
  ThemeScrollSettings,
} from "../../db/models/index.js";

export interface ThemeSettingsData {
  activePreset: string;
  colors: ThemeColors;
  presets: ThemePreset[];
  motion: ThemeMotionSettings;
  scroll: ThemeScrollSettings;
  cursor: ThemeCursorSettings;
  scene3d: ThemeScene3DSettings;
  updatedAt: string;
}

export interface ThemeResponse {
  success: true;
  data: ThemeSettingsData;
}

export interface UpdateThemeRequest {
  activePreset?: string;
  colors?: Partial<ThemeColors>;
  motion?: Partial<ThemeMotionSettings>;
  scroll?: Partial<ThemeScrollSettings>;
  cursor?: Partial<ThemeCursorSettings>;
  scene3d?: Partial<ThemeScene3DSettings>;
}
