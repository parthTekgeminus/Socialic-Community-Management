import { connectDB, disconnectDB } from "../config/database";
import { PHASE1_MODEL_REGISTRY } from "../models/index";

async function verifyDatabase(): Promise<void> {
  const conn = await connectDB();
  const db = conn.db;
  if (!db) {
    throw new Error("MongoDB native database handle is unavailable.");
  }

  const live = new Set(
    (await db.listCollections().toArray()).map((c) => c.name),
  );
  console.log(
    `\n[VERIFY] Database "${conn.name}" live collection inventory:\n`,
  );

  let missingCount = 0;
  for (const { layer, collectionName } of PHASE1_MODEL_REGISTRY) {
    const exists = live.has(collectionName);
    if (!exists) {
      missingCount += 1;
      console.log(`  [Layer ${layer}] MISSING  ${collectionName}`);
      continue;
    }
    const col = db.collection(collectionName);
    const [docs, indexes] = await Promise.all([
      col.countDocuments(),
      col.indexes(),
    ]);
    console.log(
      `  [Layer ${layer}] OK       ${collectionName.padEnd(20)} | docs: ${String(docs).padStart(3)} | indexes: ${indexes.length}`,
    );
  }

  console.log(
    `\n[VERIFY] Total live collections: ${live.size}/${PHASE1_MODEL_REGISTRY.length} (missing: ${missingCount})\n`,
  );
  if (missingCount > 0) {
    process.exitCode = 1;
  }
}

verifyDatabase()
  .catch((err) => {
    console.error(
      `[VERIFY] Failed: ${err instanceof Error ? err.message : String(err)}`,
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDB();
  });
