import type { NextFunction, Request, Response } from "express";
import type { IUser } from "../models/user.model";
import { verifyAccessToken } from "../services/auth.service";

export function extractBearerToken(
  authorizationHeader: string | undefined,
): string | undefined {
  if (!authorizationHeader) return undefined;
  const parts = authorizationHeader.trim().split(/\s+/);
  if (parts.length !== 2) return undefined;
  const [scheme, token] = parts;
  if (!scheme || !token || scheme.toLowerCase() !== "bearer") {
    return undefined;
  }
  return token;
}

export function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const tenant = req.tenant;
  if (!tenant) {
    res.status(500).json({
      error: "Tenant context missing",
      code: "TENANT_CONTEXT_MISSING",
    });
    return;
  }

  const token = extractBearerToken(req.headers.authorization);
  if (!token) {
    res.status(401).json({
      error: "Authorization Bearer token is required",
      code: "MISSING_TOKEN",
    });
    return;
  }

  try {
    req.auth = verifyAccessToken(token, tenant.communityId);
    next();
  } catch (err) {
    next(err);
  }
}

export function optionalAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const tenant = req.tenant;
  if (!tenant) {
    res.status(500).json({
      error: "Tenant context missing",
      code: "TENANT_CONTEXT_MISSING",
    });
    return;
  }

  const token = extractBearerToken(req.headers.authorization);
  if (!token) {
    next();
    return;
  }

  try {
    req.auth = verifyAccessToken(token, tenant.communityId);
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...allowedRoles: IUser["role"][]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.auth) {
      res.status(401).json({
        error: "Authentication required",
        code: "UNAUTHENTICATED",
      });
      return;
    }

    if (!allowedRoles.includes(req.auth.role)) {
      res.status(403).json({
        error: "Insufficient permissions for this action",
        code: "FORBIDDEN",
      });
      return;
    }
    next();
  };
}
