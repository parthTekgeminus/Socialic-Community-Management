import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import z from "zod";
import { CONFIG } from "../config/config";
import { OtpChallengeModel } from "../models/otpChallenge.model";
import { SessionModel } from "../models/session.model";
import { UserModel, type IUser } from "../models/user.model";
import { getOtpProvider, type OtpSender } from "./otp-provider.service";

export class AuthError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "AuthError";
  }
}

const AccessClaimsSchema = z.object({
  sub: z.string().min(1),
  communityId: z.string().min(1),
  role: z.enum(["member", "community_admin", "super_admin"]),
  sessionId: z.string().min(1),
});

export type AccessTokenClaims = z.infer<typeof AccessClaimsSchema>;

export interface AuthSessionBundle {
  accessToken: string;
  expiresInSeconds: number;
  refreshToken: string;
  refreshExpiresAt: Date;
  user: IUser;
}

export function normalizePhoneE164(rawPhone: string): string {
  const compact = rawPhone.trim().replace(/[\s()-]/g, "");
  const normalized = compact.startsWith("00")
    ? `+${compact.slice(2)}`
    : compact;

  if (/^\+[1-9]\d{7,14}$/.test(normalized)) {
    return normalized;
  }

  if (/^0[6-9]\d{9}$/.test(normalized)) {
    return `+91${normalized.slice(1)}`;
  }
  if (/^[6-9]\d{9}$/.test(normalized)) {
    return `+91${normalized}`;
  }

  throw new AuthError(
    400,
    "INVALID_PHONE",
    "Enter a valid mobile number in E164 (e.g. +919800000001) or 10-digit Indian format",
  );
}

export function generateNumericOtp(
  env: Pick<
    typeof CONFIG,
    "NODE_ENV" | "OTP_PROVIDER" | "DEV_OTP" | "TEST_OTP"
  > = CONFIG,
): string {
  if (env.OTP_PROVIDER === "dev") {
    if (env.NODE_ENV === "development" && env.DEV_OTP) {
      return env.DEV_OTP;
    }
    if (env.NODE_ENV === "test" && env.TEST_OTP) {
      return env.TEST_OTP;
    }
  }

  return String(crypto.randomInt(100_000, 1_000_000));
}

export function hashOtpCode(challengeId: string, otp: string): string {
  return crypto
    .createHmac("sha256", CONFIG.JWT_ACCESS_SECRET)
    .update(`${challengeId}:${otp.trim()}`)
    .digest("hex");
}

