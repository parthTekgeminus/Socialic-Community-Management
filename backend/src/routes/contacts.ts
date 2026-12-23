import { Router, type Request, type Response } from "express";
import { requireAuth } from "../middleware/requireAuth";
import {
  CreateContactSchema,
  ImportContactsSchema,
  ListContactsQuerySchema,
  UpdateContactSchema,
  createContact,
  deleteContact,
  getContactById,
  importContacts,
  listContacts,
  updateContact,
} from "../services/contact.service";
import { AppError } from "../utils/errors";

function readContactId(value: string | string[] | undefined): string {
  const normalized = (Array.isArray(value) ? value[0] : value)?.trim();
  if (!normalized) {
    throw new AppError(400, "INVALID_CONTACT_ID", "Contact ID is required");
  }
  return normalized;
}

export const contactsRouter = Router();

contactsRouter.use(requireAuth);

contactsRouter.get("/", async (req: Request, res: Response) => {
  if (!req.tenant || !req.auth) {
    throw new AppError(401, "UNAUTHENTICATED", "Authentication required");
  }

  const query = ListContactsQuerySchema.parse(req.query);
  const result = await listContacts({
    communityId: req.tenant.communityId,
    ownerUid: req.auth.sub,
    q: query.q,
    city: query.city,
    tag: query.tag,
    linked:
      query.linked === "true"
        ? true
        : query.linked === "false"
          ? false
          : undefined,
    page: query.page,
    limit: query.limit,
  });

  res.status(200).json(result);
});

// Registered before /:contactId so "import" is never captured as a contact ID.
contactsRouter.post("/import", async (req: Request, res: Response) => {
  if (!req.tenant || !req.auth) {
    throw new AppError(401, "UNAUTHENTICATED", "Authentication required");
  }

  const input = ImportContactsSchema.parse(req.body);
  const result = await importContacts({
    tenant: req.tenant,
    ownerUid: req.auth.sub,
    input,
  });

  res.status(input.dryRun ? 200 : 201).json(result);
});

contactsRouter.get("/:contactId", async (req: Request, res: Response) => {
  if (!req.tenant || !req.auth) {
    throw new AppError(401, "UNAUTHENTICATED", "Authentication required");
  }

  const contact = await getContactById({
    communityId: req.tenant.communityId,
    ownerUid: req.auth.sub,
    contactId: readContactId(req.params.contactId),
  });

  res.status(200).json({ contact });
});

contactsRouter.post("/", async (req: Request, res: Response) => {
  if (!req.tenant || !req.auth) {
    throw new AppError(401, "UNAUTHENTICATED", "Authentication required");
  }

  const input = CreateContactSchema.parse(req.body);
  const contact = await createContact({
    tenant: req.tenant,
    ownerUid: req.auth.sub,
    input,
  });

  res.status(201).json({ contact });
});

contactsRouter.patch("/:contactId", async (req: Request, res: Response) => {
  if (!req.tenant || !req.auth) {
    throw new AppError(401, "UNAUTHENTICATED", "Authentication required");
  }

  const input = UpdateContactSchema.parse(req.body);
  const contact = await updateContact({
    tenant: req.tenant,
    ownerUid: req.auth.sub,
    contactId: readContactId(req.params.contactId),
    input,
  });

  res.status(200).json({ contact });
});

contactsRouter.delete("/:contactId", async (req: Request, res: Response) => {
  if (!req.tenant || !req.auth) {
    throw new AppError(401, "UNAUTHENTICATED", "Authentication required");
  }

  const result = await deleteContact({
    communityId: req.tenant.communityId,
    ownerUid: req.auth.sub,
    contactId: readContactId(req.params.contactId),
  });

  res.status(200).json(result);
});
