import cookieParser from "cookie-parser";
import express, {
  type Express,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env.js";
import connectionDb from "./db/connectionDb.js";
import { seedAdmin } from "./db/seedAdmin.js";
import { seedInitialData } from "./db/seedData.js";
import { swaggerRouter } from "./docs/swagger.js";
import { corsMiddleware } from "./middleware/cors.js";
import { localeMiddleware } from "./middleware/locale.js";
import { createAdminRouter } from "./modules/audiences/admin.routes.js";
import { webRouter } from "./modules/audiences/web.routes.js";
import healthRouter from "./modules/health/health.controller.js";
import { AppError, globalErrorHandler } from "./utils/error/index.js";
import { mergeBuiltInTranslations } from "./utils/i18n/index.js";

const bootstrap = async (
  app: Express,
  expressModule: typeof import("express") = express,
): Promise<void> => {
  if (env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
  }
  app.use(helmet());
  app.use(localeMiddleware);
  app.use(corsMiddleware);
  app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev"));

  await connectionDb();
  await seedAdmin();
  await seedInitialData();
  await mergeBuiltInTranslations();
  app.use(expressModule.json({ limit: "2mb" }));
  app.use(cookieParser());
  app.get("/", (_req: Request, res: Response) => {
    res.status(200).json({ success: true, message: "Profile2 API" });
  });
  app.use("/api/admin", createAdminRouter());
  app.use("/api/web", webRouter);
  app.use("/api/health", healthRouter);
  if (env.API_DOCS_ENABLED) {
    app.use("/api/docs", swaggerRouter);
  }
  app.use("*", (req: Request, _res: Response, next: NextFunction) => {
    next(new AppError("errors.route.notFound", 404));
  });
  app.use(globalErrorHandler);
};

export default bootstrap;
