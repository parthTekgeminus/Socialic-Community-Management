import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle } from "lucide-react";
import { z } from "zod";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { getApiErrorMessage } from "../services/apiClient";
import type {
  ContactItem,
  CreateContactInput,
  UpdateContactInput,
} from "../services/contactsApi";
import { useTenantStore } from "../stores/useTenantStore";
import { splitCommaList } from "../utils/businessForm";
import {
  serializeCustomFields,
  validateCustomFields,
  type CustomFieldValues,
} from "../utils/customFields";
import { CustomFieldsEditor } from "./CustomFieldsEditor";

const selectClassName =
  "flex h-10 w-full rounded-field border border-input bg-surface px-3.5 py-2 text-sm text-ink shadow-xs transition-[color,box-shadow,border-color] outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30";

const ContactFormSchema = z.object({
  fullName: z.string().trim().min(1, "Contact name is required").max(120),
  companyName: z.string().trim().max(160),
  designation: z.string().trim().max(100),
  primaryPhone: z.string().trim().max(24),
  email: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
      "Enter a valid email address",
    ),
  city: z.string().trim().max(80),
  category: z.string().trim().max(100),
  websiteUrl: z
    .string()
    .trim()
    .refine((value) => {
      if (!value) return true;
      try {
        const parsed = new URL(value);
        return parsed.protocol === "https:" || parsed.protocol === "http:";
      } catch {
        return false;
      }
    }, "Enter a valid http(s) URL"),
  metAt: z.string().trim().max(120),
  tags: z.string(),
  visibility: z.enum(["private", "community_invited"]),
  notes: z.string().trim().max(2000),
});

type ContactFormValues = z.infer<typeof ContactFormSchema>;

function toDefaults(contact: ContactItem | null): ContactFormValues {
  if (!contact) {
    return {
      fullName: "",
      companyName: "",
      designation: "",
      primaryPhone: "",
      email: "",
      city: "",
      category: "",
      websiteUrl: "",
      metAt: "",
      tags: "",
      visibility: "private",
      notes: "",
    };
  }

  return {
    fullName: contact.fullName,
    companyName: contact.companyName ?? "",
    designation: contact.designation ?? "",
    primaryPhone: contact.primaryPhone ?? "",
    email: contact.emails[0] ?? "",
    city: contact.city ?? "",
    category: contact.category ?? "",
    websiteUrl: contact.websiteUrl ?? "",
    metAt: contact.metAt ?? "",
    tags: contact.tags.join(", "),
    visibility: contact.visibility,
    notes: contact.notes ?? "",
  };
}

