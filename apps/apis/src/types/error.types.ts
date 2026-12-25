import type { LocalizedFieldError } from "./api.types.js";

export interface NormalizedError {
  statusCode: number;
  message: string;
  errors: LocalizedFieldError[];
  params?: Record<string, string | number>;
  fieldForLabel?: string;
  isOperational: boolean;
}

export interface MongooseValidationError extends Error {
  name: "ValidationError";
  errors: Record<
    string,
    {
      path?: string;
      message?: string;
      kind?: string;
      properties?: {
        minlength?: number;
        maxlength?: number;
        min?: number;
        max?: number;
      };
    }
  >;
}

export interface MongooseCastError extends Error {
  name: "CastError";
  path: string;
  value: unknown;
  kind?: string;
}

export interface MongoDuplicateKeyError extends Error {
  code: number;
  keyValue?: Record<string, unknown>;
}

export interface HttpLikeError extends Error {
  statusCode?: number;
  status?: number;
}
