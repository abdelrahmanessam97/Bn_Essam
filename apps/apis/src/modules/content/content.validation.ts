import joi from "joi";
import type {
  ReorderSectionsRequest,
  UpdateContentRequest,
  UpdateSectionRequest,
} from "./content.types.js";

const sectionSchema = joi.object({
  id: joi.string().trim().min(1).required(),
  label: joi.string().trim().min(1).max(120).required(),
  visible: joi.boolean().required(),
  order: joi.number().integer().min(0).required(),
  paddingY: joi.number().min(0).max(300).optional(),
  fields: joi.object().unknown(true).default({}),
});

const capabilitySchema = joi.object({
  title: joi.string().trim().min(1).max(120).required(),
  desc: joi.string().trim().min(1).max(600).required(),
  iconType: joi.string().valid("lucide", "svg", "image").default("lucide"),
  iconVal: joi.string().trim().min(1).required(),
  tags: joi.array().items(joi.string().trim().min(1)).default([]),
});

export const updateContentSchema = joi.object<UpdateContentRequest>({
  spacing: joi.number().min(0).max(240).optional(),
  sections: joi.array().items(sectionSchema).min(1).optional(),
  customText: joi.object().pattern(joi.string(), joi.string().allow("")).optional(),
  heroVisual: joi.object({
    mode: joi.string().trim().optional(),
    frame: joi.string().trim().optional(),
    avatarUrl: joi.string().allow("", null).optional(),
    zoom: joi.number().min(0.5).max(3).optional(),
    focusX: joi.number().min(0).max(100).optional(),
    focusY: joi.number().min(0).max(100).optional(),
    badgeText: joi.string().allow("").optional(),
    badgeShow: joi.boolean().optional(),
    hintText: joi.string().allow("").optional(),
    hintShow: joi.boolean().optional(),
  }).optional(),
  aboutAvatar: joi.object({
    url: joi.string().allow("", null).optional(),
    show: joi.boolean().optional(),
    frame: joi.string().trim().optional(),
    zoom: joi.number().min(0.5).max(3).optional(),
  }).optional(),
  capabilities: joi.array().items(capabilitySchema).optional(),
  links: joi.object({
    email: joi.string().email().allow("").optional(),
    phone: joi.string().allow("").optional(),
    location: joi.string().allow("").optional(),
    whatsapp: joi.string().uri().allow("").optional(),
    github: joi.string().uri().allow("").optional(),
    linkedin: joi.string().uri().allow("").optional(),
    resumeMediaId: joi.string().allow("", null).optional(),
  }).optional(),
}).min(1);

export const updateSectionSchema = joi.object<UpdateSectionRequest>({
  label: joi.string().trim().min(1).max(120).optional(),
  visible: joi.boolean().optional(),
  order: joi.number().integer().min(0).optional(),
  paddingY: joi.number().min(0).max(300).optional(),
  fields: joi.object().unknown(true).optional(),
}).min(1);

export const reorderSectionsSchema = joi.object<ReorderSectionsRequest>({
  sectionIds: joi.array().items(joi.string().trim().min(1)).min(1).required(),
});
