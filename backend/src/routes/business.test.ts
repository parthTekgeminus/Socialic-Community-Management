import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { NextFunction, Request, Response } from "express";
import type { ICommunity } from "../models/community.model";
import { optionalAuth } from "../middleware/requireAuth";
import { AuthError } from "../services/auth.service";
import { AppError } from "../utils/errors";
import {
  assertDirectoryReadAccess,
  ListBusinessesQuerySchema,
} from "./business";

describe("Topic 3 routes: optionalAuth & directory guards", () => {
  it("allows anonymous requests in optionalAuth when no Authorization header is sent", () => {
    const req = {
      tenant: { communityId: "comm_jsgif_01" } as ICommunity,
      headers: {},
    } as unknown as Request;
    const res = {} as Response;

    let passed = false;
    let error: unknown;
    optionalAuth(req, res, ((err?: unknown) => {
      passed = true;
      error = err;
    }) as NextFunction);

    assert.equal(passed, true);
    assert.equal(error, undefined);
    assert.equal(req.auth, undefined);
  });

  it("rejects malformed Bearer tokens in optionalAuth instead of downgrading to guest", () => {
    const req = {
      tenant: { communityId: "comm_jsgif_01" } as ICommunity,
      headers: { authorization: "Bearer invalid.jwt.token" },
    } as unknown as Request;
    const res = {} as Response;

    let error: unknown;
    optionalAuth(req, res, ((err?: unknown) => {
      error = err;
    }) as NextFunction);

    if (!(error instanceof AuthError)) {
      assert.fail("Expected AuthError for invalid Bearer token");
    }
    assert.equal(error.statusCode, 401);
  });

  it("enforces publicDirectory and ?mine=true access rules", () => {
    const privateTenant = {
      communityId: "comm_private",
      dependencies: { publicDirectory: false },
    } as ICommunity;

    assert.throws(
      () => assertDirectoryReadAccess({ tenant: privateTenant } as Request),
      (err: unknown) =>
        err instanceof AppError && err.code === "DIRECTORY_PRIVATE",
    );

    const publicTenant = {
      communityId: "comm_jsgif_01",
      dependencies: { publicDirectory: true },
    } as ICommunity;

    assert.doesNotThrow(() =>
      assertDirectoryReadAccess({ tenant: publicTenant } as Request),
    );
    assert.throws(
      () =>
        assertDirectoryReadAccess({ tenant: publicTenant } as Request, {
          requireMine: true,
        }),
      (err: unknown) =>
        err instanceof AppError && err.code === "AUTHENTICATION_REQUIRED",
    );
  });

  it("validates business list pagination and bounds", () => {
    const q = ListBusinessesQuerySchema.parse({
      category: "Packaging & Wood",
      mine: "true",
      page: "2",
      limit: "10",
    });
    assert.deepEqual(q, {
      category: "Packaging & Wood",
      mine: "true",
      page: 2,
      limit: 10,
    });

    assert.throws(() => ListBusinessesQuerySchema.parse({ limit: "200" }));
    
    assert.equal(ListBusinessesQuerySchema.parse({}).page, 1);
  });
});
