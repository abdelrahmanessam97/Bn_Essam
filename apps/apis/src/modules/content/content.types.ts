import type {
  AboutAvatarSettings,
  CapabilityItem,
  ContentSection,
  HeroVisualSettings,
  SiteLinks,
} from "../../db/models/index.js";

export interface SiteContentData {
  spacing: number;
  sections: ContentSection[];
  customText: Record<string, string>;
  heroVisual: HeroVisualSettings;
  aboutAvatar: AboutAvatarSettings;
  capabilities: CapabilityItem[];
  links: SiteLinks;
  updatedAt: string;
}

export interface ContentResponse {
  success: true;
  data: SiteContentData;
}

export interface SectionResponse {
  success: true;
  data: ContentSection;
}

export interface UpdateContentRequest {
  spacing?: number;
  sections?: ContentSection[];
  customText?: Record<string, string>;
  heroVisual?: Partial<HeroVisualSettings>;
  aboutAvatar?: Partial<AboutAvatarSettings>;
  capabilities?: CapabilityItem[];
  links?: Partial<SiteLinks>;
}

export interface UpdateSectionRequest {
  label?: string;
  visible?: boolean;
  order?: number;
  paddingY?: number;
  fields?: Record<string, unknown>;
}

export interface ReorderSectionsRequest {
  sectionIds: string[];
}
