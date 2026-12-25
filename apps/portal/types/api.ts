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
}

export interface SiteContent {
  sections: ContentSection[];
}

export interface ProjectSummary {
  id: string;
  visible: boolean;
}

export interface LanguageSummary {
  id: string;
  code: string;
}

export interface MediaData {
  id: string;
  url: string;
  kind: string;
}
