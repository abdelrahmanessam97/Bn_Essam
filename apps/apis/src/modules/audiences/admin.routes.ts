import { Router } from "express";
import { authentication } from "../../middleware/auth.js";
import healthRouter from "../health/health.controller.js";

export function createAdminRouter(): Router {
  const router = Router();

  router.use("/health", healthRouter);

  return router;
}
