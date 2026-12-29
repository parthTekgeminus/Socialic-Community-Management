import { useEffect, useState, type SubmitEvent } from "react";
import { Link } from "react-router";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Search,
  UserRound,
  Users,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { getApiErrorMessage } from "../services/apiClient";
import {
  listPublicCommunities,
  requestPlatformOtp,
  signupCommunity,
  type CommunitySignupResponse,
  type PlatformOtpResponse,
  type PublicCommunitySummary,
} from "../services/platformApi";
import { resolveDevTenantSlug } from "../services/tenantApi";
import { DEFAULT_PRESET_ID, THEME_PRESETS } from "../theme/presets";
import type { CommunityKind } from "../types/tenant";

function slugify(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}

const PRESET_LIST = Object.values(THEME_PRESETS);

function CommunitySignupForm({
  kind,
  onCreated,
}: {
  kind: CommunityKind;
  onCreated: (res: CommunitySignupResponse) => void;
}) {
  const isOrg = kind === "organization";
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [tagline, setTagline] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [themeId, setThemeId] = useState<string>(DEFAULT_PRESET_ID);
  const [hasChapters, setHasChapters] = useState(false);
  const [chapterLabel, setChapterLabel] = useState("");
  const [requireAdminApproval, setRequireAdminApproval] = useState(false);
  const [publicDirectory, setPublicDirectory] = useState(true);
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [challenge, setChallenge] = useState<PlatformOtpResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const previewHost = import.meta.env.DEV
    ? `http://${slug || "your-slug"}.localhost:5173`
    : `https://${slug || "your-slug"}.socialic.com`;

  const handleNameChange = (value: string) => {
    setName(value);
    if (!slugTouched) {
      setSlug(slugify(value));
    }
    setError(null);
  };

  const handleRequestOtp = async (e: SubmitEvent) => {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError(
        isOrg
          ? "Enter a community name (at least 2 characters)."
          : "Enter a hub name (at least 2 characters).",
      );
      return;
    }
    if (slug.trim().length < 3) {
      setError("Enter a valid address slug (at least 3 characters).");
      return;
    }

    setSubmitting(true);
    try {
      const res = await requestPlatformOtp(phone);
      setChallenge(res);
      setOtp("");
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not send verification code."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyAndCreate = async (e: SubmitEvent) => {
    e.preventDefault();
    if (!challenge) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await signupCommunity({
        challengeId: challenge.challengeId,
        phone: challenge.phone,
        otp,
        kind,
        name: name.trim(),
        slug: slug.trim(),
        tagline: tagline.trim() || undefined,
        firstName: firstName.trim() || undefined,
        lastName: lastName.trim() || undefined,
        themeId,
        hasChapters: isOrg ? hasChapters : false,
        chapterLabel: isOrg && hasChapters ? chapterLabel.trim() : undefined,
        requireAdminApproval: isOrg ? requireAdminApproval : false,
        publicDirectory,
      });
      onCreated(res);
    } catch (err) {
      setError(
        getApiErrorMessage(err, "Could not create your community right now."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (challenge) {
    return (
      <form
        onSubmit={(e) => void handleVerifyAndCreate(e)}
        className="space-y-4"
      >
        <div className="flex items-start gap-3 rounded-field border border-line bg-surface-alt/60 p-3.5 text-sm">
          <KeyRound
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-link"
          />
          <div>
            <p className="font-semibold text-ink">Verify your WhatsApp number</p>
            <p className="mt-0.5 text-ink-muted">
              {challenge.provider === "dev" ? (
                <>
                  Check the Django terminal (<code>[AUTH:DEV_OTP]</code>) for
                  the code sent to{" "}
                  <span className="font-semibold text-ink">
                    {challenge.phone}
                  </span>
                  .
                </>
              ) : (
                <>
                  Enter the 6-digit code sent to{" "}
                  <span className="font-semibold text-ink">
                    {challenge.phone}
                  </span>
                  .
                </>
              )}
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`otp-${kind}`}>6-digit code</Label>
          <Input
            id={`otp-${kind}`}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            required
            className="h-12 text-center text-2xl tracking-[0.5em]"
            value={otp}
            onChange={(e) => {
              setOtp(e.target.value.replace(/\D/g, "").slice(0, 6));
              setError(null);
            }}
          />
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setChallenge(null);
              setError(null);
            }}
          >
            <ArrowLeft aria-hidden="true" /> Edit details
          </Button>
          <Button
            type="submit"
            className="flex-1"
            disabled={submitting || otp.length !== 6}
          >
            {submitting && <Spinner label="Creating" />}
            {submitting
              ? "Creating…"
              : isOrg
                ? "Verify & create community"
                : "Verify & create personal hub"}
          </Button>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={(e) => void handleRequestOtp(e)} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`name-${kind}`}>
            {isOrg ? "Community name" : "Hub name"} *
          </Label>
          <Input
            id={`name-${kind}`}
            required
            placeholder={
              isOrg ? "Enter your community name" : "Enter your hub name"
            }
            value={name}
            onChange={(e) => handleNameChange(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`slug-${kind}`}>Web address slug *</Label>
          <Input
            id={`slug-${kind}`}
            required
            placeholder={
              isOrg ? "Enter web address slug" : "Enter hub address slug"
            }
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(slugify(e.target.value));
              setError(null);
            }}
          />
          <p className="truncate text-xs text-ink-muted">{previewHost}</p>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`tagline-${kind}`}>Short description</Label>
        <Input
          id={`tagline-${kind}`}
          placeholder={
            isOrg
              ? "Enter a short description for your community"
              : "Enter a short description for your hub"
          }
          value={tagline}
          onChange={(e) => setTagline(e.target.value)}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor={`first-${kind}`}>Your first name *</Label>
          <Input
            id={`first-${kind}`}
            required
            placeholder="Enter your first name"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`last-${kind}`}>Your last name *</Label>
          <Input
            id={`last-${kind}`}
            required
            placeholder="Enter your last name"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`theme-${kind}`}>Theme</Label>
          <select
            id={`theme-${kind}`}
            value={themeId}
            onChange={(e) => setThemeId(e.target.value)}
            className="flex h-10 w-full rounded-field border border-input bg-surface px-3.5 py-2 text-sm text-ink shadow-xs transition-[color,box-shadow,border-color] outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
          >
            {PRESET_LIST.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-3 rounded-field border border-line bg-surface-alt/40 p-3.5 text-sm sm:grid-cols-2">
        <label className="flex cursor-pointer items-center gap-2 text-ink">
          <input
            type="checkbox"
            checked={publicDirectory}
            onChange={(e) => setPublicDirectory(e.target.checked)}
            className="size-4 rounded border-line accent-primary"
          />
          Public directory (visible before sign-in)
        </label>
        {isOrg && (
          <>
            <label className="flex cursor-pointer items-center gap-2 text-ink">
              <input
                type="checkbox"
                checked={requireAdminApproval}
                onChange={(e) => setRequireAdminApproval(e.target.checked)}
                className="size-4 rounded border-line accent-primary"
              />
              Require admin approval for listings
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-ink">
              <input
                type="checkbox"
                checked={hasChapters}
                onChange={(e) => setHasChapters(e.target.checked)}
                className="size-4 rounded border-line accent-primary"
              />
              Has local chapters / groups
            </label>
            {hasChapters && (
              <Input
                placeholder="Enter chapter label"
                value={chapterLabel}
                onChange={(e) => setChapterLabel(e.target.value)}
              />
            )}
          </>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`phone-${kind}`}>Owner WhatsApp number *</Label>
        <Input
          id={`phone-${kind}`}
          type="tel"
          inputMode="tel"
          required
          placeholder="Enter your WhatsApp number"
          value={phone}
          onChange={(e) => {
            setPhone(e.target.value);
            setError(null);
          }}
        />
        <p className="text-xs text-ink-muted">
          You’ll be assigned the <strong>community_admin</strong> role after
          verifying this number.
        </p>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Button
        type="submit"
        size="lg"
        className="w-full"
        disabled={submitting || phone.trim().length < 6}
      >
        {submitting ? (
          <>
            <Spinner label="Sending code" />
            Sending verification code…
          </>
        ) : (
          <>
            Verify phone & continue <ArrowRight aria-hidden="true" />
          </>
        )}
      </Button>
    </form>
  );
}

