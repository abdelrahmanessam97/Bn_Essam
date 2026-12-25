import { Router } from "express";
import { authentication } from "../../middleware/auth.js";
import healthRouter from "../health/health.controller.js";
import authRouter from "../auth/auth.controller.js";
import profileRouter from "../profile/profile.controller.js";
import contentRouter from "../content/content.controller.js";
import themeRouter from "../theme/theme.controller.js";

export function createAdminRouter(): Router {
  const router = Router();

  router.use("/health", healthRouter);
  router.use("/auth", authRouter);
  router.use(authentication);
  router.use("/profile", profileRouter);
  router.use("/content", contentRouter);
  router.use("/theme", themeRouter);

  return router;
}
