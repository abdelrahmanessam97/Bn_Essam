import type { NextFunction, Request, Response } from "express";
import { asyncHandler } from "../utils/error/index.js";
import { ensureTranslationCache, getDefaultLanguage, resolveLanguage } from "../utils/i18n/index.js";

export const localeMiddleware = asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureTranslationCache();
    req.language = resolveLanguage(req.query.lang, req.headers["accept-language"]);
  } catch {
    req.language = getDefaultLanguage();
  }

  res.setHeader("Content-Language", req.language);
  next();
});
