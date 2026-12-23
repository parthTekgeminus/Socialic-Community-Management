import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { optionalAuth, requireAuth, requireRole } from "../middleware/requireAuth";
import { sanitizePublicUser, setRefreshCookie } from "./auth";
import {
  CreateBusinessOnBehalfSchema,
  CreateBusinessSchema,
  UpdateBusinessSchema,
  VerifyClaimSchema,
  createBusiness,
  createBusinessOnBehalf,
  deleteBusiness,
  getBusinessById,
  listBusinesses,
  requestBusinessClaimOtp,
  updateBusiness,
  verifyBusinessClaimOtp,
} from "../services/business.service";
import { AppError } from "../utils/errors";

export const ListBusinessesQuerySchema = z.object({
  q: z.string().trim().min(1).max(120).optional(),
  category: z.string().trim().min(1).max(100).optional(),
  city: z.string().trim().min(1).max(80).optional(),
  mine: z.enum(["true", "false"]).optional(),
  page: z.coerce.number().int().min(1).max(500).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export function assertDirectoryReadAccess(
  req: Request,
  options: { requireMine?: boolean } = {},
): void {

  if(!req.tenant) {
    throw new AppError(
        500, 
        "TENANT_CONTEXT_MISSING", 
        "Tenant context missing"
    );
  }

  if (options.requireMine && !req.auth) {
    throw new AppError(
      401,
      "AUTHENTICATION_REQUIRED",
      "Sign in to view your businesses",
    );
  }

  if (!req.tenant.dependencies.publicDirectory && !req.auth) {
    throw new AppError(
      401,
      "DIRECTORY_PRIVATE",
      "Sign in to browse this community's business directory",
    );
  }
}

function readRouteParam(value: string | string[] | undefined): string {
  const normalized = (Array.isArray(value) ? value[0] : value)?.trim();
  if (!normalized) {
    throw new AppError(400, "INVALID_BUSINESS_ID", "Business ID is required");
  }
  return normalized;
}

export const businessRouter = Router();

businessRouter.get("/", optionalAuth, async (req: Request, res: Response) => {
  const query = ListBusinessesQuerySchema.parse(req.query);
  const mineOnly = query.mine === "true";

  assertDirectoryReadAccess(req, { requireMine: mineOnly });

  const viewer = req.auth
    ? { uid: req.auth.sub, role: req.auth.role }
    : undefined;

  const isAdmin = 
    req.auth?.role === "community_admin" || req.auth?.role === "super_admin";

  const result = await listBusinesses({
    communityId: req.tenant!.communityId,
    q: query.q,
    category: query.category,
    city: query.city,
    ownerUid: mineOnly ? req.auth?.sub : undefined,
    includePending: mineOnly || isAdmin,
    page: query.page,
    limit: query.limit,
    viewer,
  });

  res.status(200).json(result);
});


// Registered before /:businessId so "on-behalf" is never captured as an ID.
businessRouter.post(
  "/on-behalf",
  requireAuth,
  requireRole("community_admin", "super_admin"),
  async (req: Request, res: Response) => {
    if (!req.tenant || !req.auth) {
      throw new AppError(401, "UNAUTHENTICATED", "Authentication required");
    }

    const input = CreateBusinessOnBehalfSchema.parse(req.body);
    const result = await createBusinessOnBehalf({
      tenant: req.tenant,
      actorUid: req.auth.sub,
      actorRole: req.auth.role,
      input,
    });

    res.status(201).json(result);
  },
);

businessRouter.post(
  "/:businessId/claim/request",
  async (req: Request, res: Response) => {
    if (!req.tenant) {
      throw new AppError(
        500,
        "TENANT_CONTEXT_MISSING",
        "Tenant context missing",
      );
    }

    const businessId = readRouteParam(req.params.businessId);
    const challenge = await requestBusinessClaimOtp({
      tenant: req.tenant,
      businessId,
    });

    res.status(200).json({
      challengeId: challenge.challengeId,
      expiresAt: challenge.expiresAt.toISOString(),
      provider: challenge.provider,
      maskedPhone: challenge.maskedPhone,
    });
  },
);

businessRouter.post(
  "/:businessId/claim/verify",
  async (req: Request, res: Response) => {
    if (!req.tenant) {
      throw new AppError(
        500,
        "TENANT_CONTEXT_MISSING",
        "Tenant context missing",
      );
    }

    const businessId = readRouteParam(req.params.businessId);
    const body = VerifyClaimSchema.parse(req.body);
    const result = await verifyBusinessClaimOtp({
      tenant: req.tenant,
      businessId,
      challengeId: body.challengeId,
      otp: body.otp,
      userAgent: req.get("user-agent"),
      ipAddress: req.ip,
    });

    setRefreshCookie(
      res,
      result.session.refreshToken,
      result.session.refreshExpiresAt,
    );
    res.status(200).json({
      business: result.business,
      accessToken: result.session.accessToken,
      expiresInSeconds: result.session.expiresInSeconds,
      user: sanitizePublicUser(result.session.user),
    });
  },
);

businessRouter.get("/:businessId", optionalAuth, async (req: Request, res: Response) => {
    assertDirectoryReadAccess(req);
    const businessId = readRouteParam(req.params.businessId);
    const viewer = req.auth
        ? { uid: req.auth.sub, role: req.auth.role }
        : undefined;
    
    const business = await getBusinessById({
        communityId: req.tenant!.communityId,
        businessId,
        viewer,
    });

    res.status(200).json({ business });
});

businessRouter.post("/", requireAuth, async (req: Request, res: Response) => {
    if (!req.tenant || !req.auth) {
        throw new AppError(401, "UNAUTHENTICATED", "Authentication required");
    }

    const input = CreateBusinessSchema.parse(req.body);
    const business = await createBusiness({
        tenant: req.tenant,
        ownerUid: req.auth.sub,
        input,
    });

    res.status(201).json({ business });
});

businessRouter.patch("/:businessId", requireAuth, async (req: Request, res: Response) => {
    if (!req.tenant || !req.auth) {
        throw new AppError(401, "UNAUTHENTICATED", "Authentication required");
    }

    const businessId = readRouteParam(req.params.businessId);
    const input = UpdateBusinessSchema.parse(req.body);

    const business = await updateBusiness({
        tenant: req.tenant,
        businessId,
        actorUid: req.auth.sub,
        actorRole: req.auth.role,
        input,
    });

    res.status(200).json({ business });
});

businessRouter.delete("/:businessId", requireAuth, async (req: Request, res: Response) => {
    if (!req.tenant || !req.auth) {
        throw new AppError(401, "UNAUTHENTICATED", "Authentication required");
    }

    const businessId = readRouteParam(req.params.businessId);
    const result = await deleteBusiness({
        tenant: req.tenant,
        businessId,
        actorUid: req.auth.sub,
        actorRole: req.auth.role,
    });

    res.status(200).json(result);
});