function ContactFormInner({
  contact,
  onSaveCreate,
  onSaveUpdate,
  onClose,
}: {
  contact: ContactItem | null;
  onSaveCreate: (input: CreateContactInput) => Promise<void>;
  onSaveUpdate: (
    contactId: string,
    input: UpdateContactInput,
  ) => Promise<void>;
  onClose: () => void;
}) {
  const tenant = useTenantStore((s) => s.tenant);
  const contactFields = tenant?.dataSchemas.contactFields ?? [];
  const pfx = useId();

  const [customFields, setCustomFields] = useState<CustomFieldValues>(
    () => contact?.customFields ?? {},
  );
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(ContactFormSchema),
    defaultValues: toDefaults(contact),
  });

  const onSubmit = handleSubmit(async (values) => {
    const customFieldError = validateCustomFields(contactFields, customFields);
    if (customFieldError) {
      setSubmitError(customFieldError);
      return;
    }

    const tags = splitCommaList(values.tags).slice(0, 20);
    const emailList = values.email
      ? [values.email.toLowerCase(), ...(contact?.emails.slice(1) ?? [])]
      : (contact?.emails.slice(1) ?? []);
    const uniqueEmails = [...new Set(emailList)].slice(0, 5);
    const serializedCustom = serializeCustomFields(contactFields, customFields);

    setSubmitError(null);
    try {
      if (contact) {
        await onSaveUpdate(contact.contactId, {
          fullName: values.fullName,
          companyName: values.companyName,
          designation: values.designation,
          primaryPhone: values.primaryPhone,
          emails: uniqueEmails,
          city: values.city,
          category: values.category,
          websiteUrl: values.websiteUrl,
          metAt: values.metAt,
          tags,
          visibility: values.visibility,
          notes: values.notes,
          customFields: serializedCustom,
        });
      } else {
        await onSaveCreate({
          fullName: values.fullName,
          companyName: values.companyName || undefined,
          designation: values.designation || undefined,
          primaryPhone: values.primaryPhone || undefined,
          phones: values.primaryPhone
            ? [{ number: values.primaryPhone, type: "mobile" }]
            : [],
          emails: uniqueEmails,
          city: values.city || undefined,
          category: values.category || undefined,
          websiteUrl: values.websiteUrl || undefined,
          metAt: values.metAt || undefined,
          tags,
          visibility: values.visibility,
          isExternalBusiness: true,
          notes: values.notes || undefined,
          customFields: serializedCustom,
        });
      }
      onClose();
    } catch (err) {
      setSubmitError(
        getApiErrorMessage(err, "Could not save this contact right now."),
      );
    }
  });

  return (
    <form
      onSubmit={(event) => void onSubmit(event)}
      className="flex flex-1 flex-col overflow-hidden"
    >
      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
        {submitError && (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertTitle>Could not save contact</AlertTitle>
            <AlertDescription>{submitError}</AlertDescription>
          </Alert>
        )}

        <div className="space-y-1.5">
          <Label htmlFor={`${pfx}-name`}>
            Full name{" "}
            <span aria-hidden="true" className="text-danger">
              *
            </span>
          </Label>
          <Input
            id={`${pfx}-name`}
            required
            maxLength={120}
            aria-invalid={Boolean(errors.fullName)}
            {...register("fullName")}
          />
          {errors.fullName?.message && (
            <p className="text-xs text-danger">{errors.fullName.message}</p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor={`${pfx}-company`}>Company</Label>
            <Input
              id={`${pfx}-company`}
              maxLength={160}
              {...register("companyName")}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`${pfx}-role`}>Role / designation</Label>
            <Input
              id={`${pfx}-role`}
              maxLength={100}
              {...register("designation")}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor={`${pfx}-phone`}>Primary phone</Label>
            <Input
              id={`${pfx}-phone`}
              type="tel"
              placeholder="+91 98000 00001"
              maxLength={24}
              {...register("primaryPhone")}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`${pfx}-email`}>Email</Label>
            <Input
              id={`${pfx}-email`}
              type="email"
              placeholder="name@company.com"
              aria-invalid={Boolean(errors.email)}
              {...register("email")}
            />
            {errors.email?.message && (
              <p className="text-xs text-danger">{errors.email.message}</p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor={`${pfx}-city`}>City</Label>
            <Input id={`${pfx}-city`} maxLength={80} {...register("city")} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`${pfx}-cat`}>Category</Label>
            <Input
              id={`${pfx}-cat`}
              placeholder="e.g. Packaging & Wood"
              maxLength={100}
              {...register("category")}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`${pfx}-web`}>Website</Label>
          <Input
            id={`${pfx}-web`}
            type="url"
            placeholder="https://example.com"
            aria-invalid={Boolean(errors.websiteUrl)}
            {...register("websiteUrl")}
          />
          {errors.websiteUrl?.message && (
            <p className="text-xs text-danger">{errors.websiteUrl.message}</p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor={`${pfx}-met`}>Met at</Label>
            <Input
              id={`${pfx}-met`}
              placeholder="e.g. Surat Trade Expo"
              maxLength={120}
              {...register("metAt")}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`${pfx}-vis`}>Visibility</Label>
            <select
              id={`${pfx}-vis`}
              className={selectClassName}
              {...register("visibility")}
            >
              <option value="private">Private (only you)</option>
              <option value="community_invited">Community invited</option>
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`${pfx}-tags`}>Tags</Label>
          <Input
            id={`${pfx}-tags`}
            placeholder="supplier, surat, timber"
            {...register("tags")}
          />
          <p className="text-xs text-ink-muted">Separate tags with commas.</p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`${pfx}-notes`}>Notes</Label>
          <Textarea
            id={`${pfx}-notes`}
            rows={3}
            maxLength={2000}
            placeholder="Context, products, or follow-up reminder…"
            {...register("notes")}
          />
          {errors.notes?.message && (
            <p className="text-xs text-danger">{errors.notes.message}</p>
          )}
        </div>

        {contactFields.length > 0 && (
          <div className="border-t border-line pt-4">
            <CustomFieldsEditor
              fields={contactFields}
              values={customFields}
              onChange={setCustomFields}
              title="Additional contact details"
              description="Extra contact fields configured for this community."
            />
          </div>
        )}
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-line bg-surface-alt/40 px-5 py-4 sm:flex-row sm:justify-end">
        <Button type="button" variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Spinner label="Saving" />}
          {contact ? "Save changes" : "Add contact"}
        </Button>
      </div>
    </form>
  );
}

export function ContactFormSheet({
  open,
  contact,
  onOpenChange,
  onSaveCreate,
  onSaveUpdate,
}: {
  open: boolean;
  contact: ContactItem | null;
  onOpenChange: (open: boolean) => void;
  onSaveCreate: (input: CreateContactInput) => Promise<void>;
  onSaveUpdate: (
    contactId: string,
    input: UpdateContactInput,
  ) => Promise<void>;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 overflow-hidden bg-surface p-0 sm:max-w-lg"
      >
        <SheetHeader className="border-b border-line px-5 py-4">
          <SheetTitle className="font-heading text-xl font-bold text-ink">
            {contact ? "Edit contact" : "Add contact"}
          </SheetTitle>
          <SheetDescription className="text-sm text-ink-muted">
            {contact
              ? "Update phonebook details for this contact."
              : "Save a networking contact to your private phonebook."}
          </SheetDescription>
        </SheetHeader>

        {open && (
          <ContactFormInner
            key={contact?.contactId ?? "new"}
            contact={contact}
            onSaveCreate={onSaveCreate}
            onSaveUpdate={onSaveUpdate}
            onClose={() => onOpenChange(false)}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}
