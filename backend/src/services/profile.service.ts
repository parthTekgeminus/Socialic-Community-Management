import { z } from "zod";
import type { ICommunity } from "../models/community.model";
import { CommunityChapterModel } from "../models/communityChapter.model";
import { UserModel, type IUser } from "../models/user.model";
import { scopeByTenant } from "../repositories/tenant-scope";
import {
  compileCustomFieldsValidator,
  stripNullishFields,
} from "./schema-validator.service";
import { AppError, isMongoDuplicateKeyError } from "../utils/errors";

export const UpdateProfileSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(80),
  middleName: z.string().trim().max(80).optional(),
  lastName: z.string().trim().min(1, "Last name is required").max(80),
  email: z
    .union([z.string().trim().email("Invalid email address"), z.literal("")])
    .optional(),
  alternatePhone: z.string().trim().max(24).optional(),
  designation: z.string().trim().max(120).optional(),
  employer: z.string().trim().max(160).optional(),
  chapterId: z.string().trim().max(80).optional(),
  customFields: z.record(z.unknown()).default({}),
});

export type UpdateProfileInput = z.infer<typeof UpdateProfileSchema>;

export function validateTenantCustomFields(
  specs: ICommunity["dataSchemas"]["memberFields"],
  rawCustomFields: Record<string, unknown>,
): Record<string, unknown> {
  const preCleaned = stripNullishFields(rawCustomFields);
  const validator = compileCustomFieldsValidator(specs);
  const validated = validator.parse(preCleaned);
  return stripNullishFields(validated as Record<string, unknown>);
}

export async function getMemberProfile(
  communityId: string,
  uid: string,
): Promise<IUser> {
  const user = await UserModel.findOne(scopeByTenant(communityId, { uid }))
    .lean<IUser>()
    .exec();

  if (!user) {
    throw new AppError(404, "USER_NOT_FOUND", "Member profile not found");
  }
  return user;
}

export async function updateMemberProfile(params: {
  tenant: ICommunity;
  uid: string;
  input: UpdateProfileInput;
}): Promise<IUser> {
  const { tenant, uid, input } = params;

  const validatedCustomFields = validateTenantCustomFields(
    tenant.dataSchemas.memberFields,
    input.customFields,
  );

  let resolvedChapterId: string | undefined;
  if (tenant.dependencies.hasChapters && input.chapterId) {
    const chapter = await CommunityChapterModel.exists(
      scopeByTenant(tenant.communityId, {
        chapterId: input.chapterId,
        isActive: true,
      }),
    );
    if (!chapter) {
      throw new AppError(
        400,
        "INVALID_CHAPTER",
        "Selected chapter does not belong to this community",
      );
    }
    resolvedChapterId = input.chapterId;
  }

  const optionalStrings = {
    middleName: input.middleName,
    email: input.email ? input.email.toLowerCase() : "",
    alternatePhone: input.alternatePhone,
    designation: input.designation,
    employer: input.employer,
    chapterId: tenant.dependencies.hasChapters ? resolvedChapterId : "",
  };

  const setFields: Record<string, unknown> = {
    firstName: input.firstName,
    lastName: input.lastName,
    customFields: validatedCustomFields,
    isProfileSubmitted: true,
    ...stripNullishFields(optionalStrings),
  };

  const unsetFields: Record<string, ""> = {};
  for (const [key, val] of Object.entries(optionalStrings)) {
    if (val === undefined || val === "") {
      unsetFields[key] = "";
    }
  }

  try {
    const updated = await UserModel.findOneAndUpdate(
      scopeByTenant(tenant.communityId, { uid }),
      {
        $set: setFields,
        ...(Object.keys(unsetFields).length > 0 ? { $unset: unsetFields } : {}),
      },
      { returnDocument: "after" },
    )
      .lean<IUser>()
      .exec();

    if (!updated) {
      throw new AppError(404, "USER_NOT_FOUND", "Member profile not found");
    }
    return updated;
  } catch (err) {
    if (isMongoDuplicateKeyError(err)) {
      throw new AppError(
        409,
        "EMAIL_ALREADY_IN_USE",
        "That email address is already registered to another member in this community",
      );
    }
    throw err;
  }
}
