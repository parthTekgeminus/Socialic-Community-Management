import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { CustomFieldsEditor } from "../components/CustomFieldsEditor";
import {
  serializeCustomFields,
  validateCustomFields,
  type CustomFieldValues,
} from "../utils/customFields";
import { SectionHeading } from "../components/ui/SectionHeading";
import { Alert } from "../components/ui/Alert";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Spinner } from "../components/ui/Spinner";
import { TextField } from "../components/ui/TextField";
import { getApiErrorMessage } from "../services/apiClient";
import {
  fetchMemberProfile,
  updateMemberProfile,
  type UpdateProfileInput,
} from "../services/profileApi";
import {
  fetchTenantTaxonomies,
  type TenantChapter,
} from "../services/taxonomiesApi";
import { useAuthStore } from "../stores/useAuthStore";
import { useTenantStore } from "../stores/useTenantStore";
import { UserRound } from "lucide-react";
import { motion } from "framer-motion";
import { MyBusinessesSection } from "../components/MyBusinessesSection";

interface ProfileFormValues {
  firstName: string;
  middleName: string;
  lastName: string;
  email: string;
  alternatePhone: string;
  designation: string;
  employer: string;
  chapterId: string;
  customFields: CustomFieldValues;
}

function getReturnPath(state: unknown): string {
  if (!state || typeof state !== "object" || !("from" in state))
    return "/dashboard";
  const from = (state as { from?: unknown }).from;
  return typeof from === "string" &&
    from.startsWith("/") &&
    !from.startsWith("//")
    ? from
    : "/dashboard";
}

function toFormValues(
  profile: Awaited<ReturnType<typeof fetchMemberProfile>>,
): ProfileFormValues {
  return {
    firstName: profile.firstName ?? "",
    middleName: profile.middleName ?? "",
    lastName: profile.lastName ?? "",
    email: profile.email ?? "",
    alternatePhone: profile.alternatePhone ?? "",
    designation: profile.designation ?? "",
    employer: profile.employer ?? "",
    chapterId: profile.chapterId ?? "",
    customFields: profile.customFields ?? {},
  };
}

