import joi from "joi";
import type { UpdateThemeRequest } from "./theme.types.js";

export const COLOR_VALUE_REGEX =
  /^(#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(\s*,\s*(0|1|0?\.\d+))?\s*\))$/;

const colorField = joi.string().trim().pattern(COLOR_VALUE_REGEX).messages({
  "string.pattern.base":
    "errors.validation.color",
});

export const updateThemeSchema = joi.object<UpdateThemeRequest>({
  activePreset: joi.string().trim().min(1).max(60).optional(),
  colors: joi.object({
    bg: colorField.optional(),
    surface: colorField.optional(),
    ink: colorField.optional(),
    muted: colorField.optional(),
    border: colorField.optional(),
    accent: colorField.optional(),
  })
    .min(1)
    .optional(),
  motion: joi.object({
    textFx: joi.string().trim().optional(),
    pageTransition: joi.string().trim().optional(),
    projectLayout: joi.string().trim().optional(),
    srDur: joi.number().min(0).max(5000).optional(),
    srStagger: joi.number().min(0).max(1000).optional(),
    srReplay: joi.boolean().optional(),
    pageEnter: joi.string().trim().optional(),
    wordHighlight: joi.boolean().optional(),
    countUp: joi.boolean().optional(),
    preloaderOn: joi.boolean().optional(),
    preloaderSpeed: joi.number().min(0.2).max(5).optional(),
    brandTextStyle: joi.string().trim().optional(),
    photoTilt: joi.number().min(0).max(45).optional(),
  }).optional(),
  scroll: joi.object({
    scrollFx: joi.string().trim().optional(),
    smoothScroll: joi.boolean().optional(),
    smoothLerp: joi.number().min(0.01).max(1).optional(),
    wheelMultiplier: joi.number().min(0.2).max(3).optional(),
    progressBar: joi.boolean().optional(),
    sectionRail: joi.boolean().optional(),
    parallax: joi.boolean().optional(),
    velocitySkew: joi.boolean().optional(),
    scrollMarquee: joi.boolean().optional(),
    scroll3d: joi.boolean().optional(),
    scrollPower: joi.number().min(0).max(3).optional(),
    photoScroll: joi.boolean().optional(),
  }).optional(),
  cursor: joi.object({
    cursorMode: joi.string().trim().optional(),
    cursorSpeed: joi.number().min(0.05).max(1).optional(),
    clickMode: joi.string().trim().optional(),
    clickSpark: joi.boolean().optional(),
    floatingDock: joi.boolean().optional(),
    langSwitcher: joi.boolean().optional(),
    cmdPalette: joi.boolean().optional(),
  }).optional(),
  scene3d: joi.object({
    shape3D: joi.string().trim().optional(),
    shaderBg: joi.string().trim().optional(),
    speed3D: joi.number().min(0).max(5).optional(),
    showProjectImages: joi.boolean().optional(),
  }).optional(),
}).min(1);
