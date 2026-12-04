import express, { Request, Response } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import { CONFIG } from "./config/config";
import { PHASE1_MODEL_REGISTRY } from "./models";

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || CONFIG.ALLOWED_ORIGINS.includes(origin)) {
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

  return app;
}
