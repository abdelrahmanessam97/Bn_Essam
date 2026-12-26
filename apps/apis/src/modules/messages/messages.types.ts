import type { Pagination } from "../../utils/index.js";

export interface MessageData {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  read: boolean;
  readAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MessagesListResponse {
  success: true;
  data: MessageData[];
  pagination: Pagination;
}

export interface SubmitMessageRequest {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export interface UpdateMessageReadRequest {
  read: boolean;
}
