import { useState, type ReactNode, type SubmitEvent } from "react";
import { Navigate } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { AccessChoice } from "../components/AccessChoice";
import { CommunityPreview } from "../components/onboarding/CommunityPreview";
import { ThemePicker } from "../components/onboarding/ThemePicker";
import { Field, Option } from "../components/StepForm";
import { useIsAdmin, useReviewQueue } from "../hooks/useReview";
import { getApiErrorMessage } from "../services/apiClient";
import {
  updateCommunitySettings,
  type CommunitySettings,
} from "../services/settingsApi";
import { fetchTenantBootstrap } from "../services/tenantApi";
import { useAuthStore } from "../stores/useAuthStore";
import { useTenantStore } from "../stores/useTenantStore";
import { useThemeStore } from "../stores/useThemeStore";
import { resolveTheme } from "../theme/resolveTheme";
import type { PublicTenant } from "../types/tenant";
import { communityHost } from "../utils/communityDraft";

function toSettings(tenant: PublicTenant): CommunitySettings {
  return {
    name: tenant.branding.name,
    tagline: tenant.branding.tagline ?? "",
    themeId: resolveTheme(tenant.branding).presetId,
    publicDirectory: tenant.dependencies.publicDirectory,
    requireAdminApproval: tenant.dependencies.requireAdminApproval,
    announcementText: tenant.feedConfig?.announcementText ?? "",
  };
}

/** Only the settings that are different from the saved ones. */
function findChanges(
  saved: CommunitySettings,
  values: CommunitySettings,
): Partial<CommunitySettings> {
  const tidy = {
    ...values,
    name: values.name.trim(),
    tagline: values.tagline.trim(),
    announcementText: values.announcementText.trim(),
  };
  return Object.fromEntries(
    Object.entries(tidy).filter(
      ([key, value]) => value !== saved[key as keyof CommunitySettings],
    ),
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-5 border-t border-line pt-8 first:border-t-0 first:pt-0">
      <h2 className="text-2xl text-ink">{title}</h2>
      {children}
    </section>
  );
}

