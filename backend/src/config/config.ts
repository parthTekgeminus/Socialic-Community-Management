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

const OptionalSixDigitOtpSchema = z
  .string()
  .trim()
  .refine((value) => value === "" || /^\d{6}$/.test(value), {
    message: "Must be a 6-digit numeric OTP",
  })
  .optional()
  .default("");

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
    DEV_OTP: OptionalSixDigitOtpSchema,
    TEST_OTP: OptionalSixDigitOtpSchema,

    MSG91_AUTH_KEY: z.string().trim().optional().default(""),
    MSG91_WHATSAPP_INTEGRATED_NUMBER: z.string().trim().optional().default(""),
    MSG91_WHATSAPP_TEMPLATE_NAME: z.string().trim().optional().default(""),
    MSG91_WHATSAPP_TEMPLATE_LANG: z.string().trim().default("en"),
  })
  .superRefine((env, ctx) => {
    const fixedOtps = [
      ["DEV_OTP", env.DEV_OTP],
      ["TEST_OTP", env.TEST_OTP],
    ] as const;

    for (const [key, value] of fixedOtps) {
      if (!value) continue;

      if (env.NODE_ENV === "production") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [key],
          message: `${key} is forbidden when NODE_ENV=production`,
        });
      }

      if (env.OTP_PROVIDER !== "dev") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [key],
          message: `${key} is only allowed when OTP_PROVIDER=dev`,
        });
      }
    }
  });

export function parseBackendEnv(rawEnv: Record<string, string | undefined>) {
  const parsed = EnvSchema.safeParse(rawEnv);
  if (!parsed.success) {
    throw new Error(
      `Invalid backend environment configuration: ${parsed.error.message}`,
    );
  }
  return parsed.data;
}

const parsedData = parseBackendEnv(process.env);

export const CONFIG = {
  ...parsedData,
  JWT_ACCESS_SECRET: parsedData.JWT_ACCESS_SECRET || DEFAULT_DEV_JWT_SECRET,
  ALLOWED_ORIGINS: parsedData.CORS_ORIGINS.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
} as const;
