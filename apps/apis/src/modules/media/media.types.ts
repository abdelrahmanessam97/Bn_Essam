import type { MediaKind } from "../../db/models/index.js";
import type { Pagination } from "../../utils/index.js";

export interface MediaData {
  id: string;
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
  createdAt: string;
  updatedAt: string;
}

export interface MediaListResponse {
  success: true;
  data: MediaData[];
  pagination: Pagination;
}

export interface MediaResponse {
  success: true;
  data: MediaData;
}

export interface UploadMediaBody {
  kind?: MediaKind;
  alt?: string;
}
