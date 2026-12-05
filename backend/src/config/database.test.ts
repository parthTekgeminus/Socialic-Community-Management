import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { MONGO_CONNECT_OPTIONS, verifyExpectedDbName } from "./database";
import { PHASE1_MODEL_REGISTRY } from "../models";

describe("database config and Phase 1 model registry", () => {
  it("enforces EXPECTED_DB_NAME guard cleanly without throwing on match", () => {
    assert.doesNotThrow(() =>
      verifyExpectedDbName("socialic_dev", "socialic_dev"),
    );
    assert.doesNotThrow(() => verifyExpectedDbName("any_db", ""));
    assert.throws(
      () => verifyExpectedDbName("jsgbiznetwork_prod", "socialic_dev"),
      /wrong-environment DB guard/,
    );
  });

  it("sets M0-safe pool bounds and socialic_dev default dbName", () => {
    assert.equal(MONGO_CONNECT_OPTIONS.maxPoolSize, 15);
    assert.equal(MONGO_CONNECT_OPTIONS.minPoolSize, 2);
    assert.ok(MONGO_CONNECT_OPTIONS.dbName);
  });

  it("registers all 14 unique Phase 1 collections", () => {
    assert.equal(PHASE1_MODEL_REGISTRY.length, 14);
    const names = new Set(PHASE1_MODEL_REGISTRY.map((entry) => entry.collectionName));
    assert.equal(names.size, 14);
  });
});
