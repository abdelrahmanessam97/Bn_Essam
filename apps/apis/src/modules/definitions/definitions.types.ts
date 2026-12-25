import type { Pagination } from "../../utils/index.js";

export interface DefinitionData {
  id: string;
  category: string;
  key: string;
  label: string;
  meta: string;
  value: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DefinitionsListResponse {
  success: true;
  data: DefinitionData[];
  pagination: Pagination;
}

export interface DefinitionResponse {
  success: true;
  data: DefinitionData;
}

export interface CreateDefinitionRequest {
  category: string;
  key: string;
  label: string;
  meta?: string;
  value?: string | null;
  active?: boolean;
}

export interface UpdateDefinitionRequest {
  category?: string;
  key?: string;
  label?: string;
  meta?: string;
  value?: string | null;
  active?: boolean;
}
