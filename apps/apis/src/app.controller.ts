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
import { authentication } from "./middleware/auth.js";
import { corsMiddleware } from "./middleware/cors.js";
import { localeMiddleware } from "./middleware/locale.js";
import { createAdminRouter } from "./modules/audiences/admin.routes.js";
import { webRouter } from "./modules/audiences/web.routes.js";
import authRouter from "./modules/auth/auth.controller.js";
import contentRouter from "./modules/content/content.controller.js";
import definitionsRouter from "./modules/definitions/definitions.controller.js";
import healthRouter from "./modules/health/health.controller.js";
import languagesRouter from "./modules/languages/languages.controller.js";
import mediaRouter from "./modules/media/media.controller.js";
import messagesRouter from "./modules/messages/messages.controller.js";
import notificationsRouter from "./modules/notifications/notifications.controller.js";
import profileRouter from "./modules/profile/profile.controller.js";
import projectsRouter from "./modules/projects/projects.controller.js";
import themeRouter from "./modules/theme/theme.controller.js";
import { AppError, globalErrorHandler } from "./utils/error/index.js";
import { mergeBuiltInTranslations } from "./utils/i18n/index.js";

const bootstrap = async (
  app: Express,
  expressModule: typeof import("express") = express,
): Promise<void> => {
  // Render forwards requests through one proxy; rate limits need the visitor's IP
  if (env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
  }

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", "data:", "https:"],
        },
      },
    }),
  );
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
    res.status(200).json({
      success: true,
      message: "Profile2 API",
    });
  });

  app.use("/api/admin", createAdminRouter());
  app.use("/api/mobile", createAdminRouter());
  app.use("/api/web", webRouter);

  app.use("/api/health", healthRouter);
  app.use("/api/auth", authRouter);
  app.use("/api/profile", authentication, profileRouter);
  app.use("/api/content", authentication, contentRouter);
  app.use("/api/theme", authentication, themeRouter);
  app.use("/api/definitions", authentication, definitionsRouter);
  app.use("/api/languages", authentication, languagesRouter);
  app.use("/api/projects", authentication, projectsRouter);
  app.use("/api/media", authentication, mediaRouter);
  app.use("/api/messages", authentication, messagesRouter);
  app.use("/api/notifications", authentication, notificationsRouter);

  if (env.API_DOCS_ENABLED) {
    app.use("/api/docs", swaggerRouter);
  }

  app.use("*", (req: Request, _res: Response, next: NextFunction) => {
    next(new AppError("errors.route.notFound", 404));
  });

  app.use(globalErrorHandler);
};

export default bootstrap;
