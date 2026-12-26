import { Router } from "express";
import healthRouter from "../health/health.controller.js";

export const webRouter = Router();

webRouter.use("/health", healthRouter);
