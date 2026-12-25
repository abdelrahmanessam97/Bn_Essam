import joi from "joi";
import type {
  CreateProjectRequest,
  ReorderProjectsRequest,
  UpdateProjectRequest,
} from "./projects.types.js";

const localizedRequiredSchema = joi.object({
  en: joi.string().trim().min(1).max(160).required(),
  ar: joi.string().trim().allow("").optional(),
}).unknown(true);

const localizedOptionalSchema = joi.object({
  en: joi.string().trim().allow("").optional(),
  ar: joi.string().trim().allow("").optional(),
}).unknown(true);

const photoSchema = joi.object({
  label: joi.string().trim().min(1).max(160).required(),
  url: joi.string().trim().uri().required(),
  mediaId: joi.string().allow("", null).optional(),
});

export const createProjectSchema = joi.object<CreateProjectRequest>({
  slug: joi.string()
    .trim()
    .lowercase()
    .pattern(/^[a-z0-9-]+$/)
    .optional()
    .messages({
      "string.pattern.base":
        "errors.validation.slug",
    }),
  visible: joi.boolean().default(true),
  showImage: joi.boolean().default(true),
  title: localizedRequiredSchema.required(),
  category: localizedOptionalSchema.optional(),
  description: localizedOptionalSchema.optional(),
  scope: joi.string().trim().max(120).optional(),
  highlights: joi.array().items(joi.string().trim().min(1)).default([]),
  stack: joi.array().items(joi.string().trim().min(1)).default([]),
  coverUrl: joi.string().trim().uri().allow("", null).optional(),
  liveUrl: joi.string().trim().uri().allow("", null).optional(),
  repoUrl: joi.string().trim().uri().allow("", null).optional(),
  photos: joi.array().items(photoSchema).default([]),
});

export const updateProjectSchema = joi.object<UpdateProjectRequest>({
  slug: joi.string()
    .trim()
    .lowercase()
    .pattern(/^[a-z0-9-]+$/)
    .optional()
    .messages({
      "string.pattern.base":
        "errors.validation.slug",
    }),
  visible: joi.boolean().optional(),
  showImage: joi.boolean().optional(),
  title: localizedRequiredSchema.optional(),
  category: localizedOptionalSchema.optional(),
  description: localizedOptionalSchema.optional(),
  scope: joi.string().trim().max(120).optional(),
  highlights: joi.array().items(joi.string().trim().min(1)).optional(),
  stack: joi.array().items(joi.string().trim().min(1)).optional(),
  coverUrl: joi.string().trim().uri().allow("", null).optional(),
  liveUrl: joi.string().trim().uri().allow("", null).optional(),
  repoUrl: joi.string().trim().uri().allow("", null).optional(),
  photos: joi.array().items(photoSchema).optional(),
}).min(1);

export const reorderProjectsSchema = joi.object<ReorderProjectsRequest>({
  projectIds: joi.array().items(joi.string().trim().min(1)).min(1).required(),
});
