import { CONFIG } from "./config/config";
import { connectDB, disconnectDB } from "./config/database";
import { createApp } from "./app";

async function startServer(): Promise<void> {
  await connectDB();

  const app = createApp();
  const server = app.listen(CONFIG.PORT, () => {
    console.log(
      `[SERVER] Socialic backend listening on http://localhost:${CONFIG.PORT} (env=${CONFIG.NODE_ENV}, otpProvider=${CONFIG.OTP_PROVIDER})`,
    );
  });

  const shutdown = async (signal: string) => {
    console.log(`[SERVER] Received ${signal}, shutting down cleanly...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

startServer().catch((err) => {
  console.error(
    `[SERVER] Failed to start: ${err instanceof Error ? err.message : String(err)}`
  );
  process.exit(1);
});