export function GetStartedPage({
  standalone = false,
}: {
  standalone?: boolean;
}) {
  const [communities, setCommunities] = useState<PublicCommunitySummary[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);
  const [query, setQuery] = useState("");
  const [created, setCreated] = useState<CommunitySignupResponse | null>(null);

  const currentSlug = resolveDevTenantSlug();

  const triggerReload = () => {
    setLoadingList(true);
    setListError(null);
    setReloadCount((n) => n + 1);
  };

  useEffect(() => {
    const controller = new AbortController();
    listPublicCommunities(controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) {
          setCommunities(items);
          setLoadingList(false);
        }
      })
      .catch((err: unknown) => {
        if (
          !controller.signal.aborted &&
          !(err instanceof DOMException && err.name === "AbortError")
        ) {
          setListError(
            getApiErrorMessage(err, "Could not load existing communities."),
          );
          setLoadingList(false);
        }
      });
    return () => controller.abort();
  }, [reloadCount]);

  const filtered = communities.filter((c) => {
    const needle = query.trim().toLowerCase();
    if (!needle) return true;
    return (
      c.name.toLowerCase().includes(needle) ||
      c.slug.toLowerCase().includes(needle) ||
      c.tagline.toLowerCase().includes(needle)
    );
  });

  return (
    <div
      className={cn(
        "mx-auto w-full max-w-3xl px-4 py-10 sm:px-6",
        standalone && "flex min-h-dvh flex-col justify-center py-12",
      )}
    >
      <div className="mb-8 text-center">
        <Badge variant="secondary" className="mb-3">
          Socialic Onboarding
        </Badge>
        <h1 className="text-3xl text-ink sm:text-4xl">
          How would you like to get started?
        </h1>
        <p className="mx-auto mt-2 max-w-2xl text-ink-muted">
          Join an existing community as a member, launch a new organization
          community, or start your own personal network hub.
        </p>
      </div>

      {created ? (
        <Card className="border-line shadow-card">
          <CardHeader>
            <div className="flex items-center gap-2 text-success">
              <CheckCircle2 aria-hidden="true" className="size-6" />
              <CardTitle className="text-2xl text-ink">
                {created.community.branding.name} is live!
              </CardTitle>
            </div>
            <CardDescription>
              You are now registered as{" "}
              <strong className="text-ink">{created.admin.role}</strong> with{" "}
              <strong className="text-ink">{created.admin.phone}</strong>.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert>
              <AlertTitle>Your new workspace URL</AlertTitle>
              <AlertDescription className="break-all">
                {created.redirectUrl}
              </AlertDescription>
            </Alert>
            <div className="flex flex-wrap gap-3">
              <a
                href={created.redirectUrl}
                className={cn(buttonVariants({ size: "lg" }))}
              >
                Open & sign in <ExternalLink aria-hidden="true" />
              </a>
              <Button
                variant="outline"
                size="lg"
                onClick={() => {
                  setCreated(null);
                  triggerReload();
                }}
              >
                Create or browse another
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Tabs defaultValue="join" className="gap-5">
          <TabsList className="grid w-full grid-cols-1 gap-1 rounded-xl border border-line bg-surface-alt/80 p-1 group-data-horizontal/tabs:h-auto sm:grid-cols-3">
            <TabsTrigger
              value="join"
              className="h-10 rounded-lg px-3 text-sm font-semibold text-ink-muted hover:text-ink data-active:bg-surface data-active:text-ink data-active:shadow-xs"
            >
              <Users aria-hidden="true" className="size-4" /> Join as Member
            </TabsTrigger>
            <TabsTrigger
              value="organization"
              className="h-10 rounded-lg px-3 text-sm font-semibold text-ink-muted hover:text-ink data-active:bg-surface data-active:text-ink data-active:shadow-xs"
            >
              <Building2 aria-hidden="true" className="size-4" /> New Community
            </TabsTrigger>
            <TabsTrigger
              value="individual"
              className="h-10 rounded-lg px-3 text-sm font-semibold text-ink-muted hover:text-ink data-active:bg-surface data-active:text-ink data-active:shadow-xs"
            >
              <UserRound aria-hidden="true" className="size-4" /> Personal Hub
            </TabsTrigger>
          </TabsList>

          <TabsContent value="join">
            <Card className="border-line shadow-card">
              <CardHeader>
                <CardTitle>Join an existing community</CardTitle>
                <CardDescription>
                  Pick a community to sign in with WhatsApp OTP. New phone
                  numbers automatically get a <strong>member</strong> account.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="relative">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
                  />
                  <Input
                    placeholder="Filter communities by name or slug…"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="pl-9"
                  />
                </div>

                {loadingList ? (
                  <p className="flex items-center gap-2 py-6 text-sm text-ink-muted">
                    <Spinner label="Loading communities" /> Loading communities…
                  </p>
                ) : listError ? (
                  <Alert variant="destructive">
                    <AlertDescription className="flex items-center justify-between gap-3">
                      <span>{listError}</span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={triggerReload}
                      >
                        Retry
                      </Button>
                    </AlertDescription>
                  </Alert>
                ) : filtered.length === 0 ? (
                  <div className="rounded-field border border-dashed border-line p-8 text-center text-sm text-ink-muted">
                    {communities.length === 0
                      ? "No communities exist yet. Switch to the “New Community” or “Personal Hub” tab to create your first one."
                      : "No communities match your search."}
                  </div>
                ) : (
                  <ul
                    className={cn(
                      "grid gap-3",
                      filtered.length === 1 ? "grid-cols-1" : "sm:grid-cols-2",
                    )}
                  >
                    {filtered.map((c) => {
                      const isCurrent = !standalone && currentSlug === c.slug;
                      const single = filtered.length === 1;
                      return (
                        <li
                          key={c.communityId}
                          className={cn(
                            "flex gap-4 rounded-field border border-line bg-surface p-4",
                            single
                              ? "flex-col sm:flex-row sm:items-center sm:justify-between"
                              : "flex-col justify-between",
                          )}
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="truncate font-semibold text-ink">
                                {c.name}
                              </h3>
                              <Badge variant="outline">
                                {c.kind === "individual"
                                  ? "Personal"
                                  : "Community"}
                              </Badge>
                            </div>
                            <p className="mt-0.5 text-xs text-ink-muted">
                              {c.slug}
                            </p>
                            {c.tagline && (
                              <p className="mt-1.5 line-clamp-2 text-sm text-ink-muted">
                                {c.tagline}
                              </p>
                            )}
                          </div>
                          {isCurrent ? (
                            <Link
                              to="/sign-in"
                              className={cn(
                                buttonVariants({ size: "sm" }),
                                single ? "w-full shrink-0 sm:w-auto" : "w-full",
                              )}
                            >
                              Sign in here <ArrowRight aria-hidden="true" />
                            </Link>
                          ) : (
                            <a
                              href={c.signInUrl}
                              className={cn(
                                buttonVariants({ size: "sm" }),
                                single ? "w-full shrink-0 sm:w-auto" : "w-full",
                              )}
                            >
                              Open & sign in <ExternalLink aria-hidden="true" />
                            </a>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="organization">
            <Card className="border-line shadow-card">
              <CardHeader>
                <CardTitle>Create an organization community</CardTitle>
                <CardDescription>
                  Ideal for associations, chambers, chapters, and trade groups.
                  You’ll become the <strong>community_admin</strong>.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <CommunitySignupForm
                  kind="organization"
                  onCreated={(res) => setCreated(res)}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="individual">
            <Card className="border-line shadow-card">
              <CardHeader>
                <CardTitle>Create a personal hub</CardTitle>
                <CardDescription>
                  Ideal for solo founders, consultants, and connectors who want
                  a private hub for their network and visiting cards.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <CommunitySignupForm
                  kind="individual"
                  onCreated={(res) => setCreated(res)}
                />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
