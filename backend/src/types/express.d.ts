import type { ICommunity } from "../models/community.model";

declare global {
  namespace Express {
    interface Request {
      tenant?: ICommunity;
      tenantLookupKey?: string;
    }
  }
}

export {};