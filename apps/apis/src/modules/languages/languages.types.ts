import type { TextDirection } from "../../db/models/index.js";
import type { Pagination } from "../../utils/index.js";

export interface LanguageData {
  id: string;
  code: string;
  name: string;
  nativeName: string;
  direction: TextDirection;
  isDefault: boolean;
  enabled: boolean;
  translations: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export type LanguageSummary = Omit<LanguageData, "translations">;

export interface LanguagesListResponse<T = LanguageSummary> {
  success: true;
  data: T[];
  pagination: Pagination;
}

export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  direction: TextDirection;
  added: boolean;
}

export interface LanguageResponse {
  success: true;
  data: LanguageData;
}

export interface CreateLanguageRequest {
  code: string;
  name?: string;
  nativeName?: string;
  direction?: TextDirection;
  enabled?: boolean;
  translations?: Record<string, string>;
}

export interface UpdateLanguageRequest {
  name?: string;
  nativeName?: string;
  direction?: TextDirection;
  enabled?: boolean;
  translations?: Record<string, string>;
}
