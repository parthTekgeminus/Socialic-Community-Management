import { Router, type Request, type Response } from "express";
import { requireAuth } from "../middleware/requireAuth";
import {
  getMemberProfile,
  UpdateProfileSchema,
  updateMemberProfile,
} from "../services/profile.service";
import { AppError } from "../utils/errors";
import { sanitizePublicUser } from "./auth";

export const profileRouter = Router();

profileRouter.use(requireAuth);

profileRouter.get("/", async (req: Request, res: Response) => {
  if (!req.tenant || !req.auth) {
    throw new AppError(401, "UNAUTHENTICATED", "Authentication required");
  }

  const user = await getMemberProfile(req.tenant.communityId, req.auth.sub);
  res.status(200).json({ profile: sanitizePublicUser(user) });
});

profileRouter.put("/", async (req: Request, res: Response) => {
  if (!req.tenant || !req.auth) {
    throw new AppError(401, "UNAUTHENTICATED", "Authentication required");
  }

  const input = UpdateProfileSchema.parse(req.body);
  const updated = await updateMemberProfile({
    tenant: req.tenant,
    uid: req.auth.sub,
    input,
  });

  res.status(200).json({
    profile: sanitizePublicUser(updated),
  });
});
