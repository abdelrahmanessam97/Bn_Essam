import type { LocalizedText, ProjectPhoto } from "../../db/models/index.js";
import type { Pagination } from "../../utils/index.js";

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
  createdAt: string;
  updatedAt: string;
}

export interface ProjectsListResponse {
  success: true;
  data: ProjectData[];
  pagination: Pagination;
}

export interface ProjectResponse {
  success: true;
  data: ProjectData;
}

export interface CreateProjectRequest {
  slug?: string;
  visible?: boolean;
  showImage?: boolean;
  title: LocalizedText;
  category?: LocalizedText;
  description?: LocalizedText;
  scope?: string;
  highlights?: string[];
  stack?: string[];
  coverUrl?: string | null;
  liveUrl?: string | null;
  repoUrl?: string | null;
  photos?: ProjectPhoto[];
}

export interface UpdateProjectRequest {
  slug?: string;
  visible?: boolean;
  showImage?: boolean;
  title?: LocalizedText;
  category?: LocalizedText;
  description?: LocalizedText;
  scope?: string;
  highlights?: string[];
  stack?: string[];
  coverUrl?: string | null;
  liveUrl?: string | null;
  repoUrl?: string | null;
  photos?: ProjectPhoto[];
}

export interface ReorderProjectsRequest {
  projectIds: string[];
}
