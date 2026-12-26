export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface FieldError {
  field: string;
  message: string;
}

export interface ApiErrorBody {
  success: false;
  message: string;
  errors: FieldError[];
}

export interface NotificationPreferences {
  email: boolean;
  push: boolean;
  inApp: boolean;
}

export interface AdminPublic {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  role: "admin";
  notificationPreferences: NotificationPreferences;
  createdAt: string;
  updatedAt: string;
}

export interface HealthData {
  status: "ok";
  database: string;
  uptime: number;
  timestamp: string;
  environment: string;
}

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

export interface HeroVisual {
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

export interface AboutAvatar {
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

export interface SiteContent {
  spacing: number;
  sections: ContentSection[];
  customText: Record<string, string>;
  heroVisual: HeroVisual;
  aboutAvatar: AboutAvatar;
  capabilities: CapabilityItem[];
  links: SiteLinks;
  updatedAt: string;
}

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

export interface ThemeMotion {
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

export interface ThemeScroll {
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

export interface ThemeCursor {
  cursorMode: string;
  cursorSpeed: number;
  clickMode: string;
  clickSpark: boolean;
  floatingDock: boolean;
  langSwitcher: boolean;
  cmdPalette: boolean;
}

export interface ThemeScene3D {
  shape3D: string;
  shaderBg: string;
  speed3D: number;
  showProjectImages: boolean;
}

export interface ThemeSettings {
  activePreset: string;
  colors: ThemeColors;
  presets: ThemePreset[];
  motion: ThemeMotion;
  scroll: ThemeScroll;
  cursor: ThemeCursor;
  scene3d: ThemeScene3D;
  updatedAt: string;
}

export interface DefinitionData {
  id: string;
  category: string;
  key: string;
  label: string;
  meta: string;
  value: string | null;
  active: boolean;
}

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

export interface ProjectData {
  id: string;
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
}

export type ProjectSummary = ProjectData;

export interface LanguageSummary {
  id: string;
  code: string;
  name: string;
  nativeName: string;
  direction: "ltr" | "rtl";
  isDefault: boolean;
  enabled: boolean;
}

export interface LanguageData extends LanguageSummary {
  translations: Record<string, string>;
}

export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  direction: "ltr" | "rtl";
  added: boolean;
}

export type MediaKind = "image" | "logo" | "project" | "avatar" | "resume";

export interface MediaData {
  id: string;
  kind: MediaKind;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  alt: string;
  isActiveResume: boolean;
  createdAt: string;
}

export interface MessageData {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  read: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body: string;
  messageId: string | null;
  read: boolean;
  readAt: string | null;
  createdAt: string;
}
