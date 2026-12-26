export interface ApiFieldError {
  field: string;
  message: string;
}

export interface LocalizedFieldError extends ApiFieldError {
  params?: Record<string, string | number>;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errors: ApiFieldError[];
}

export interface ApiSuccessResponse<T = undefined> {
  success: true;
  message?: string;
  data?: T;
}

export interface MessageResponse {
  success: true;
  message: string;
}
