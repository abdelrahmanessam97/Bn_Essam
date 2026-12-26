import type { Request, Response } from "express";
import { rateLimit } from "express-rate-limit";
import { env } from "../config/env.js";
import { getDefaultLanguage, translate } from "../utils/i18n/index.js";

const MINUTES_TO_MS = 60 * 1000;

function createJsonRateLimiter(messageKey: string) {
  return rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW_MINUTES * MINUTES_TO_MS,
    limit: env.RATE_LIMIT_MAX_ATTEMPTS,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: (req: Request, res: Response) => {
      const language = req.language || getDefaultLanguage();
      res.setHeader("Content-Language", language);
      res.status(429).json({
        success: false,
        message: translate(language, messageKey),
        errors: [],
      });
    },
  });
}

export const loginRateLimiter = createJsonRateLimiter("errors.rateLimit.login");

export const forgotPasswordRateLimiter = createJsonRateLimiter(
  "errors.rateLimit.forgotPassword",
);

export const resetPasswordRateLimiter = createJsonRateLimiter(
  "errors.rateLimit.resetPassword",
);

export const contactRateLimiter = createJsonRateLimiter(
  "errors.rateLimit.contact",
);
