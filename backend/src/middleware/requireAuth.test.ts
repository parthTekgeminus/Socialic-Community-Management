import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { NextFunction, Request, Response } from "express";
import type { ICommunity } from "../models/community.model";
import { AuthError, signAccessToken } from "../services/auth.service";
import { sanitizePublicUser } from "../routes/auth";
import { extractBearerToken, requireAuth, requireRole } from "./requireAuth";

const TEST_TENANT = {
  communityId: "comm_jsgif_01",
  slug: "jsgif",
} as ICommunity;

function createMockResponse() {
  let statusCode = 200;
  let jsonBody: unknown = null;
  const res = {
    status(code: number) {
      statusCode = code;
      return this;
    },
    json(payload: unknown) {
      jsonBody = payload;
      return this;
    },
  } as unknown as Response;

  return { res, getResult: () => ({ statusCode, jsonBody }) };
}

describe("requireAuth middleware & auth DTO", () => {
  it("extracts valid Bearer tokens and ignores malformed Authorization headers", () => {
    assert.equal(extractBearerToken("Bearer abc.def.ghi"), "abc.def.ghi");
    assert.equal(extractBearerToken("bearer token123"), "token123");
    assert.equal(extractBearerToken("Basic dXNlcjpwYXNz"), undefined);
    assert.equal(extractBearerToken("Bearer"), undefined);
    assert.equal(extractBearerToken(undefined), undefined);
  });

  it("populates req.auth for valid tenant tokens and rejects cross-tenant replay", () => {
    const runMiddleware = (req: Request, res: Response) => {
      let calledNext = false;
      let error: unknown;
      requireAuth(req, res, ((err?: unknown) => {
        calledNext = true;
        error = err;
      }) as NextFunction);
      return { calledNext, error };
    };

    const token = signAccessToken({
      uid: "usr_jsgif_demo_01",
      communityId: "comm_jsgif_01",
      role: "member",
      sessionId: "ses_test_01",
    });

    const validReq = {
      tenant: TEST_TENANT,
      headers: { authorization: `Bearer ${token}` },
    } as unknown as Request;
    const { res } = createMockResponse();

    const validResult = runMiddleware(validReq, res);
    assert.equal(validResult.calledNext, true);
    assert.equal(validResult.error, undefined);
    assert.equal(validReq.auth?.sub, "usr_jsgif_demo_01");

    const crossTenantReq = {
      tenant: { communityId: "comm_other_02" } as ICommunity,
      headers: { authorization: `Bearer ${token}` },
    } as unknown as Request;

    const crossResult = runMiddleware(crossTenantReq, res);
    if (!(crossResult.error instanceof AuthError)) {
      assert.fail("Expected AuthError for cross-tenant token replay");
    }
    assert.equal(crossResult.error.statusCode, 403);
    assert.equal(crossResult.error.code, "TOKEN_TENANT_MISMATCH");
  });

  it("enforces allowed roles in requireRole()", () => {
    const guard = requireRole("community_admin", "super_admin");
    const deniedReq = {
      auth: {
        sub: "usr_1",
        communityId: "comm_jsgif_01",
        role: "member",
        sessionId: "ses_1",
      },
    } as unknown as Request;
    const { res, getResult } = createMockResponse();
    let passed = false;

    guard(deniedReq, res, (() => {
      passed = true;
    }) as NextFunction);

    assert.equal(passed, false);
    assert.equal(getResult().statusCode, 403);
  });

  it("sanitizes internal Mongo fields out of PublicUserDto", () => {
    const rawUser = {
      _id: "mongo_internal_id",
      __v: 0,
      uid: "usr_jsgif_demo_01",
      communityId: "comm_jsgif_01",
      phone: "+919800000001",
      firstName: "Aarav",
      lastName: "Jain",
      role: "member" as const,
      isVerified: true,
      isProfileSubmitted: true,
      isBusinessSubmitted: true,
      customFields: { groupNumber: "251" },
      externalRefs: { jsgUserId: "legacy_99" },
    };

    const safe = sanitizePublicUser(rawUser);
    assert.equal(safe.uid, "usr_jsgif_demo_01");
    assert.equal("_id" in safe, false);
    assert.equal("externalRefs" in safe, false);
  });
});
