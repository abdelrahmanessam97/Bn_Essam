import joi from "joi";
import type {
  CreateDefinitionRequest,
  UpdateDefinitionRequest,
} from "./definitions.types.js";

export const createDefinitionSchema = joi.object<CreateDefinitionRequest>({
  category: joi.string().trim().min(1).max(60).required(),
  key: joi.string()
    .trim()
    .pattern(/^[a-z0-9._-]+$/i)
    .min(2)
    .max(80)
    .required()
    .messages({
      "string.pattern.base":
        "errors.validation.definitionKey",
    }),
  label: joi.string().trim().min(1).max(120).required(),
  meta: joi.string().trim().max(240).allow("").optional(),
  value: joi.string().allow("", null).optional(),
  active: joi.boolean().optional(),
});

export const updateDefinitionSchema = joi.object<UpdateDefinitionRequest>({
  category: joi.string().trim().min(1).max(60).optional(),
  key: joi.string()
    .trim()
    .pattern(/^[a-z0-9._-]+$/i)
    .min(2)
    .max(80)
    .optional()
    .messages({
      "string.pattern.base":
        "errors.validation.definitionKey",
    }),
  label: joi.string().trim().min(1).max(120).optional(),
  meta: joi.string().trim().max(240).allow("").optional(),
  value: joi.string().allow("", null).optional(),
  active: joi.boolean().optional(),
}).min(1);
