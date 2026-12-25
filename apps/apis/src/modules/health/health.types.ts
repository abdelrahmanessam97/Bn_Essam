export interface HealthData {
  status: "ok";
}

export interface HealthResponse {
  success: true;
  data: HealthData;
}