export function verifyOtpHash(
  challengeId: string,
  candidateOtp: string,
  storedHash: string,
): boolean {
  const candidateHex = hashOtpCode(challengeId, candidateOtp);
  const a = Buffer.from(candidateHex, "hex");
  const b = Buffer.from(storedHash, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function hashRefreshToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function signAccessToken(claims: {
  uid: string;
  communityId: string;
  role: IUser["role"];
  sessionId: string;
}): string {
  return jwt.sign(
    {
      communityId: claims.communityId,
      role: claims.role,
      sessionId: claims.sessionId,
    },
    CONFIG.JWT_ACCESS_SECRET,
    {
      subject: claims.uid,
      issuer: "socialic-api",
      expiresIn: CONFIG.JWT_ACCESS_TTL_SECONDS,
    },
  );
}

export function verifyAccessToken(
  token: string,
  expectedCommunityId: string,
): AccessTokenClaims {
  try {
    const decoded = jwt.verify(token, CONFIG.JWT_ACCESS_SECRET, {
      issuer: "socialic-api",
    });
    const parsed = AccessClaimsSchema.safeParse(decoded);
    if (!parsed.success) {
      throw new AuthError(
        401,
        "INVALID_TOKEN",
        "Malformed access token claims",
      );
    }
    if (parsed.data.communityId !== expectedCommunityId) {
      throw new AuthError(
        403,
        "TOKEN_TENANT_MISMATCH",
        "Session token does not belong to this community",
      );
    }
    return parsed.data;
  } catch (err) {
    if (err instanceof AuthError) throw err;
    if (err instanceof jwt.TokenExpiredError) {
      throw new AuthError(401, "TOKEN_EXPIRED", "Access token has expired");
    }
    throw new AuthError(401, "INVALID_TOKEN", "Invalid access token");
  }
}

export async function requestOtpChallenge(
  params: {
    communityId: string;
    communityName: string;
    rawPhone: string;
  },
  sender: OtpSender = getOtpProvider(),
): Promise<{
  challengeId: string;
  phone: string;
  expiresAt: Date;
  provider: string;
}> {
  const phone = normalizePhoneE164(params.rawPhone);
  const now = new Date();
  const cooldownCutoff = new Date(
    now.getTime() - CONFIG.OTP_RESEND_COOLDOWN_SECONDS * 1000,
  );

  const recentChallenge = await OtpChallengeModel.findOne({
    communityId: params.communityId,
    phone,
    used: false,
    createdAt: { $gt: cooldownCutoff },
  })
    .lean()
    .exec();

  if (recentChallenge) {
    throw new AuthError(
      429,
      "OTP_COOLDOWN",
      `Please wait ${CONFIG.OTP_RESEND_COOLDOWN_SECONDS} seconds before requesting another OTP`,
    );
  }

  // Invalidate older unused challenges so only the newest OTP stays valid.
  await OtpChallengeModel.updateMany(
    { communityId: params.communityId, phone, used: false },
    { $set: { used: true } },
  ).exec();

  const challengeId = `otp_${crypto.randomUUID()}`;
  const otp = generateNumericOtp();
  const expiresAt = new Date(now.getTime() + CONFIG.OTP_TTL_SECONDS * 1000);

  await OtpChallengeModel.create({
    challengeId,
    communityId: params.communityId,
    phone,
    otpHash: hashOtpCode(challengeId, otp),
    attempts: 0,
    used: false,
    createdAt: now,
    expiresAt,
  });

  try {
    const dispatch = await sender.sendOtp({
      phoneE164: phone,
      otp,
      communityName: params.communityName,
      ttlSeconds: CONFIG.OTP_TTL_SECONDS,
    });

    return {
      challengeId,
      phone,
      expiresAt,
      provider: dispatch.provider,
    };
  } catch (err) {
    await OtpChallengeModel.updateOne(
      { challengeId },
      { $set: { used: true } },
    ).exec();
    throw new AuthError(
      502,
      "OTP_DELIVERY_FAILED",
      err instanceof Error ? err.message : "Failed to deliver OTP",
    );
  }
}

async function createSessionForUser(params: {
  user: IUser;
  userAgent?: string;
  ipAddress?: string;
}): Promise<AuthSessionBundle> {
  const sessionId = `ses_${crypto.randomUUID()}`;
  const rawRefreshToken = crypto.randomBytes(32).toString("base64url");
  const refreshExpiresAt = new Date(
    Date.now() + CONFIG.REFRESH_TOKEN_TTL_DAYS * 86_400_000,
  );

  await SessionModel.create({
    sessionId,
    communityId: params.user.communityId,
    uid: params.user.uid,
    refreshTokenHash: hashRefreshToken(rawRefreshToken),
    userAgent: params.userAgent,
    ipAddress: params.ipAddress,
    isRevoked: false,
    expiresAt: refreshExpiresAt,
  });

  const accessToken = signAccessToken({
    uid: params.user.uid,
    communityId: params.user.communityId,
    role: params.user.role,
    sessionId,
  });

  return {
    accessToken,
    expiresInSeconds: CONFIG.JWT_ACCESS_TTL_SECONDS,
    refreshToken: rawRefreshToken,
    refreshExpiresAt,
    user: params.user,
  };
}

export async function verifyOtpAndIssueSession(params: {
  communityId: string;
  challengeId: string;
  rawPhone: string;
  otp: string;
  userAgent?: string;
  ipAddress?: string;
}): Promise<AuthSessionBundle> {
  const phone = normalizePhoneE164(params.rawPhone);
  const now = new Date();

  const challenge = await OtpChallengeModel.findOne({
    challengeId: params.challengeId,
    communityId: params.communityId,
    phone,
  })
    .lean()
    .exec();

  if (!challenge) {
    throw new AuthError(404, "OTP_NOT_FOUND", "OTP challenge not found");
  }
  if (challenge.used) {
    throw new AuthError(
      400,
      "OTP_ALREADY_USED",
      "This OTP has already been used",
    );
  }
  if (challenge.expiresAt <= now) {
    throw new AuthError(400, "OTP_EXPIRED", "This OTP has expired");
  }
  if (challenge.attempts >= CONFIG.OTP_MAX_ATTEMPTS) {
    throw new AuthError(
      429,
      "OTP_MAX_ATTEMPTS",
      "Maximum verification attempts reached. Request a new OTP",
    );
  }

  if (!verifyOtpHash(challenge.challengeId, params.otp, challenge.otpHash)) {
    await OtpChallengeModel.updateOne(
      { challengeId: challenge.challengeId },
      { $inc: { attempts: 1 } },
    ).exec();
    throw new AuthError(401, "INVALID_OTP", "Incorrect verification code");
  }

  // Atomic claim guards against concurrent verification of the same OTP.
  const consumed = await OtpChallengeModel.findOneAndUpdate(
    {
      challengeId: challenge.challengeId,
      communityId: params.communityId,
      phone,
      used: false,
      expiresAt: { $gt: now },
      attempts: { $lt: CONFIG.OTP_MAX_ATTEMPTS },
    },
    { $set: { used: true } },
    { returnDocument: "after" },
  )
    .lean()
    .exec();

  if (!consumed) {
    throw new AuthError(
      409,
      "OTP_ALREADY_USED",
      "OTP challenge is no longer active",
    );
  }

  const user = await UserModel.findOneAndUpdate(
    { communityId: params.communityId, phone },
    {
      $set: { isVerified: true },
      $setOnInsert: {
        uid: `usr_${crypto.randomUUID()}`,
        communityId: params.communityId,
        phone,
        firstName: "Community",
        lastName: "Member",
        role: "member",
        isProfileSubmitted: false,
        isBusinessSubmitted: false,
        customFields: {},
      },
    },
    { upsert: true, returnDocument: "after" },
  )
    .lean<IUser>()
    .exec();

  if (!user) {
    throw new AuthError(
      500,
      "USER_UPSERT_FAILED",
      "Failed to load user record",
    );
  }

  return createSessionForUser({
    user,
    userAgent: params.userAgent,
    ipAddress: params.ipAddress,
  });
}

export async function rotateRefreshSession(params: {
  communityId: string;
  rawRefreshToken: string;
  userAgent?: string;
  ipAddress?: string;
}): Promise<AuthSessionBundle> {
  const tokenHash = hashRefreshToken(params.rawRefreshToken);
  const now = new Date();

  const revokeOld = await SessionModel.findOneAndUpdate(
    {
      communityId: params.communityId,
      refreshTokenHash: tokenHash,
      isRevoked: false,
      expiresAt: { $gt: now },
    },
    { $set: { isRevoked: true } },
  )
    .lean()
    .exec();

  if (!revokeOld) {
    // Reuse detection: if an already-revoked token returns, invalidate all sessions for that user.
    const reused = await SessionModel.findOne({
      communityId: params.communityId,
      refreshTokenHash: tokenHash,
      isRevoked: true,
    })
      .lean()
      .exec();

    if (reused) {
      await SessionModel.updateMany(
        { communityId: params.communityId, uid: reused.uid },
        { $set: { isRevoked: true } },
      ).exec();
      throw new AuthError(
        401,
        "REFRESH_TOKEN_REUSED",
        "Session compromised; all session revoked. Please sign in again",
      );
    }

    throw new AuthError(
      401,
      "INVALID_REFRESH_TOKEN",
      "Refresh session is expired or invalid",
    );
  }

  const user = await UserModel.findOne({
    communityId: params.communityId,
    uid: revokeOld.uid,
  })
    .lean<IUser>()
    .exec();

  if (!user) {
    throw new AuthError(401, "USER_NOT_FOUND", "User account no longer exists");
  }

  return createSessionForUser({
    user,
    userAgent: params.userAgent,
    ipAddress: params.ipAddress,
  });
}

export async function revokeRefreshSession(params: {
  communityId: string;
  rawRefreshToken?: string;
}): Promise<void> {
  if (!params.rawRefreshToken) return;
  await SessionModel.updateOne(
    {
      communityId: params.communityId,
      refreshTokenHash: hashRefreshToken(params.rawRefreshToken),
    },
    { $set: { isRevoked: true } },
  ).exec();
}
