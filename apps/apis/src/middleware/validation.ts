import type { NextFunction, Request, Response } from "express";
import type { ObjectSchema, ValidationErrorItem } from "joi";
import type { LocalizedFieldError } from "../types/api.types.js";
import { AppError } from "../utils/index.js";
import { isTranslationKey } from "../utils/i18n/index.js";

type RequestTarget = "body" | "query" | "params" | "headers";

const HEADER_FIELDS: Record<string, string> = {
  "x-refresh-token": "refreshToken",
  "x-device-token": "deviceToken",
};

const JOI_MESSAGE_KEYS: Record<string, string> = {
  "any.required": "errors.validation.required",
  "string.empty": "errors.validation.empty",
  "string.email": "errors.validation.email",
  "string.uri": "errors.validation.uri",
  "string.min": "errors.validation.stringMin",
  "string.max": "errors.validation.stringMax",
  "string.base": "errors.validation.stringBase",
  "any.only": "errors.validation.only",
  "number.base": "errors.validation.number",
  "number.integer": "errors.validation.numberInteger",
  "number.min": "errors.validation.numberMin",
  "number.max": "errors.validation.numberMax",
  "boolean.base": "errors.validation.boolean",
  "array.base": "errors.validation.array",
  "array.min": "errors.validation.arrayMin",
  "array.max": "errors.validation.arrayMax",
  "object.base": "errors.validation.object",
  "object.min": "errors.validation.objectMin",
  "object.unknown": "errors.validation.unknown",
};

function messageKeyFor(detail: ValidationErrorItem): string {
  const raw = detail.message.replace(/"/g, "").trim();
  if (isTranslationKey(raw)) {
    return raw;
  }
  return JOI_MESSAGE_KEYS[detail.type] ?? "errors.validation.invalid";
}

function toFieldError(detail: ValidationErrorItem, target: RequestTarget): LocalizedFieldError {
  const rawField = detail.path.map(String).join(".") || target;
  const field = HEADER_FIELDS[rawField] ?? rawField;
  const params: Record<string, string | number> = {};
  const limit = detail.context?.limit;
  if (typeof limit === "number" || typeof limit === "string") {
    params.limit = limit;
  }

  return {
    field,
    message: messageKeyFor(detail),
    params,
  };
}

export function validation(schema: ObjectSchema, target: RequestTarget = "body") {
  return (req: Request, _res: Response, next: NextFunction): void => {
    // headers hold many unrelated keys, so validate them without stripping or rewriting req.headers
    const { error, value } = schema.validate(req[target], {
      abortEarly: false,
      stripUnknown: target !== "headers",
      allowUnknown: target === "headers",
    });

    if (error) {
      const errors = error.details.map((detail) => toFieldError(detail, target));
      const message =
        errors.length === 1 ? (errors[0]?.message ?? "errors.validation.failed") : "errors.validation.failed";
      const params = errors.length === 1 ? (errors[0]?.params ?? {}) : {};
      next(new AppError(message, 400, errors, params));
      return;
    }

    if (target !== "headers") {
      req[target] = value;
    }
    next();
  };
}