function SettingsForm({ tenant }: { tenant: PublicTenant }) {
  const accessToken = useAuthStore((s) => s.accessToken);
  const setTenant = useTenantStore((s) => s.setTenant);
  const setPreview = useThemeStore((s) => s.setPreview);
  const waiting = useReviewQueue().data?.pending.length ?? 0;

  const [saved, setSaved] = useState(() => toSettings(tenant));
  const [values, setValues] = useState(saved);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState<string | null>(null);

  const isGroup = tenant.kind !== "individual";

  const update = (patch: Partial<CommunitySettings>) => {
    setValues((current) => ({ ...current, ...patch }));
    setNotice("");
    setError(null);
  };

  const save = async (event: SubmitEvent) => {
    event.preventDefault();
    if (saving) return;
    const changes = findChanges(saved, values);
    if (Object.keys(changes).length === 0) {
      setNotice("Nothing has changed.");
      return;
    }

    setSaving(true);
    setNotice("");
    setError(null);
    try {
      const updated = await updateCommunitySettings(accessToken ?? "", changes);
      setTenant(updated);
      // Show the new colours, even if this admin picked others for themselves.
      if (changes.themeId) setPreview(null);
      setSaved(toSettings(updated));
      setNotice("Saved. Members see it the next time they open Socialic.");
    } catch (err) {
      setError(getApiErrorMessage(err, "Couldn't save. Try again."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="mx-auto w-full max-w-sm lg:sticky lg:top-24 lg:order-last lg:self-start">
        <CommunityPreview draft={{ ...values, slug: tenant.slug }} />
      </div>

      <form
        onSubmit={(event) => void save(event)}
        className="min-w-0 space-y-8"
      >
        <Section title="About">
          <Field
            id="community-name"
            label="Name"
            hint={`Your web address stays ${tenant.customDomain || communityHost(tenant.slug)}, so shared links keep working.`}
          >
            <Input
              id="community-name"
              required
              minLength={2}
              maxLength={100}
              aria-describedby="community-name-hint"
              value={values.name}
              onChange={(event) => update({ name: event.target.value })}
              className="h-12 text-base"
            />
          </Field>
          <Field id="community-tagline" label="One line about it (optional)">
            <Input
              id="community-tagline"
              maxLength={200}
              value={values.tagline}
              onChange={(event) => update({ tagline: event.target.value })}
              className="h-12 text-base"
            />
          </Field>
        </Section>

        <Section title="Message on Home">
          <Field
            id="community-message"
            label="Message (optional)"
            hint="Members see this near the top of Home. Don't put anything private here."
          >
            <Textarea
              id="community-message"
              maxLength={300}
              placeholder="Our next meeting is on Friday at 6 pm."
              aria-describedby="community-message-hint"
              value={values.announcementText}
              onChange={(event) =>
                update({ announcementText: event.target.value })
              }
              className="text-base"
            />
          </Field>
        </Section>

        <Section title="Colours">
          <ThemePicker
            value={values.themeId}
            onChange={(themeId) => update({ themeId })}
          />
        </Section>

        <Section title="Who can look around?">
          <AccessChoice
            isPublic={values.publicDirectory}
            onChange={(publicDirectory) => update({ publicDirectory })}
          />
          {saved.publicDirectory && !values.publicDirectory && (
            <p className="text-sm text-ink-muted">
              Card links that members already shared will ask people to sign in.
            </p>
          )}
        </Section>

        {isGroup && (
          <Section title="New businesses">
            <Option
              type="checkbox"
              title="Check businesses first"
              text="An admin approves each new business before members see it."
              checked={values.requireAdminApproval}
              onChange={(requireAdminApproval) =>
                update({ requireAdminApproval })
              }
            />
            {!values.requireAdminApproval && waiting > 0 && (
              <p className="text-sm text-ink-muted">
                {waiting === 1
                  ? "1 card is still waiting. It stays hidden until you approve it."
                  : `${waiting} cards are still waiting. They stay hidden until you approve them.`}
              </p>
            )}
          </Section>
        )}

        {/* Stays in view, so changing one thing doesn't mean a long scroll. */}
        <div className="sticky bottom-20 z-10 flex flex-wrap items-center gap-3 rounded-card border border-line bg-surface p-3 shadow-card md:bottom-4">
          <Button
            type="submit"
            aria-disabled={saving}
            className="h-12 flex-1 text-base sm:flex-none sm:px-8"
          >
            {saving && <Spinner label="Saving" />}
            Save changes
          </Button>
          {error && (
            <p role="alert" className="px-1 text-sm font-semibold text-danger">
              {error}
            </p>
          )}
          <p
            role="status"
            className="text-sm font-semibold text-success empty:-ml-3"
          >
            {notice}
          </p>
        </div>
      </form>
    </div>
  );
}

/** Admins change the choices they made when they started the community. */
export function CommunitySettingsPage() {
  const isAdmin = useIsAdmin();
  // Always start from the saved settings, never from an older copy in memory.
  const query = useQuery({
    queryKey: ["community-settings"],
    queryFn: ({ signal }) => fetchTenantBootstrap(signal),
    enabled: isAdmin,
    gcTime: 0,
  });

  if (!isAdmin) return <Navigate to="/" replace />;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl text-ink sm:text-4xl">Community settings</h1>
      {query.data ? (
        <SettingsForm tenant={query.data} />
      ) : query.isError ? (
        <p role="alert" className="mt-6 text-ink-muted">
          Couldn't load the settings.{" "}
          <button
            type="button"
            onClick={() => void query.refetch()}
            className="font-semibold text-link hover:underline"
          >
            Try again
          </button>
        </p>
      ) : (
        <Skeleton className="mt-6 h-96 w-full rounded-card" />
      )}
    </div>
  );
}