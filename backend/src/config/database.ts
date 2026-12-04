import mongoose from "mongoose";
import { CONFIG } from "./config";

/**
 * MongoDB Atlas connection pool defaults calibrated for Socialic on M0 / M10+:
 * - `maxPoolSize: 15`: Long-running Node async Express server on shared M0 (500 connection cap
 *   across developers, QA testers, and MongoDB Compass). Keeps headroom cleanly within limit.
 * - `minPoolSize: 2`: Small warm baseline avoiding idle socket bloat while preventing cold starts.
 * - `serverSelectionTimeoutMS: 5000`: Fail fast if Atlas primary is unreachable or IP is blocked.
 * - `connectTimeoutMS: 10000`: 10s budget for TLS + SCRAM handshake over WAN.
 * - `socketTimeoutMS: 30000`: 30s OLTP query safety timeout matching MongoDB best practices.
 * - `maxIdleTimeMS: 60000`: Recycle idle pool sockets after 60s to minimize M0 connection churn.
 * - `family: 4`: Forces IPv4 DNS lookup to prevent Windows dual-stack SRV latency spikes.
 */
export const MONGO_CONNECT_OPTIONS: mongoose.ConnectOptions = {
  dbName: CONFIG.MONGODB_DB_NAME,
  maxPoolSize: 15,
  minPoolSize: 2,
  serverSelectionTimeoutMS: 5000,
  connectTimeoutMS: 10000,
  socketTimeoutMS: 30000,
  maxIdleTimeMS: 60000,
  family: 4,
};

/**
 * Guards against connecting to the wrong logical database when EXPECTED_DB_NAME is configured.
 * Never logs URIs or credentials.
 */
export function verifyExpectedDbName(actualDbName: string, expectedDbName = CONFIG.EXPECTED_DB_NAME): void {
  if (expectedDbName && actualDbName !== expectedDbName) {
    throw new Error(
      `FATAL: Connected to database "${actualDbName}", expected "${expectedDbName}". Aborting (wrong-environment DB guard).`
    );
  }
}

/**
 * Establishes or reuses the singleton Mongoose connection to MongoDB Atlas.
 */
export async function connectDB(uri = CONFIG.MONGODB_URI): Promise<mongoose.Connection> {
  if (!uri) {
    throw new Error("MONGODB_URI is not set. Add it to .env.development or .env.");
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const conn = await mongoose.connect(uri, MONGO_CONNECT_OPTIONS);
  const actualDbName = conn.connection.name;
  verifyExpectedDbName(actualDbName);

  console.log(
    `[DB] Connected to MongoDB host "${conn.connection.host}" (database: "${actualDbName}")`
  );
  return conn.connection;
}

/**
 * Gracefully disconnects the active Mongoose connection.
 */
export async function disconnectDB(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    console.log("[DB] MongoDB connection closed.");
  }
}
