import { useEffect, useState, type SubmitEvent } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  Building2,
  Info,
  Mail,
  Phone,
  Shield,
  UserRound,
  BookUser,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ContactsPage } from "./ContactsPage";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { CustomFieldsEditor } from "../components/CustomFieldsEditor";
import { MyBusinessesSection } from "../components/MyBusinessesSection";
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
import {
  serializeCustomFields,
  validateCustomFields,
  type CustomFieldValues,
} from "../utils/customFields";
import { initialsOf } from "../utils/formatters";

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

const selectClassName =
  "flex h-10 w-full rounded-field border border-input bg-surface px-3.5 py-2 text-sm text-ink shadow-xs transition-[color,box-shadow,border-color] outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30";

function getReturnPath(state: unknown): string {
  if (!state || typeof state !== "object" || !("from" in state))
    return "/businesses";
  const from = (state as { from?: unknown }).from;
  return typeof from === "string" &&
    from.startsWith("/") &&
    !from.startsWith("//")
    ? from
    : "/businesses";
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

function roleBadgeLabel(role?: string): string {
  if (role === "super_admin") return "Super admin";
  if (role === "community_admin") return "Community admin";
  return "Member";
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
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab =
    searchParams.get("tab") === "contacts" ? "contacts" : "profile";

  const fetchKey = accessToken
    ? `${accessToken}:${String(hasChapters)}:${retry}`
    : null;
  const loading = fetchKey !== null && completedKey !== fetchKey;

  useEffect(() => {
    if (!accessToken || !fetchKey) return;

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

  const onSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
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
      <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
        <Skeleton className="h-36 w-full rounded-card" />
        <div className="grid gap-5 lg:grid-cols-12">
          <Skeleton className="h-72 lg:col-span-4 rounded-card" />
          <Skeleton className="h-96 lg:col-span-8 rounded-card" />
        </div>
      </div>
    );
  }

  if (!form) {
    const loadMessage = !accessToken
      ? "Your session has expired. Sign in again to update your profile."
      : (error ?? "Try again in a moment.");
    return (
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-10 sm:px-6">
        <Link
          to="/businesses"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-link hover:underline"
        >
          <ArrowLeft aria-hidden="true" className="size-4" /> Back to directory
        </Link>
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Your profile didn’t load</AlertTitle>
          <AlertDescription>{loadMessage}</AlertDescription>
        </Alert>
        {accessToken && (
          <Button variant="outline" onClick={handleRetry}>
            Try again
          </Button>
        )}
      </div>
    );
  }

  const displayName =
    [form.firstName, form.lastName].filter(Boolean).join(" ") || "Your profile";
  const selectedChapter = chapters.find((c) => c.chapterId === form.chapterId);
  const completedSignals = [
    form.firstName.trim(),
    form.lastName.trim(),
    form.email.trim(),
    form.designation.trim(),
    form.employer.trim(),
  ].filter(Boolean).length;
  const profilePct = Math.round((completedSignals / 5) * 100);

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      {/* Compact Profile Cover Card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <Card className="overflow-hidden">
          <div aria-hidden="true" className="h-20 bg-brand-gradient sm:h-24" />
          <CardContent className="px-5 pb-5 sm:px-7 sm:pb-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-4">
                <Avatar className="-mt-10 size-20 rounded-2xl border-4 border-card shadow-card">
                  <AvatarFallback className="text-2xl">
                    {initialsOf(displayName, "M")}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 pb-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="truncate text-2xl text-ink sm:text-3xl">
                      {displayName}
                    </h1>
                    {user?.isVerified && (
                      <Badge variant="success">
                        <BadgeCheck aria-hidden="true" />
                        Verified
                      </Badge>
                    )}
                    <Badge variant="soft">{roleBadgeLabel(user?.role)}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-ink-muted">
                    {[form.designation, form.employer]
                      .filter(Boolean)
                      .join(" at ") ||
                      "Tell members who you are and what you do."}
                  </p>
                </div>
              </div>

              <Link
                to="/businesses"
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                  "shrink-0",
                )}
              >
                <ArrowLeft aria-hidden="true" />
                Back to directory
              </Link>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <Tabs
        value={activeTab}
        onValueChange={(next) =>
          setSearchParams(next === "contacts" ? { tab: "contacts" } : {})
        }
        className="space-y-5"
      >
        <TabsList>
          <TabsTrigger value="profile">
            <UserRound aria-hidden="true" />
            Profile &amp; businesses
          </TabsTrigger>
          <TabsTrigger value="contacts">
            <BookUser aria-hidden="true" />
            Contacts
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          {/* Balanced 12-Col Layout */}
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Left: Account Snapshot + Own Listings */}
            <aside className="space-y-5 lg:col-span-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle>Account overview</CardTitle>
                  <CardDescription className="text-xs">
                    How other community members see your details.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-ink-muted">
                        Profile completeness
                      </span>
                      <span className="font-bold text-link">{profilePct}%</span>
                    </div>
                    <Progress value={profilePct} label="Profile completeness" />
                  </div>

                  <Separator />

                  <ul className="space-y-2.5 text-sm">
                    <li className="flex items-center gap-2.5 text-ink">
                      <Phone
                        aria-hidden="true"
                        className="size-4 shrink-0 text-ink-muted"
                      />
                      <span className="truncate">{user?.phone}</span>
                    </li>
                    {form.email && (
                      <li className="flex items-center gap-2.5 text-ink">
                        <Mail
                          aria-hidden="true"
                          className="size-4 shrink-0 text-ink-muted"
                        />
                        <span className="truncate">{form.email}</span>
                      </li>
                    )}
                    {(form.designation || form.employer) && (
                      <li className="flex items-center gap-2.5 text-ink">
                        <Briefcase
                          aria-hidden="true"
                          className="size-4 shrink-0 text-ink-muted"
                        />
                        <span className="truncate">
                          {[form.designation, form.employer]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </li>
                    )}
                    {selectedChapter && (
                      <li className="flex items-center gap-2.5 text-ink">
                        <Building2
                          aria-hidden="true"
                          className="size-4 shrink-0 text-ink-muted"
                        />
                        <span className="truncate">
                          {selectedChapter.chapterName}
                        </span>
                      </li>
                    )}
                    <li className="flex items-center gap-2.5 text-ink-muted">
                      <Shield aria-hidden="true" className="size-4 shrink-0" />
                      <span className="text-xs">
                        {tenant?.branding.name ?? "Socialic"} ·{" "}
                        {roleBadgeLabel(user?.role)}
                      </span>
                    </li>
                  </ul>
                </CardContent>
              </Card>

              <MyBusinessesSection compact />
            </aside>

            {/* Right: Edit Form Card */}
            <Card className="lg:col-span-8">
              <CardHeader className="border-b border-line/70 pb-4">
                <div className="flex items-start gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-soft text-link">
                    <UserRound aria-hidden="true" className="size-4" />
                  </span>
                  <div>
                    <CardTitle className="text-lg">Personal details</CardTitle>
                    <CardDescription className="text-xs">
                      Your verified sign-in number is {user?.phone}.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-5 sm:p-6">
                {error && (
                  <Alert variant="destructive" className="mb-5">
                    <AlertCircle aria-hidden="true" />
                    <AlertTitle>We couldn’t save your profile</AlertTitle>
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}
                {chapterError && hasChapters && (
                  <Alert variant="info" className="mb-5">
                    <Info aria-hidden="true" />
                    <AlertTitle>Chapter options are unavailable</AlertTitle>
                    <AlertDescription>
                      <span>
                        {chapterError} You can still update the rest of your
                        profile.
                      </span>
                      <Button
                        type="button"
                        variant="link"
                        size="xs"
                        className="px-0"
                        onClick={() => setRetry((value) => value + 1)}
                      >
                        Retry
                      </Button>
                    </AlertDescription>
                  </Alert>
                )}

                <form onSubmit={onSubmit} className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="prof-first">
                        First name{" "}
                        <span aria-hidden="true" className="text-danger">
                          *
                        </span>
                      </Label>
                      <Input
                        id="prof-first"
                        name="firstName"
                        autoComplete="given-name"
                        required
                        maxLength={80}
                        value={form.firstName}
                        onChange={(event) =>
                          setField("firstName", event.target.value)
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="prof-middle">Middle name</Label>
                      <Input
                        id="prof-middle"
                        name="middleName"
                        autoComplete="additional-name"
                        maxLength={80}
                        value={form.middleName}
                        onChange={(event) =>
                          setField("middleName", event.target.value)
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="prof-last">
                        Last name{" "}
                        <span aria-hidden="true" className="text-danger">
                          *
                        </span>
                      </Label>
                      <Input
                        id="prof-last"
                        name="lastName"
                        autoComplete="family-name"
                        required
                        maxLength={80}
                        value={form.lastName}
                        onChange={(event) =>
                          setField("lastName", event.target.value)
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="prof-email">Email address</Label>
                      <Input
                        id="prof-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        maxLength={254}
                        value={form.email}
                        onChange={(event) =>
                          setField("email", event.target.value)
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="prof-alt">Alternate phone</Label>
                      <Input
                        id="prof-alt"
                        name="alternatePhone"
                        type="tel"
                        autoComplete="tel"
                        maxLength={24}
                        value={form.alternatePhone}
                        onChange={(event) =>
                          setField("alternatePhone", event.target.value)
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="prof-role">Role or designation</Label>
                      <Input
                        id="prof-role"
                        name="designation"
                        autoComplete="organization-title"
                        maxLength={120}
                        value={form.designation}
                        onChange={(event) =>
                          setField("designation", event.target.value)
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="prof-emp">Company or employer</Label>
                      <Input
                        id="prof-emp"
                        name="employer"
                        autoComplete="organization"
                        maxLength={160}
                        value={form.employer}
                        onChange={(event) =>
                          setField("employer", event.target.value)
                        }
                      />
                    </div>
                    {hasChapters && (
                      <div className="space-y-1.5">
                        <Label htmlFor="member-chapter">
                          {tenant?.dependencies.chapterLabel ?? "Chapter"}
                        </Label>
                        <select
                          id="member-chapter"
                          name="chapterId"
                          value={form.chapterId}
                          onChange={(event) =>
                            setField("chapterId", event.target.value)
                          }
                          className={selectClassName}
                        >
                          <option value="">Choose a chapter (optional)</option>
                          {chapters.map((chapter) => (
                            <option
                              key={chapter.chapterId}
                              value={chapter.chapterId}
                            >
                              {chapter.chapterName}
                              {chapter.region ? ` · ${chapter.region}` : ""}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  {fields.length > 0 && (
                    <>
                      <Separator />
                      <CustomFieldsEditor
                        fields={fields}
                        values={form.customFields}
                        onChange={(value) => setField("customFields", value)}
                        title="Additional profile details"
                        description="Extra member fields requested by this community."
                      />
                    </>
                  )}

                  <Separator />

                  <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => navigate("/businesses")}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" size="lg" disabled={saving}>
                      {saving && <Spinner label="Saving" />}
                      {saving ? "Saving profile" : "Save and continue"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="contacts">
          <ContactsPage embedded />
        </TabsContent>
      </Tabs>
    </div>
  );
}
