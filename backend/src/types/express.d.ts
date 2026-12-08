import type { ICommunity } from "../models/community.model";
import type { AccessTokenClaims } from "../services/auth.service";

declare global {
  namespace Express {
    interface Request {
      tenant?: ICommunity;
      tenantLookupKey?: string;
      auth?: AccessTokenClaims;
    }
  }
}

export {};
