import { connectDB, disconnectDB } from "../config/database";
import { PHASE1_MODEL_REGISTRY } from "../models";

function isCollectionExistsError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const mongoErr = err as { code?: number; codeName?: string };
  return mongoErr.code === 48 || mongoErr.codeName === "NamespaceExists";
}

/**
 * Materializes all 14 Phase 1 collections and synchronizes Mongoose indexes
 * on `socialic_dev` so MongoDB Compass displays every collection and index immediately.
 */
async function initCollections(): Promise<void> {
  const conn = await connectDB();
  const db = conn.db;
  if (!db) {
    throw new Error("MongoDB native database handle is unavailable.");
  }

  const existing = new Set(
    (await db.listCollections().toArray()).map((item) => item.name),
  );

  console.log(
    `\n[INIT] Provisioning ${PHASE1_MODEL_REGISTRY.length} Phase 1 collections in "${conn.name}"...\n`,
  );

  for (const { layer, collectionName, model } of PHASE1_MODEL_REGISTRY) {
    let createdNow = false;
    if (!existing.has(collectionName)) {
      try {
        await model.createCollection();
        createdNow = true;
      } catch (err) {
        if (!isCollectionExistsError(err)) throw err;
      }
    }

    await model.syncIndexes();
    const indexCount = (await db.collection(collectionName).indexes()).length;
    const statusLabel = createdNow ? "CREATED" : "EXISTS ";
    console.log(
      `  [Layer ${layer}] ${statusLabel}  ${collectionName.padEnd(20)} | indexes synced: ${indexCount}`,
    );
  }

  console.log(
    "\n[INIT] All 14 collections & indexes are ready for MongoDB Compass.\n",
  );
}

initCollections()
  .catch((err) => {
    console.error(
      `[INIT] Failed: ${err instanceof Error ? err.message : String(err)}`,
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDB();
  });
