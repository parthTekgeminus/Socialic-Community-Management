import {
  Router,
  type CookieOptions,
  type Request,
  type Response,
} from "express";
import { z } from "zod";
import { CONFIG } from "../config/config";
import { requireAuth } from "../middleware/requireAuth";
import { UserModel, type IUser } from "../models/user.model";
import {
  AuthError,
  requestOtpChallenge,
  revokeRefreshSession,
  rotateRefreshSession,
  verifyOtpAndIssueSession,
} from "../services/auth.service";

export const REFRESH_COOKIE_NAME = "socialic_refresh_token";

const RequestOtpSchema = z.object({
  phone: z.string().trim().min(7).max(24),
});

const VerifyOtpSchema = z.object({
  challengeId: z.string().trim().min(1),
  phone: z.string().trim().min(7).max(24),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "OTP must be a 6-digit code"),
});

export interface PublicUserDto {
  uid: string;
  communityId: string;
  phone: string;
  alternatePhone?: string;
  email?: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  designation?: string;
  employer?: string;
  chapterId?: string;
  role: IUser["role"];
  isVerified: boolean;
  isProfileSubmitted: boolean;
  isBusinessSubmitted: boolean;
  customFields: Record<string, unknown>;
}

export function sanitizePublicUser(user: IUser): PublicUserDto {
  return {
    uid: user.uid,
    communityId: user.communityId,
    phone: user.phone,
    alternatePhone: user.alternatePhone,
    email: user.email,
    firstName: user.firstName,
    middleName: user.middleName,
    lastName: user.lastName,
    designation: user.designation,
    employer: user.employer,
    chapterId: user.chapterId,
    role: user.role,
    isVerified: user.isVerified,
    isProfileSubmitted: user.isProfileSubmitted,
    isBusinessSubmitted: user.isBusinessSubmitted,
    customFields: user.customFields,
  };
}

function getBaseRefreshCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: CONFIG.NODE_ENV === "production",
    path: "/api/auth",
  };
}

export function setRefreshCookie(
  res: Response,
  token: string,
  expiresAt: Date,
): void {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    ...getBaseRefreshCookieOptions(),
    expires: expiresAt,
  });
}

function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE_NAME, getBaseRefreshCookieOptions());
}

function requireTenantContext(req: Request) {
  if (!req.tenant) {
    throw new AuthError(
      500,
      "TENANT_CONTEXT_MISSING",
      "Tenant context missing",
    );
  }
  return req.tenant;
}

export const authRouter = Router();

authRouter.post("/otp/request", async (req: Request, res: Response) => {
  const tenant = requireTenantContext(req);
  const { phone } = RequestOtpSchema.parse(req.body);

  const challenge = await requestOtpChallenge({
    communityId: tenant.communityId,
    communityName: tenant.branding.name,
    rawPhone: phone,
  });

  res.status(200).json({
    challengeId: challenge.challengeId,
    phone: challenge.phone,
    expiresAt: challenge.expiresAt.toISOString(),
    provider: challenge.provider,
  });
});

authRouter.post("/otp/verify", async (req: Request, res: Response) => {
  const tenant = requireTenantContext(req);
  const body = VerifyOtpSchema.parse(req.body);

  const bundle = await verifyOtpAndIssueSession({
    communityId: tenant.communityId,
    challengeId: body.challengeId,
    rawPhone: body.phone,
    otp: body.otp,
    userAgent: req.get("user-agent"),
    ipAddress: req.ip,
  });

  setRefreshCookie(res, bundle.refreshToken, bundle.refreshExpiresAt);
  res.status(200).json({
    accessToken: bundle.accessToken,
    expiresInSeconds: bundle.expiresInSeconds,
    user: sanitizePublicUser(bundle.user),
  });
});

authRouter.post("/refresh", async (req: Request, res: Response) => {
  const tenant = requireTenantContext(req);
  const rawToken = req.cookies?.[REFRESH_COOKIE_NAME];

  if (typeof rawToken !== "string" || !rawToken) {
    clearRefreshCookie(res);
    throw new AuthError(
      401,
      "REFRESH_TOKEN_MISSING",
      "No active refresh session cookie found",
    );
  }

  try {
    const bundle = await rotateRefreshSession({
      communityId: tenant.communityId,
      rawRefreshToken: rawToken,
      userAgent: req.get("user-agent"),
      ipAddress: req.ip,
    });

    setRefreshCookie(res, bundle.refreshToken, bundle.refreshExpiresAt);
    res.status(200).json({
      accessToken: bundle.accessToken,
      expiresInSeconds: bundle.expiresInSeconds,
      user: sanitizePublicUser(bundle.user),
    });
  } catch (err) {
    clearRefreshCookie(res);
    throw err;
  }
});

authRouter.post("/logout", async (req: Request, res: Response) => {
  const tenant = requireTenantContext(req);
  const rawToken =
    typeof req.cookies?.[REFRESH_COOKIE_NAME] === "string"
      ? req.cookies[REFRESH_COOKIE_NAME]
      : undefined;

  await revokeRefreshSession({
    communityId: tenant.communityId,
    rawRefreshToken: rawToken,
  });

  clearRefreshCookie(res);
  res.status(200).json({ loggedOut: true });
});

authRouter.get("/me", requireAuth, async (req: Request, res: Response) => {
  const tenant = requireTenantContext(req);
  const auth = req.auth;
  if (!auth) {
    throw new AuthError(401, "UNAUTHENTICATED", "Authentication required");
  }

  const user = await UserModel.findOne({
    communityId: tenant.communityId,
    uid: auth.sub,
  })
    .lean<IUser>()
    .exec();

  if (!user) {
    throw new AuthError(404, "USER_NOT_FOUND", "User profile not found");
  }

  res.status(200).json({ user: sanitizePublicUser(user) });
});
