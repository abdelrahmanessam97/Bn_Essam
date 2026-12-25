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

const envSchema = Joi.object({
  NODE_ENV: Joi.string().valid("development", "production", "test").required(),
  PORT: Joi.number().port().required(),
  API_BASE_URL: Joi.string().uri().required(),
  CORS_ORIGINS: Joi.string().trim().min(1).required(),
  API_DOCS_ENABLED: Joi.boolean().required(),
}).unknown(true);

const { error, value } = envSchema.validate(process.env, {
  abortEarly: false,
  convert: true,
});

if (error) {
  const details = error.details
    .map((detail) => `- ${detail.context?.key ?? detail.path.join(".")}: ${detail.message}`)
    .join("\n");
  console.error(`Invalid or missing environment variables:\n${details}`);
  process.exit(1);
}

const corsOrigins = value.CORS_ORIGINS.split(",")
  .map((origin: string) => origin.trim())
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
  API_DOCS_ENABLED: value.API_DOCS_ENABLED,
} as const;
