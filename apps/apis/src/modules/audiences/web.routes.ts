import { Router, type Request, type Response } from "express";
import { contactRateLimiter } from "../../middleware/rateLimit.js";
import { validation } from "../../middleware/validation.js";
import { asyncHandler, getPageParams } from "../../utils/index.js";
import { AppError } from "../../utils/error/index.js";
import {
  loadContentSection,
  loadSiteContent,
} from "../content/content.service.js";
import { loadDefinitions } from "../definitions/definitions.service.js";
import healthRouter from "../health/health.controller.js";
import {
  loadEnabledLanguages,
  loadLanguageByCode,
} from "../languages/languages.service.js";
import { loadActiveResume, loadMedia } from "../media/media.service.js";
import { submitMessage } from "../messages/messages.service.js";
import { submitMessageSchema } from "../messages/messages.validation.js";
import type { MediaKind } from "../../db/models/index.js";
import { loadProject, loadProjects } from "../projects/projects.service.js";
import { loadThemeSettings } from "../theme/theme.service.js";

export const webRouter = Router();

webRouter.use("/health", healthRouter);

webRouter.post(
  "/messages",
  contactRateLimiter,
  validation(submitMessageSchema),
  submitMessage,
);

webRouter.get(
  "/content",
  asyncHandler(async (_req: Request, res: Response) => {
    const result = await loadSiteContent();
    res.status(200).json({
      ...result,
      data: {
        ...result.data,
        sections: result.data.sections.filter((section) => section.visible),
      },
    });
  }),
);

webRouter.get(
  "/content/sections/:sectionId",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await loadContentSection(String(req.params.sectionId));
    if (!result.data.visible) {
      throw new AppError("errors.content.sectionNotFound", 404);
    }
    res.status(200).json(result);
  }),
);

webRouter.get(
  "/theme",
  asyncHandler(async (_req: Request, res: Response) => {
    res.status(200).json(await loadThemeSettings());
  }),
);

webRouter.get(
  "/definitions",
  asyncHandler(async (req: Request, res: Response) => {
    const category =
      typeof req.query.category === "string" ? req.query.category : undefined;
    const result = await loadDefinitions(
      { category, activeOnly: true },
      getPageParams(req.query),
    );
    res.status(200).json(result);
  }),
);

webRouter.get(
  "/languages",
  asyncHandler(async (req: Request, res: Response) => {
    res.status(200).json(await loadEnabledLanguages(getPageParams(req.query)));
  }),
);

webRouter.get(
  "/languages/:code",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await loadLanguageByCode(String(req.params.code));
    if (!result.data.enabled) {
      throw new AppError("errors.language.notFound", 404);
    }
    res.status(200).json(result);
  }),
);

webRouter.get(
  "/projects",
  asyncHandler(async (req: Request, res: Response) => {
    const scope =
      typeof req.query.scope === "string" ? req.query.scope : undefined;
    const result = await loadProjects(
      { visible: true, scope },
      getPageParams(req.query),
    );
    res.status(200).json(result);
  }),
);

webRouter.get(
  "/projects/:idOrSlug",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await loadProject(String(req.params.idOrSlug));
    if (!result.data.visible) {
      throw new AppError("errors.project.notFound", 404);
    }
    res.status(200).json(result);
  }),
);

webRouter.get(
  "/media",
  asyncHandler(async (req: Request, res: Response) => {
    const kind =
      typeof req.query.kind === "string"
        ? (req.query.kind as MediaKind)
        : undefined;
    res.status(200).json(await loadMedia(kind, getPageParams(req.query)));
  }),
);

webRouter.get(
  "/media/resume",
  asyncHandler(async (_req: Request, res: Response) => {
    res.status(200).json(await loadActiveResume());
  }),
);
