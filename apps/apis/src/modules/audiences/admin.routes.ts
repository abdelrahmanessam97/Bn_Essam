import { Router } from "express";
import { authentication } from "../../middleware/auth.js";
import healthRouter from "../health/health.controller.js";
import authRouter from "../auth/auth.controller.js";

export function createAdminRouter(): Router {
  const router = Router();

  router.use("/health", healthRouter);
  router.use("/auth", authRouter);

  return router;
}
