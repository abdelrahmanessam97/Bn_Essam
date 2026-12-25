import { Router } from "express";
import { authentication } from "../../middleware/auth.js";
import authRouter from "../auth/auth.controller.js";
import contentRouter from "../content/content.controller.js";
import definitionsRouter from "../definitions/definitions.controller.js";
import healthRouter from "../health/health.controller.js";
import languagesRouter from "../languages/languages.controller.js";
import mediaRouter from "../media/media.controller.js";
import messagesRouter from "../messages/messages.controller.js";
import notificationsRouter from "../notifications/notifications.controller.js";
import profileRouter from "../profile/profile.controller.js";
import projectsRouter from "../projects/projects.controller.js";
import themeRouter from "../theme/theme.controller.js";

export function createAdminRouter(): Router {
  const router = Router();

  router.use("/health", healthRouter);
  router.use("/auth", authRouter);

  router.use(authentication);
  router.use("/profile", profileRouter);
  router.use("/content", contentRouter);
  router.use("/theme", themeRouter);
  router.use("/definitions", definitionsRouter);
  router.use("/languages", languagesRouter);
  router.use("/projects", projectsRouter);
  router.use("/media", mediaRouter);
  router.use("/messages", messagesRouter);
  router.use("/notifications", notificationsRouter);

  return router;
}
