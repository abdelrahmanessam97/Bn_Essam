import cors, { type CorsOptions } from "cors";
import { env } from "../config/env.js";
import { AppError } from "../utils/index.js";

const corsOptions: CorsOptions = {
  origin(origin, callback) {
    if (!origin) {
      callback(null, true);
      return;
    }

    if (env.CORS_ORIGINS.includes(origin)) {
      callback(null, true);
      return;
    }

    callback(new AppError("errors.cors.forbidden", 403));
  },
  credentials: true,
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "Accept-Language",
    "X-Refresh-Token",
    "X-Device-Token",
  ],
};

export const corsMiddleware = cors(corsOptions);
