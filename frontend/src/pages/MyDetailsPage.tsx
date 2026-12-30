import { useState, type ReactNode, type SubmitEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { CustomFieldsEditor } from "../components/CustomFieldsEditor";
import { getApiErrorMessage } from "../services/apiClient";
import {
  fetchMemberProfile,
  updateMemberProfile,
} from "../services/profileApi";
import { fetchTenantTaxonomies } from "../services/taxonomiesApi";
import { useAuthStore } from "../stores/useAuthStore";
import { useTenantStore } from "../stores/useTenantStore";
import type { PublicUser } from "../types/auth";
import {
  serializeCustomFields,
  validateCustomFields,
} from "../utils/customFields";

const CREATE_CARD = "/businesses/new";

/** Where to go after saving. Only pages inside the app are allowed. */
function getReturnPath(state: unknown): string {
  const from = (state as { from?: unknown } | null)?.from;
  return typeof from === "string" &&
    from.startsWith("/") &&
    !from.startsWith("//")
    ? from
    : "/profile";
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-4 font-heading text-xl font-bold text-ink">
        {title}
      </legend>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

function DetailsForm({
  profile,
  accessToken,
}: {
  profile: PublicUser;
  accessToken: string;
}) {
  const navigate = useNavigate();
  const returnTo = getReturnPath(useLocation().state);
  const queryClient = useQueryClient();
  const syncUser = useAuthStore((s) => s.syncUser);
  const tenant = useTenantStore((s) => s.tenant);
  const customSpecs = tenant?.dataSchemas.memberFields ?? [];
  const hasChapters = tenant?.dependencies.hasChapters ?? false;
  const chapterLabel = tenant?.dependencies.chapterLabel || "Chapter";

  const taxonomies = useQuery({
    queryKey: ["taxonomies", tenant?.communityId ?? ""],
    queryFn: ({ signal }) => fetchTenantTaxonomies(signal),
    staleTime: 5 * 60_000,
    enabled: hasChapters,
  });

  const [form, setForm] = useState({
    firstName: profile.firstName,
    middleName: profile.middleName ?? "",
    lastName: profile.lastName,
    email: profile.email ?? "",
    alternatePhone: profile.alternatePhone ?? "",
    designation: profile.designation ?? "",
    employer: profile.employer ?? "",
    chapterId: profile.chapterId ?? "",
  });
  const [customFields, setCustomFields] = useState(profile.customFields);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (key: keyof typeof form, value: string) => {
    setError(null);
    setForm((current) => ({ ...current, [key]: value }));
  };

  const save = async (event: SubmitEvent) => {
    event.preventDefault();
    const customError = validateCustomFields(customSpecs, customFields);
    if (customError) {
      setError(customError);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const updated = await updateMemberProfile(accessToken, {
        firstName: form.firstName.trim(),
        middleName: form.middleName.trim() || undefined,
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        alternatePhone: form.alternatePhone.trim() || undefined,
        designation: form.designation.trim() || undefined,
        employer: form.employer.trim() || undefined,
        chapterId: form.chapterId || undefined,
        customFields: serializeCustomFields(customSpecs, customFields),
      });
      queryClient.setQueryData(["profile", updated.uid], updated);
      syncUser(updated);
      navigate(returnTo, { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, "Couldn't save your details."));
      setSaving(false);
    }
  };

  const field = (
    key: keyof typeof form,
    label: string,
    props: React.ComponentProps<"input"> = {},
  ) => (
    <div className="space-y-1.5">
      <Label htmlFor={`details-${key}`}>{label}</Label>
      <Input
        id={`details-${key}`}
        name={key}
        value={form[key]}
        onChange={(event) => set(key, event.target.value)}
        className="h-12 text-base"
        {...props}
      />
    </div>
  );

  return (
    <form onSubmit={(event) => void save(event)} className="space-y-10">
      <Group title="Your name">
        <p className="text-ink-muted sm:col-span-2">
          Members can see your name, what you do and your company. Only admins
          can see your phone number, unless it's on your business card.
        </p>
        {field("firstName", "First name", {
          required: true,
          maxLength: 80,
          autoComplete: "given-name",
        })}
        {field("lastName", "Last name", {
          required: true,
          maxLength: 80,
          autoComplete: "family-name",
        })}
        {field("middleName", "Middle name (optional)", {
          maxLength: 80,
          autoComplete: "additional-name",
        })}
      </Group>

      <Group title="How to reach you">
        <p className="text-ink-muted sm:col-span-2">
          You sign in with <strong className="text-ink">{profile.phone}</strong>
          .
        </p>
        {field("email", "Email (optional)", {
          type: "email",
          maxLength: 254,
          autoComplete: "email",
        })}
        {field("alternatePhone", "Another phone (optional)", {
          type: "tel",
          maxLength: 24,
          autoComplete: "off",
        })}
      </Group>

      <Group title="Your work">
        {field("designation", "What you do (optional)", {
          maxLength: 120,
          placeholder: "Director",
          autoComplete: "organization-title",
        })}
        {field("employer", "Company (optional)", {
          maxLength: 160,
          autoComplete: "organization",
        })}
        {hasChapters && (
          <div className="space-y-1.5">
            <Label htmlFor="details-chapter">{chapterLabel} (optional)</Label>
            {taxonomies.isError ? (
              <p className="text-sm text-ink-muted">
                Couldn't load the list. Your current choice won't change.
              </p>
            ) : (
              <select
                id="details-chapter"
                name="chapterId"
                disabled={taxonomies.isPending}
                value={form.chapterId}
                onChange={(event) => set("chapterId", event.target.value)}
                className="flex h-12 w-full rounded-field border border-input bg-surface px-3.5 text-base text-ink shadow-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:opacity-50"
              >
                <option value="">Not chosen</option>
                {taxonomies.data?.chapters.map((chapter) => (
                  <option key={chapter.chapterId} value={chapter.chapterId}>
                    {[chapter.chapterName, chapter.region]
                      .filter(Boolean)
                      .join(", ")}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}
      </Group>

      {customSpecs.length > 0 && (
        <CustomFieldsEditor
          fields={customSpecs}
          values={customFields}
          onChange={(next) => {
            setError(null);
            setCustomFields(next);
          }}
          title={`For ${tenant?.branding.name ?? "your community"}`}
          description="Your community asks every member for these."
        />
      )}

      {error && (
        <p
          role="alert"
          className="rounded-field bg-danger-soft p-3 text-sm font-semibold text-danger"
        >
          {error}
        </p>
      )}

      <Button
        type="submit"
        disabled={saving}
        className="h-12 w-full text-base sm:w-auto sm:px-8"
      >
        {saving && <Spinner label="Saving" />}
        {returnTo === CREATE_CARD ? "Save and make my card" : "Save"}
      </Button>
    </form>
  );
}

/** Name, contact details and work. Kept apart from the business card. */
export function MyDetailsPage() {
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const isSetup = getReturnPath(useLocation().state) === CREATE_CARD;
  const query = useQuery({
    queryKey: ["profile", user?.uid ?? ""],
    queryFn: ({ signal }) => fetchMemberProfile(accessToken ?? "", signal),
    enabled: Boolean(accessToken),
  });

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <Link
        to="/profile"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-link hover:underline"
      >
        <ArrowLeft aria-hidden="true" className="size-4" /> My card
      </Link>
      <h1 className="mt-4 text-3xl text-ink sm:text-4xl">
        {isSetup ? "First, tell us who you are" : "My details"}
      </h1>
      <p className="mt-2 mb-8 text-ink-muted">
        We use these to fill in new business cards for you. Other members can't
        open this page.
      </p>

      {query.data && accessToken ? (
        <DetailsForm profile={query.data} accessToken={accessToken} />
      ) : query.isError ? (
        <div role="alert" className="space-y-3 text-ink-muted">
          <p>Couldn't load your details. Check your connection.</p>
          <Button variant="outline" onClick={() => void query.refetch()}>
            Try again
          </Button>
        </div>
      ) : (
        <div aria-busy="true" className="space-y-4">
          <Skeleton className="h-12 rounded-field" />
          <Skeleton className="h-12 rounded-field" />
          <Skeleton className="h-12 rounded-field" />
        </div>
      )}
    </div>
  );
}
