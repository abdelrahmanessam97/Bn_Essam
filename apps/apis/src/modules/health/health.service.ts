import type { Request, Response } from "express";
import { env } from "../../config/env.js";
import { getDatabaseStatus } from "../../db/connectionDb.js";
import { asyncHandler } from "../../utils/index.js";
import type { HealthResponse } from "./health.types.js";

export function getHealthStatus(): HealthResponse {
  return {
    success: true,
    data: {
      status: "ok",
      database: getDatabaseStatus(),
      uptime: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      environment: env.NODE_ENV,
    },
  };
}

//------------------------------------------ getHealth ------------------------------------------------
export const getHealth = asyncHandler(
  async (_req: Request, res: Response<HealthResponse>) => {
    return res.status(200).json(getHealthStatus());
  },
);
