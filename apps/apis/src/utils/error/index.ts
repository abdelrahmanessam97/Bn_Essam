import type { NextFunction, Request, RequestHandler, Response } from "express";
import { env } from "../../config/env.js";
import type {
  ApiErrorResponse,
  HttpLikeError,
  LocalizedFieldError,
  MongoDuplicateKeyError,
  MongooseCastError,
  MongooseValidationError,
  NormalizedError,
} from "../../types/index.js";
import { capitalizeFirst, getDefaultLanguage, isTranslationKey, translate, translateFieldLabel, translateMessage, type TranslationParams } from "../i18n/index.js";

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly errors: LocalizedFieldError[];
  public readonly isOperational: boolean;
  public readonly params: TranslationParams;

  constructor(message: string, statusCode = 500, errors: LocalizedFieldError[] = [], params: TranslationParams = {}) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true;
    this.params = params;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
}

function fromAppError(error: AppError): NormalizedError {
  return {
    statusCode: error.statusCode,
    message: error.message,
    errors: error.errors,
    params: error.params,
    isOperational: error.isOperational,
  };
}

function fromInvalidJson(): NormalizedError {
  const message = "errors.request.invalidJson";
  return {
    statusCode: 400,
    message,
    errors: [{ field: "body", message }],
    isOperational: true,
  };
}

function mongooseMessageKey(kind: string | undefined, message: string): string {
  if (isTranslationKey(message)) {
    return message;
  }
  switch (kind) {
    case "required":
      return "errors.validation.required";
    case "enum":
      return "errors.validation.only";
    case "minlength":
      return "errors.validation.stringMin";
    case "maxlength":
      return "errors.validation.stringMax";
    case "min":
      return "errors.validation.numberMin";
    case "max":
      return "errors.validation.numberMax";
    default:
      return "errors.validation.invalid";
  }
}

function fromMongooseValidation(error: MongooseValidationError): NormalizedError {
  const errors: LocalizedFieldError[] = Object.entries(error.errors).map(([key, item]) => {
    const field = item.path || key;
    const limit = item.properties?.minlength ?? item.properties?.maxlength ?? item.properties?.min ?? item.properties?.max;
    const params: Record<string, string | number> = {};
    if (limit !== undefined) {
      params.limit = limit;
    }
    return {
      field,
      message: mongooseMessageKey(item.kind, item.message ?? ""),
      params,
    };
  });

  return {
    statusCode: 400,
    message: errors.length > 1 ? "errors.validation.failed" : (errors[0]?.message ?? "errors.validation.failed"),
    errors,
    params: errors.length === 1 ? errors[0]?.params : {},
    fieldForLabel: errors.length === 1 ? errors[0]?.field : undefined,
    isOperational: true,
  };
}

function fromMongooseCast(error: MongooseCastError): NormalizedError {
  const isId = error.path === "_id" || error.kind === "ObjectId";
  const message = isId ? "errors.database.invalidId" : "errors.database.invalidValue";
  return {
    statusCode: 400,
    message,
    errors: [{ field: error.path, message }],
    fieldForLabel: error.path,
    isOperational: true,
  };
}

function fromDuplicateKey(error: MongoDuplicateKeyError): NormalizedError {
  const errors: LocalizedFieldError[] = Object.entries(error.keyValue ?? {}).map(([field, value]) => ({
    field,
    message: "errors.database.duplicate",
    params: { value: String(value) },
  }));

  return {
    statusCode: 409,
    message: "errors.database.duplicate",
    errors,
    fieldForLabel: errors[0]?.field,
    isOperational: true,
  };
}

function fromTokenError(message: string): NormalizedError {
  return {
    statusCode: 401,
    message,
    errors: [],
    isOperational: true,
  };
}

function getStatusCode(error: HttpLikeError): number {
  if (typeof error.statusCode === "number") {
    return error.statusCode;
  }
  if (typeof error.status === "number") {
    return error.status;
  }
  if (typeof error.cause === "number") {
    return error.cause;
  }
  return 500;
}

