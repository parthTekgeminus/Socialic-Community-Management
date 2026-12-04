import { config as loadDotenv } from "dotenv";
import { existsSync } from "fs";
import { resolve } from "path";
import { z } from "zod";

const NODE_ENV = process.env.NODE_ENV || "development";
const BACKEND_ROOT = resolve(__dirname, "..", "..");
const REPO_ROOT = resolve(BACKEND_ROOT, "..");

/**
 * Loads environment variables from both `backend/` and workspace root `../`
 * without overriding already-exported shell environment variables.
 */
export function loadEnvironment(): string[] {
  const candidates = [
    resolve(BACKEND_ROOT, `.env.${NODE_ENV}`),
    resolve(BACKEND_ROOT, ".env"),
    resolve(REPO_ROOT, `.env.${NODE_ENV}`),
    resolve(REPO_ROOT, ".env"),
  ];
  const loaded: string[] = [];
  for (const filePath of candidates) {
    if (existsSync(filePath)) {
      loadDotenv({ path: filePath, override: false });
      loaded.push(filePath);
    }
  }
  return loaded;
}

loadEnvironment();

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  MONGODB_URI: z.string().trim().optional().default(""),
  MONGODB_DB_NAME: z.string().trim().min(1).default("socialic_dev"),
  EXPECTED_DB_NAME: z.string().trim().optional().default(""),
  CORS_ORIGINS: z.string().optional().default("http://localhost:5173,http://localhost:3000"),
});

const parsed = EnvSchema.safeParse(process.env);
if (!parsed.success) {
  throw new Error(`Invalid backend environment configuration: ${parsed.error.message}`);
}

export const CONFIG = {
  ...parsed.data,
  ALLOWED_ORIGINS: parsed.data.CORS_ORIGINS.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
} as const;
