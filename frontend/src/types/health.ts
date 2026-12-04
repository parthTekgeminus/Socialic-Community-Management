export interface HealthResponse {
  status: "ok" | "degraded";
  service: string;
  environment: string;
  database: {
    connected: boolean;
    name: string;
    registeredModels: number;
  };
  uptimeSeconds: number;
}
