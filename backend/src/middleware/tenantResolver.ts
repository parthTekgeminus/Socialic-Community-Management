import type { NextFunction, Request, Response } from "express";
import { CONFIG } from "../config/config";
import { CommunityModel, type ICommunity } from "../models/community.model";

const CACHE_TTL_MS = 30_000;
const IGNORED_HOSTS = new Set([
  "localhost",
  "127.0.0.1",
  "::1",
  "socialic.com",
  "www.socialic.com",
  "api.socialic.com",
]);
const SLUG_REGEX = /^[a-z0-9-]+$/;

interface CacheEntry {
  community: ICommunity | null;
  expiresAt: number;
}

export interface TenantLookup {
  cacheKey: string;
  slug?: string;
  customDomain?: string;
}

const tenantCache = new Map<string, CacheEntry>();

function readSingleHeader(
  value: string | string[] | undefined,
): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw) return undefined;
  const first = raw.split(",")[0]?.trim();
  return first || undefined;
}

export function normalizeHost(rawHost: string | undefined): string | undefined {
  if (!rawHost) return undefined;
  const cleaned = rawHost.trim()
    .replace(/\.$/, "")
    .replace(/:\d+$/, "")
    .replace(/\.$/, "")
    .toLowerCase();
  
  return cleaned || undefined;
}

function extractSubdomainSlug(
  host: string,
  baseDomain: string,
): string | undefined {
  const suffix = `.${baseDomain}`;
  if (!host.endsWith(suffix)) return undefined;
  const sub = host.slice(0, -suffix.length);
  if (!sub || sub.includes(".") || sub === "www" || sub === "api") {
    return undefined;
  }
  return SLUG_REGEX.test(sub) ? sub : undefined;
}

export function resolveTenantLookup(req: Request): TenantLookup | null {
  if (CONFIG.NODE_ENV !== "production") {
    const devslug = readSingleHeader(
      req.headers["x-tenant-slug"],
    )?.toLowerCase();
    if (devslug && SLUG_REGEX.test(devslug)) {
      return { cacheKey: `slug:${devslug}`, slug: devslug };
    }
  }

  const forwardedHost = readSingleHeader(req.headers["x-forwarded-host"]);
  const host = normalizeHost(
    forwardedHost ?? readSingleHeader(req.headers.host),
  );
  if (!host || IGNORED_HOSTS.has(host)) {
    return null;
  }

  const prodSlug = extractSubdomainSlug(host, "socialic.com");
  if (prodSlug) {
    return { cacheKey: `slug:${prodSlug}`, slug: prodSlug };
  }

  const localSlug = extractSubdomainSlug(host, "localhost");
  if (localSlug) {
    return { cacheKey: `slug:${localSlug}`, slug: localSlug };
  }

  return { cacheKey: `domain:${host}`, customDomain: host };
}

export function invalidateTenantCache(key?: string): void {
  if (key) {
    tenantCache.delete(key);
    return;
  }
  tenantCache.clear();
}

async function loadCommunity(lookup: TenantLookup): Promise<ICommunity | null> {
  const cached = tenantCache.get(lookup.cacheKey);
  const now = Date.now();
  if (cached && cached.expiresAt > now) {
    return cached.community;
  }

  const filter = lookup.slug
    ? { slug: lookup.slug }
    : { customDomain: lookup.customDomain };

  const community = await CommunityModel.findOne(filter)
    .lean<ICommunity>()
    .exec();

  // Cache hits for 30s; avoid long negative caching so newly registered tenants resolve promptly.
  if (community) {
    tenantCache.set(lookup.cacheKey, {
      community,
      expiresAt: now + CACHE_TTL_MS,
    });
  } else {
    tenantCache.delete(lookup.cacheKey);
  }

  return community;
}

export async function tenantResolver(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const lookup = resolveTenantLookup(req);
    if (!lookup) {
      res.status(404).json({
        error: "Community tenant could not be resolved from host",
        code: "TENANT_NOT_FOUND",
      });
      return;
    }

    const community = await loadCommunity(lookup);
    if (!community) {
      res.status(404).json({
        error: "Community not found",
        code: "TENANT_NOT_FOUND",
      });
      return;
    }

    if (community.status !== "active") {
      res.status(403).json({
        error: `Community is currently ${community.status}`,
        code: "TENANT_INACTIVE",
      });
      return;
    }

    req.tenant = community;
    req.tenantLookupKey = lookup.cacheKey;
    next();
  } catch (err) {
    next(err);
  }
}
