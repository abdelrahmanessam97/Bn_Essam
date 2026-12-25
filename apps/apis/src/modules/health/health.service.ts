import type { Request, Response } from "express";
import { asyncHandler } from "../../utils/index.js";
import type { HealthResponse } from "./health.types.js";

export function getHealthStatus(): HealthResponse {
  return {
    success: true,
    data: { status: "ok" },
  };
}

export const getHealth = asyncHandler(
  async (_req: Request, res: Response<HealthResponse>) => {
    return res.status(200).json(getHealthStatus());
  },
);
