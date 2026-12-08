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

const DEFAULT_DEV_JWT_SECRET = "dev-only-socialic-jwt-secret-change-in-prod";

const EnvSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    MONGODB_URI: z.string().trim().optional().default(""),
    MONGODB_DB_NAME: z.string().trim().min(1).default("socialic_dev"),
    EXPECTED_DB_NAME: z.string().trim().optional().default(""),
    CORS_ORIGINS: z
      .string()
      .optional()
      .default("http://localhost:5173,http://localhost:3000"),
    JWT_ACCESS_SECRET: z.string().trim().optional().default(""),
    JWT_ACCESS_TTL_SECONDS: z.coerce
      .number()
      .int()
      .min(60)
      .max(86400)
      .default(900),
    REFRESH_TOKEN_TTL_DAYS: z.coerce
      .number()
      .int()
      .min(10)
      .max(300)
      .default(30),
    OTP_PROVIDER: z.enum(["dev", "msg91_whatsapp"]).default("dev"),
    OTP_TTL_SECONDS: z.coerce.number().int().min(60).max(1800).default(300),
    OTP_MAX_ATTEMPTS: z.coerce.number().int().min(1).max(10).default(5),
    OTP_RESEND_COOLDOWN_SECONDS: z.coerce
      .number()
      .int()
      .min(10)
      .max(300)
      .default(30),

    MSG91_AUTH_KEY: z.string().trim().optional().default(""),
    MSG91_WHATSAPP_INTEGRATED_NUMBER: z.string().trim().optional().default(""),
    MSG91_WHATSAPP_TEMPLATE_NAME: z.string().trim().optional().default(""),
    MSG91_WHATSAPP_TEMPLATE_LANG: z.string().trim().default("en"),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === "production" && env.JWT_ACCESS_SECRET.length < 32) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["JWT_ACCESS_SECRET"],
        message:
          "JWT_ACCESS_SECRET must be at least 32 characters in production",
      });
    }

    if (env.OTP_PROVIDER === "msg91_whatsapp") {
      if (!env.MSG91_AUTH_KEY) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["MSG91_AUTH_KEY"],
          message:
            "MSG91_AUTH_KEY is required when OTP_PROVIDER=msg91_whatsapp",
        });
      }

      if (!env.MSG91_WHATSAPP_INTEGRATED_NUMBER) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["MSG91_WHATSAPP_INTEGRATED_NUMBER"],
          message:
            "MSG91_WHATSAPP_INTEGRATED_NUMBER is required for WhatsApp OTP",
        });
      }

      if (!env.MSG91_WHATSAPP_TEMPLATE_NAME) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["MSG91_WHATSAPP_TEMPLATE_NAME"],
          message: "MSG91_WHATSAPP_TEMPLATE_NAME is required for WhatsApp OTP",
        });
      }
    }
  });

const parsed = EnvSchema.safeParse(process.env);
if (!parsed.success) {
  throw new Error(
    `Invalid backend environment configuration: ${parsed.error.message}`,
  );
}

export const CONFIG = {
  ...parsed.data,
  JWT_ACCESS_SECRET: parsed.data.JWT_ACCESS_SECRET || DEFAULT_DEV_JWT_SECRET,
  ALLOWED_ORIGINS: parsed.data.CORS_ORIGINS.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
} as const;
