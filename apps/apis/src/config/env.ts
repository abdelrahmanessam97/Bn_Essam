import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import Joi from "joi";

const currentDir = path.dirname(fileURLToPath(import.meta.url));

function loadEnvironmentFile(): void {
  const candidates = [
    path.resolve(currentDir, "../../.env"),
    path.resolve(currentDir, "../../../.env"),
    path.resolve(process.cwd(), ".env"),
  ];
  const envFile = candidates.find((candidate) => fs.existsSync(candidate));
  dotenv.config(envFile ? { path: envFile } : undefined);
}

loadEnvironmentFile();

interface RawEnv {
  NODE_ENV: "development" | "production" | "test";
  PORT: number;
  API_BASE_URL: string;
  CORS_ORIGINS: string;
  API_DOCS_ENABLED: boolean;
  MONGODB_URI: string;
  JWT_ACCESS_SECRET: string;
  JWT_REFRESH_SECRET: string;
  JWT_ACCESS_EXPIRES_IN: string;
  JWT_REFRESH_EXPIRES_IN: string;
  ADMIN_SEED_EMAIL: string;
  ADMIN_SEED_PASSWORD: string;
  CLOUDINARY_CLOUD_NAME?: string;
  CLOUDINARY_API_KEY?: string;
  CLOUDINARY_API_SECRET?: string;
  UPLOAD_MAX_FILE_SIZE_MB: number;
  SMTP_HOST?: string;
  SMTP_PORT: number;
  SMTP_USER?: string;
  SMTP_PASSWORD?: string;
  MAIL_FROM?: string;
  FIREBASE_PROJECT_ID?: string;
  FIREBASE_CLIENT_EMAIL?: string;
  FIREBASE_PRIVATE_KEY?: string;
  BCRYPT_ROUNDS: number;
  RATE_LIMIT_WINDOW_MINUTES: number;
  RATE_LIMIT_MAX_ATTEMPTS: number;
  RESET_TOKEN_TTL_MINUTES: number;
  JSON_BODY_LIMIT: string;
  NOTIFICATION_RETENTION_DAYS: number;
  DEVICE_TOKEN_RETENTION_DAYS: number;
}

const envSchema = Joi.object<RawEnv>({
  NODE_ENV: Joi.string()
    .valid("development", "production", "test")
    .required(),
  PORT: Joi.number().port().required(),
  API_BASE_URL: Joi.string().uri().required(),
  CORS_ORIGINS: Joi.string().trim().min(1).required(),
  API_DOCS_ENABLED: Joi.boolean().required(),

  MONGODB_URI: Joi.string().trim().min(1).required(),
  JWT_ACCESS_SECRET: Joi.string().min(32).required(),
  JWT_REFRESH_SECRET: Joi.string().min(32).required(),
  JWT_ACCESS_EXPIRES_IN: Joi.string().default("15m"),
  JWT_REFRESH_EXPIRES_IN: Joi.string().default("7d"),
  ADMIN_SEED_EMAIL: Joi.string().email().required(),
  ADMIN_SEED_PASSWORD: Joi.string().min(8).required(),

  CLOUDINARY_CLOUD_NAME: Joi.string().trim().allow("").optional(),
  CLOUDINARY_API_KEY: Joi.string().trim().allow("").optional(),
  CLOUDINARY_API_SECRET: Joi.string().trim().allow("").optional(),
  UPLOAD_MAX_FILE_SIZE_MB: Joi.number().positive().default(10),
  SMTP_HOST: Joi.string().allow("").optional(),
  SMTP_PORT: Joi.number().port().default(587),
  SMTP_USER: Joi.string().allow("").optional(),
  SMTP_PASSWORD: Joi.string().allow("").optional(),
  MAIL_FROM: Joi.string().allow("").optional(),
  FIREBASE_PROJECT_ID: Joi.string().allow("").optional(),
  FIREBASE_CLIENT_EMAIL: Joi.string().allow("").optional(),
  FIREBASE_PRIVATE_KEY: Joi.string().allow("").optional(),

  BCRYPT_ROUNDS: Joi.number().integer().min(4).max(15).default(12),
  RATE_LIMIT_WINDOW_MINUTES: Joi.number().positive().default(15),
  RATE_LIMIT_MAX_ATTEMPTS: Joi.number().integer().positive().default(5),
  RESET_TOKEN_TTL_MINUTES: Joi.number().integer().positive().default(30),
  JSON_BODY_LIMIT: Joi.string().trim().min(1).default("1mb"),
  NOTIFICATION_RETENTION_DAYS: Joi.number().integer().positive().default(90),
  DEVICE_TOKEN_RETENTION_DAYS: Joi.number().integer().positive().default(60),
}).unknown(true);

const { error, value } = envSchema.validate(process.env, {
  abortEarly: false,
  convert: true,
});

if (error) {
  const details = error.details
    .map(
      (detail) =>
        `- ${detail.context?.key ?? detail.path.join(".")}: ${detail.message}`,
    )
    .join("\n");
  console.error(`Invalid or missing environment variables:\n${details}`);
  process.exit(1);
}

const corsOrigins = value.CORS_ORIGINS.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

if (corsOrigins.length === 0) {
  console.error(
    "Invalid or missing environment variables:\n- CORS_ORIGINS: must include at least one origin",
  );
  process.exit(1);
}

export const env = {
  ...value,
  CORS_ORIGINS: corsOrigins,
} as const;
