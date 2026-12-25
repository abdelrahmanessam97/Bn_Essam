import joi from "joi";
import type {
  CreateLanguageRequest,
  UpdateLanguageRequest,
} from "./languages.types.js";

export const createLanguageSchema = joi.object<CreateLanguageRequest>({
  code: joi.string()
    .trim()
    .lowercase()
    .pattern(/^[a-z]{2,5}(-[a-z0-9]{2,5})?$/i)
    .required()
    .messages({
      "string.pattern.base":
        "errors.validation.languageCode",
    }),
  name: joi.string().trim().min(2).max(60).optional(),
  nativeName: joi.string().trim().min(1).max(60).optional(),
  direction: joi.string().valid("ltr", "rtl").optional(),
  enabled: joi.boolean().default(true),
  translations: joi.object()
    .pattern(joi.string(), joi.string().allow(""))
    .default({}),
});

export const updateLanguageSchema = joi.object<UpdateLanguageRequest>({
  name: joi.string().trim().min(2).max(60).optional(),
  nativeName: joi.string().trim().min(1).max(60).optional(),
  direction: joi.string().valid("ltr", "rtl").optional(),
  enabled: joi.boolean().optional(),
  translations: joi.object()
    .pattern(joi.string(), joi.string().allow(""))
    .optional(),
}).min(1);