function fromUnexpectedError(error: HttpLikeError): NormalizedError {
  const statusCode = getStatusCode(error);
  return {
    statusCode,
    message: statusCode >= 500 ? "errors.server" : error.message || "errors.server",
    errors: [],
    isOperational: statusCode < 500,
  };
}

function normalizeKnownError(error: Error): NormalizedError | null {
  if (error.name === "ValidationError" && "errors" in error) {
    return fromMongooseValidation(error as MongooseValidationError);
  }

  if (error.name === "CastError" && "path" in error) {
    return fromMongooseCast(error as MongooseCastError);
  }

  const duplicateKeyError = error as MongoDuplicateKeyError;
  if (duplicateKeyError.code === 11000 && duplicateKeyError.keyValue) {
    return fromDuplicateKey(duplicateKeyError);
  }

  if (error.name === "MulterError") {
    const multerCode = (error as Error & { code?: string }).code;
    const message = multerCode === "LIMIT_FILE_SIZE" ? "errors.upload.tooLarge" : "errors.upload.failed";
    return {
      statusCode: 400,
      message,
      errors: [
        {
          field: "file",
          message,
          params: { limit: env.UPLOAD_MAX_FILE_SIZE_MB },
        },
      ],
      params: { limit: env.UPLOAD_MAX_FILE_SIZE_MB },
      isOperational: true,
    };
  }

  if (error.name === "TokenExpiredError") {
    return fromTokenError("errors.auth.sessionExpired");
  }

  if (error.name === "JsonWebTokenError" || error.name === "NotBeforeError") {
    return fromTokenError("errors.auth.invalidSession");
  }

  return null;
}

function normalizeError(error: unknown): NormalizedError {
  if (error instanceof AppError) {
    return fromAppError(error);
  }

  if (error instanceof SyntaxError && "body" in error) {
    return fromInvalidJson();
  }

  if (error instanceof Error) {
    return normalizeKnownError(error) ?? fromUnexpectedError(error);
  }

  return {
    statusCode: 500,
    message: "errors.server",
    errors: [],
    isOperational: false,
  };
}

function labelParams(language: string, field: string | undefined, params: TranslationParams, capitalize: boolean): TranslationParams {
  const result: TranslationParams = { ...params };
  if (field) {
    const label = translateFieldLabel(language, field);
    result.label = capitalize ? capitalizeFirst(label) : label;
    result.field = label;
  }
  return result;
}

function startsWithLabel(language: string, key: string): boolean {
  const template = translate(language, key);
  return template.startsWith("{{label}}");
}

export function globalErrorHandler(error: unknown, req: Request, res: Response<ApiErrorResponse>, _next: NextFunction): void {
  const normalized = normalizeError(error);
  const language = req.language || getDefaultLanguage();
  const hideMessage = env.NODE_ENV !== "development" && !normalized.isOperational && normalized.statusCode >= 500;

  if (normalized.statusCode >= 500) {
    console.error(error);
  }

  const errors = normalized.errors.map((item) => {
    const params = labelParams(language, item.field, { ...(normalized.params ?? {}), ...(item.params ?? {}) }, startsWithLabel(language, item.message));
    return {
      field: item.field,
      message: translateMessage(language, item.message, params),
    };
  });

  const labelField = normalized.fieldForLabel ?? (normalized.errors.length === 1 ? normalized.errors[0]?.field : undefined);
  const params = labelParams(
    language,
    labelField,
    {
      ...(normalized.errors.length === 1 ? normalized.errors[0]?.params : {}),
      ...(normalized.params ?? {}),
    },
    startsWithLabel(language, normalized.message),
  );

  let message = translateMessage(language, normalized.message, params);
  if (hideMessage || (normalized.statusCode >= 500 && !isTranslationKey(normalized.message))) {
    message = translate(language, "errors.server");
  }

  res.setHeader("Content-Language", language);
  res.status(normalized.statusCode).json({
    success: false,
    message,
    errors,
  });
}