export function ProfilePage() {
  const location = useLocation();
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const accessToken = useAuthStore((state) => state.accessToken);
  const syncUser = useAuthStore((state) => state.syncUser);
  const tenant = useTenantStore((state) => state.tenant);
  const fields = tenant?.dataSchemas.memberFields ?? [];
  const hasChapters = tenant?.dependencies.hasChapters ?? false;

  const [form, setForm] = useState<ProfileFormValues | null>(null);
  const [chapters, setChapters] = useState<TenantChapter[]>([]);
  const [completedKey, setCompletedKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chapterError, setChapterError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  const fetchKey = accessToken
    ? `${accessToken}:${String(hasChapters)}:${retry}`
    : null;
  const loading = fetchKey !== null && completedKey !== fetchKey;

  useEffect(() => {
    if (!accessToken || !fetchKey) {
      return;
    }

    const controller = new AbortController();

    const chaptersPromise = hasChapters
      ? fetchTenantTaxonomies(controller.signal)
          .then((taxonomies) => {
            if (!controller.signal.aborted) {
              setChapters(taxonomies.chapters);
              setChapterError(null);
            }
          })
          .catch((loadError: unknown) => {
            if (!controller.signal.aborted) {
              setChapterError(
                getApiErrorMessage(loadError, "Could not load chapters."),
              );
            }
          })
      : Promise.resolve();

    const profilePromise = fetchMemberProfile(accessToken, controller.signal)
      .then((profile) => {
        if (!controller.signal.aborted) {
          setForm(toFormValues(profile));
          setError(null);
        }
      })
      .catch((loadError: unknown) => {
        if (!controller.signal.aborted) {
          setError(
            getApiErrorMessage(loadError, "Could not load your profile."),
          );
        }
      });

    void Promise.all([chaptersPromise, profilePromise]).finally(() => {
      if (!controller.signal.aborted) {
        setCompletedKey(fetchKey);
      }
    });

    return () => controller.abort();
  }, [accessToken, fetchKey, hasChapters]);

  const setField = <K extends keyof ProfileFormValues>(
    key: K,
    value: ProfileFormValues[K],
  ) => {
    setError(null);
    setForm((current) => (current ? { ...current, [key]: value } : current));
  };

  const handleRetry = () => {
    setError(null);
    setChapterError(null);
    setRetry((value) => value + 1);
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!accessToken || !form || !user) return;

    const customFieldError = validateCustomFields(fields, form.customFields);
    if (customFieldError) {
      setError(customFieldError);
      return;
    }

    setSaving(true);
    setError(null);
    const input: UpdateProfileInput = {
      firstName: form.firstName.trim(),
      middleName: form.middleName.trim() || undefined,
      lastName: form.lastName.trim(),
      email: form.email.trim(),
      alternatePhone: form.alternatePhone.trim() || undefined,
      designation: form.designation.trim() || undefined,
      employer: form.employer.trim() || undefined,
      chapterId: form.chapterId || undefined,
      customFields: serializeCustomFields(fields, form.customFields),
    };

    try {
      const updated = await updateMemberProfile(accessToken, input);
      syncUser(updated);
      navigate(getReturnPath(location.state), { replace: true });
    } catch (saveError) {
      setError(getApiErrorMessage(saveError, "Could not save your profile."));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-20 text-ink-muted sm:px-6">
        <Spinner label="Loading your profile" />
        Loading your profile…
      </div>
    );
  }

  if (!form) {
    const loadMessage = !accessToken
      ? "Your session has expired. Sign in again to update your profile."
      : (error ?? "Try again in a moment.");
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <Link
          to="/dashboard"
          className="text-sm font-semibold text-link hover:underline"
        >
          Back to dashboard
        </Link>
        <div className="mt-5">
          <Alert tone="error" title="Your profile didn’t load">
            {loadMessage}
          </Alert>
        </div>
        {accessToken && (
          <Button className="mt-5" variant="outline" onClick={handleRetry}>
            Try again
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative overflow-hidden rounded-card border border-line bg-surface"
      >
        <div aria-hidden="true" className="h-24 bg-brand-gradient sm:h-28" />
        <div className="px-6 pb-6 sm:px-8">
          <span
            aria-hidden="true"
            className="-mt-10 grid size-20 place-items-center rounded-2xl bg-surface font-heading text-2xl font-bold text-link shadow-card ring-4 ring-surface"
          >
            {((form.firstName[0] ?? "") + (form.lastName[0] ?? "")).toUpperCase() || (
              <UserRound className="size-8" />
            )}
          </span>
          <div className="mt-4 grid gap-1 sm:flex sm:items-end sm:justify-between">
            <div className="min-w-0">
              <h1 className="truncate text-2xl text-ink sm:text-3xl">
                {[form.firstName, form.lastName].filter(Boolean).join(" ") ||
                  "Your profile"}
              </h1>
              <p className="mt-1 text-ink-muted">
                {[form.designation, form.employer]
                  .filter(Boolean)
                  .join(" at ") ||
                  "Tell members who you are and what you do."}
              </p>
            </div>
            <Link
              to="/dashboard"
              className="text-sm font-semibold text-link hover:underline"
            >
              Back to dashboard
            </Link>
          </div>
        </div>
      </motion.div>

      <div className="mt-10">
        <MyBusinessesSection hideWhenEmpty />
      </div>

      <Card className="mt-10 p-5 sm:p-8">
        {error && (
          <div className="mb-6">
            <Alert tone="error" title="We couldn’t save your profile">
              {error}
            </Alert>
          </div>
        )}
        {chapterError && hasChapters && (
          <div className="mb-6">
            <Alert tone="info" title="Chapter options are unavailable">
              {chapterError} You can still update the rest of your profile.
              <button
                type="button"
                onClick={() => setRetry((value) => value + 1)}
                className="ml-2 font-semibold text-link underline"
              >
                Retry
              </button>
            </Alert>
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-8">
          <section aria-labelledby="personal-details-heading">
            <SectionHeading
              id="personal-details-heading"
              icon={UserRound}
              title="Personal details"
              description={`Your verified sign-in number is ${user?.phone}.`}
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                label="First name"
                name="firstName"
                autoComplete="given-name"
                required
                maxLength={80}
                value={form.firstName}
                onChange={(event) => setField("firstName", event.target.value)}
              />
              <TextField
                label="Middle name"
                name="middleName"
                autoComplete="additional-name"
                maxLength={80}
                value={form.middleName}
                onChange={(event) => setField("middleName", event.target.value)}
              />
              <TextField
                label="Last name"
                name="lastName"
                autoComplete="family-name"
                required
                maxLength={80}
                value={form.lastName}
                onChange={(event) => setField("lastName", event.target.value)}
              />
              <TextField
                label="Email address"
                name="email"
                type="email"
                autoComplete="email"
                maxLength={254}
                value={form.email}
                onChange={(event) => setField("email", event.target.value)}
              />
              <TextField
                label="Alternate phone"
                name="alternatePhone"
                type="tel"
                autoComplete="tel"
                maxLength={24}
                value={form.alternatePhone}
                onChange={(event) =>
                  setField("alternatePhone", event.target.value)
                }
              />
              <TextField
                label="Role or designation"
                name="designation"
                autoComplete="organization-title"
                maxLength={120}
                value={form.designation}
                onChange={(event) =>
                  setField("designation", event.target.value)
                }
              />
              <TextField
                label="Company or employer"
                name="employer"
                autoComplete="organization"
                maxLength={160}
                value={form.employer}
                onChange={(event) => setField("employer", event.target.value)}
              />
              {hasChapters && (
                <div>
                  <label
                    htmlFor="member-chapter"
                    className="block text-sm font-semibold text-ink"
                  >
                    {tenant?.dependencies.chapterLabel ?? "Chapter"}
                  </label>
                  <select
                    id="member-chapter"
                    name="chapterId"
                    value={form.chapterId}
                    onChange={(event) =>
                      setField("chapterId", event.target.value)
                    }
                    className="mt-1.5 w-full rounded-field border border-line bg-surface px-3.5 py-2.5 text-base text-ink"
                  >
                    <option value="">Choose a chapter (optional)</option>
                    {chapters.map((chapter) => (
                      <option key={chapter.chapterId} value={chapter.chapterId}>
                        {chapter.chapterName}
                        {chapter.region ? ` · ${chapter.region}` : ""}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </section>

          {fields.length > 0 && (
            <div className="border-t border-line pt-7">
              <CustomFieldsEditor
                fields={fields}
                values={form.customFields}
                onChange={(value) => setField("customFields", value)}
                title="Additional profile details"
                description="Extra member fields requested by this community."
              /> 
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-line pt-6 sm:flex-row sm:justify-between">
            <Button
              type="button"
              variant="ghost"
              onClick={() => navigate("/dashboard")}
            >
              Back to dashboard
            </Button>
            <Button type="submit" size="lg" loading={saving}>
              {saving ? "Saving profile" : "Save and continue"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
