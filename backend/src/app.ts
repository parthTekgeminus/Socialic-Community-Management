import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import { CONFIG } from "./config/config";
import { PHASE1_MODEL_REGISTRY } from "./models";
import { tenantResolver } from "./middleware/tenantResolver";
import { tenantRouter } from "./routes/tenant";
import { ZodError } from "zod";
import { authRouter } from "./routes/auth";
import { AuthError } from "./services/auth.service";
import { profileRouter } from "./routes/profile";
import { businessRouter } from "./routes/business";
import { contactsRouter } from "./routes/contacts";
import { AppError } from "./utils/errors";

const SUBDOMAIN_PROD_REGEX = /^[a-z0-9-]+\.socialic\.com$/;
const SUBDOMAIN_LOCAL_REGEX = /^[a-z0-9-]+\.localhost$/;

export function isAllowedOrigin(origin: string): boolean {
  if (CONFIG.ALLOWED_ORIGINS.includes(origin)) {
    return true;
  }

  try {
    const parsed = new URL(origin);
    const hostname = parsed.hostname.toLowerCase();

    if (parsed.protocol === "https:" && SUBDOMAIN_PROD_REGEX.test(hostname)) {
      return true;
    }

    if (
      CONFIG.NODE_ENV !== "production" &&
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      SUBDOMAIN_LOCAL_REGEX.test(hostname)
    ) {
      return true;
    }
  } catch {
    return false;
  }

  return false;
}

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || isAllowedOrigin(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error(`Origin not allowed by CORS: ${origin}`));
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "2mb" }));
  app.use(cookieParser());

  const healthHandler = (_req: Request, res: Response) => {
    const readyState = mongoose.connection.readyState;
    const isConnected = readyState === 1;
    res.status(isConnected ? 200 : 503).json({
      status: isConnected ? "ok" : "degraded",
      service: "socialic-backend",
      environment: CONFIG.NODE_ENV,
      database: {
        connected: isConnected,
        name: isConnected ? mongoose.connection.name : CONFIG.MONGODB_DB_NAME,
        registeredModels: PHASE1_MODEL_REGISTRY.length,
      },
      uptimeSeconds: Math.round(process.uptime()),
    });
  };

  // Platform diagnostics stay outside tenant resolution so uptime probes work on bare hosts.
  app.get("/health", healthHandler);
  app.get("/api/health", healthHandler);

  app.get("/api/db/collections", async (_req: Request, res: Response) => {
    if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
      res.status(503).json({ error: "Database not connected" });
      return;
    }

    const db = mongoose.connection.db;
    const existing = await db.listCollections().toArray();
    const existingNames = new Set(existing.map((c) => c.name));

    const summary = await Promise.all(
      PHASE1_MODEL_REGISTRY.map(async ({ layer, collectionName }) => {
        const exists = existingNames.has(collectionName);
        if (!exists) {
          return {
            layer,
            collectionName,
            exists: false,
            documentCount: 0,
            indexCount: 0,
          };
        }
        const col = db.collection(collectionName);
        const [documentCount, indexes] = await Promise.all([
          col.estimatedDocumentCount(),
          col.indexes(),
        ]);
        return {
          layer,
          collectionName,
          exists: true,
          documentCount,
          indexCount: indexes.length,
        };
      }),
    );

    res.json({
      database: mongoose.connection.name,
      totalRegistered: PHASE1_MODEL_REGISTRY.length,
      collections: summary,
    });
  });

  // Zero-trust boundary: all downstream /api/* domain routes require an active resolved tenant.
  app.use("/api", tenantResolver);
  app.use("/api/tenant", tenantRouter);
  app.use("/api/auth", authRouter);
  app.use("/api/profile", profileRouter);
  app.use("/api/businesses", businessRouter);
  app.use("/api/contacts", contactsRouter);

  app.use((_req: Request, res: Response) => {
    res.status(404).json({ error: "Route not found", code: "NOT_FOUND" });
  });

  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    void _next;

    const shouldLog = process.env.NODE_ENV !== "test";

    if (err instanceof AuthError || err instanceof AppError) {
      if (shouldLog) {
        console.warn(
          `[API:${err.statusCode}] ${req.method} ${req.originalUrl} (${err.code}): ${err.message}`,
        );
      }
      res.status(err.statusCode).json({ error: err.message, code: err.code });
      return;
    }

    if (err instanceof ZodError) {
      if (shouldLog) {
        console.warn(
          `[API:400] ${req.method} ${req.originalUrl} (VALIDATION_ERROR): ${err.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`,
        );
      }
      res.status(400).json({
        error: "Invalid request payload",
        code: "VALIDATION_ERROR",
        issues: err.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      });
      return;
    }

    const message =
      err instanceof Error ? err.message : "Internal server error";
    const status = message.startsWith("Origin not allowed by CORS") ? 403 : 500;
    if (shouldLog) {
      if (status >= 500) {
        console.error(
          `[API:${status}] ${req.method} ${req.originalUrl}:`,
          err,
        );
      } else {
        console.warn(
          `[API:${status}] ${req.method} ${req.originalUrl}: ${message}`,
        );
      }
    }
    res.status(status).json({ error: message });
  });

  return app;
}
