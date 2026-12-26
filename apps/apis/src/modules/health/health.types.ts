import type { DatabaseStatus } from "../../db/connectionDb.js";

export interface HealthData {
  status: "ok";
  database: DatabaseStatus;
  uptime: number;
  timestamp: string;
  environment: string;
}

export interface HealthResponse {
  success: true;
  data: HealthData;
}
