import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type SubmitEvent,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router";
import { ArrowLeft, ArrowRight, UserRound, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { useCommunitiesQuery } from "../../hooks/useCommunitiesQuery";
import { ApiRequestError, getApiErrorMessage } from "../../services/apiClient";
import {
  requestPlatformOtp,
  signupCommunity,
  type CommunitySignupResponse,
  type PlatformOtpResponse,
} from "../../services/platformApi";
import { DEFAULT_PRESET_ID } from "../../theme/presets";
import {
  cleanSlugInput,
  communityHost,
  draftSlug,
  type CommunityDraft,
} from "../../utils/communityDraft";
import { CommunityPreview } from "./CommunityPreview";
import { ThemePicker } from "./ThemePicker";

const STEPS = ["kind", "name", "look", "access", "you", "code"] as const;
type Step = (typeof STEPS)[number];

const TITLES: Record<Step, string> = {
  kind: "Who is it for?",
  name: "What's it called?",
  look: "Choose your colours",
  access: "Who can look around?",
  you: "Who's in charge?",
  code: "Enter your code",
};

const EMPTY_DRAFT: CommunityDraft = {
  kind: "organization",
  name: "",
  slug: null,
  tagline: "",
  themeId: DEFAULT_PRESET_ID,
  publicDirectory: true,
  requireAdminApproval: false,
  hasChapters: false,
  chapterLabel: "",
  firstName: "",
  lastName: "",
  phone: "",
};

function isStillValid(challenge: PlatformOtpResponse): boolean {
  return Date.parse(challenge.expiresAt) > Date.now();
}

function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="text-sm break-words text-ink-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

function Option({
  type,
  title,
  text,
  checked,
  onChange,
}: {
  type: "radio" | "checkbox";
  title: string;
  text: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer gap-3 rounded-card border-2 border-line bg-surface p-4 transition-colors hover:border-ink-muted has-checked:border-link has-checked:bg-primary-soft">
      <input
        type={type}
        name={type === "radio" ? "access" : undefined}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-1 size-4 shrink-0"
      />
      <span>
        <span className="block font-semibold text-ink">{title}</span>
        <span className="block text-sm text-ink-muted">{text}</span>
      </span>
    </label>
  );
}

/** One question per screen. The step is in the URL, so Back works. */
export function CreateCommunity({
  onCreated,
}: {
  onCreated: (result: CommunitySignupResponse) => void;
}) {
  const queryClient = useQueryClient();
  const communities = useCommunitiesQuery();
  const [params, setParams] = useSearchParams();
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [challenge, setChallenge] = useState<PlatformOtpResponse | null>(null);
  const [codePhone, setCodePhone] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const slug = draftSlug(draft);
  const isGroup = draft.kind === "organization";

  // After a reload the answers are gone, so start again from the top.
  const asked = STEPS.find((name) => name === params.get("step")) ?? "kind";
  const step: Step =
    STEPS.indexOf(asked) > 1 && !draft.name.trim()
      ? "kind"
      : asked === "code" && !challenge
        ? "you"
        : asked;
  const index = STEPS.indexOf(step);

  useEffect(() => {
    headingRef.current?.focus();
  }, [step]);

  const update = (patch: Partial<CommunityDraft>) => {
    setDraft((current) => ({ ...current, ...patch }));
    setError(null);
  };

  const goTo = (next: Step, replace = false) => {
    setError(null);
    setParams({ step: next }, { replace });
  };

  const goBack = () => {
    if (index === 0) setParams({}, { replace: true });
    else goTo(STEPS[index - 1], true);
  };

  const sendCode = async () => {
    setBusy(true);
    setError(null);
    try {
      setChallenge(await requestPlatformOtp(draft.phone));
      setCodePhone(draft.phone);
      setOtp("");
      if (step !== "code") goTo("code");
    } catch (err) {
      setError(getApiErrorMessage(err, "Couldn't send the code. Try again."));
    } finally {
      setBusy(false);
    }
  };

  const create = async () => {
    if (!challenge) return;
    setBusy(true);
    setError(null);
    try {
      const result = await signupCommunity({
        challengeId: challenge.challengeId,
        phone: challenge.phone,
        otp,
        kind: draft.kind,
        name: draft.name.trim(),
        slug,
        tagline: draft.tagline.trim() || undefined,
        firstName: draft.firstName.trim(),
        lastName: draft.lastName.trim(),
        themeId: draft.themeId,
        publicDirectory: draft.publicDirectory,
        requireAdminApproval: isGroup && draft.requireAdminApproval,
        hasChapters: isGroup && draft.hasChapters,
        chapterLabel:
          isGroup && draft.hasChapters
            ? draft.chapterLabel.trim() || "Chapter"
            : undefined,
      });
      void queryClient.invalidateQueries({ queryKey: ["communities"] });
      onCreated(result);
    } catch (err) {
      const code = err instanceof ApiRequestError ? err.code : undefined;
      if (code === "SLUG_TAKEN" || code === "INVALID_SLUG") {
        goTo("name");
        setError(`You can't use ${communityHost(slug)}. Try another address.`);
      } else {
        setError(
          getApiErrorMessage(err, "Couldn't create your community. Try again."),
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (step === "name") {
      if (draft.name.trim().length < 2) {
        setError("Enter a name with at least 2 letters.");
      } else if (slug.length < 3) {
        setError(
          "Enter a web address with at least 3 English letters or numbers.",
        );
      } else if (communities.data?.some((item) => item.slug === slug)) {
        setError(`${communityHost(slug)} is taken. Try another address.`);
      } else {
        goTo("look");
      }
    } else if (step === "look") {
      goTo("access");
    } else if (step === "access") {
      goTo("you");
    } else if (step === "you") {
      const codeStillWorks =
        challenge &&
        codePhone === draft.phone &&
        isStillValid(challenge);
      if (codeStillWorks) goTo("code");
      else void sendCode();
    } else if (step === "code") {
      void create();
    }
  };

  const errorMessage = error && (
    <p
      role="alert"
      className="rounded-field bg-danger-soft p-3 text-sm font-semibold text-danger"
    >
      {error}
    </p>
  );

  return (
    <div
      className={cn(
        "mx-auto grid grid-cols-1 gap-10",
        step === "kind"
          ? "max-w-3xl"
          : "max-w-5xl lg:grid-cols-[minmax(0,1fr)_22rem]",
      )}
    >
      <form onSubmit={submit} className="min-w-0">
        <p className="text-sm font-semibold text-ink-muted">
          Step {index + 1} of {STEPS.length}
        </p>
        <div aria-hidden="true" className="mt-2 flex gap-1.5">
          {STEPS.map((name, position) => (
            <span
              key={name}
              className={cn(
                "h-1.5 flex-1 rounded-full",
                position <= index ? "bg-primary" : "bg-line",
              )}
            />
          ))}
        </div>
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="mt-8 scroll-mt-24 text-3xl text-ink outline-none sm:text-4xl"
        >
          {TITLES[step]}
        </h1>

        <div
          key={step}
          className="mt-6 space-y-5 motion-safe:animate-in motion-safe:duration-300 motion-safe:fade-in"
        >
          {step === "kind" && (
            <div className="grid gap-4 sm:grid-cols-2">
              {(
                [
                  {
                    kind: "organization",
                    icon: Users,
                    title: "A group",
                    text: "An association, trade body, alumni group or club whose members do business together.",
                  },
                  {
                    kind: "individual",
                    icon: UserRound,
                    title: "Just me",
                    text: "Your own network: the suppliers, customers and friends you'd recommend to others.",
                  },
                ] as const
              ).map((choice) => (
                <button
                  key={choice.kind}
                  type="button"
                  onClick={() => {
                    update({ kind: choice.kind });
                    goTo("name");
                  }}
                  className="flex flex-col items-start rounded-card border-2 border-line bg-surface p-6 text-left transition-colors hover:border-link hover:bg-primary-soft"
                >
                  <choice.icon aria-hidden="true" className="size-8 text-link" />
                  <span className="mt-8 font-heading text-2xl font-bold text-ink">
                    {choice.title}
                  </span>
                  <span className="mt-1 text-ink-muted">{choice.text}</span>
                </button>
              ))}
            </div>
          )}

          {step === "name" && (
            <>
              <Field id="community-name" label="Name">
                <Input
                  id="community-name"
                  required
                  maxLength={100}
                  placeholder={isGroup ? "Pune Founders" : "Asha's Network"}
                  value={draft.name}
                  onChange={(event) => update({ name: event.target.value })}
                  className="h-12 text-base"
                />
              </Field>
              <Field
                id="community-slug"
                label="Web address"
                hint={
                  slug
                    ? `People will visit ${communityHost(slug)}`
                    : "Use English letters, numbers and hyphens."
                }
              >
                <Input
                  id="community-slug"
                  required
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  aria-describedby="community-slug-hint"
                  value={draft.slug ?? slug}
                  onChange={(event) =>
                    update({ slug: cleanSlugInput(event.target.value) })
                  }
                  className="h-12 text-base"
                />
              </Field>
              <Field id="community-tagline" label="One line about it (optional)">
                <Input
                  id="community-tagline"
                  maxLength={200}
                  placeholder="Trusted businesses across Pune"
                  value={draft.tagline}
                  onChange={(event) => update({ tagline: event.target.value })}
                  className="h-12 text-base"
                />
              </Field>
            </>
          )}

          {step === "look" && (
            <ThemePicker
              value={draft.themeId}
              onChange={(themeId) => update({ themeId })}
            />
          )}

          {step === "access" && (
            <>
              <fieldset className="space-y-3">
                <legend className="sr-only">Who can look around?</legend>
                <Option
                  type="radio"
                  title="Anyone"
                  text="Visitors can open business pages. Phone numbers and emails stay hidden until they sign in."
                  checked={draft.publicDirectory}
                  onChange={() => update({ publicDirectory: true })}
                />
                <Option
                  type="radio"
                  title="Members only"
                  text="People can find your community's name, but must sign in to see any business."
                  checked={!draft.publicDirectory}
                  onChange={() => update({ publicDirectory: false })}
                />
              </fieldset>
              {isGroup && (
                <fieldset className="space-y-3">
                  <legend className="mb-3 font-heading text-xl font-bold text-ink">
                    Anything else?
                  </legend>
                  <Option
                    type="checkbox"
                    title="Check businesses first"
                    text="An admin approves each new business before members see it."
                    checked={draft.requireAdminApproval}
                    onChange={(checked) =>
                      update({ requireAdminApproval: checked })
                    }
                  />
                  <Option
                    type="checkbox"
                    title="We have local branches"
                    text="Such as city chapters or area groups."
                    checked={draft.hasChapters}
                    onChange={(checked) => update({ hasChapters: checked })}
                  />
                  {draft.hasChapters && (
                    <Field
                      id="chapter-label"
                      label="What do you call a branch? (optional)"
                    >
                      <Input
                        id="chapter-label"
                        maxLength={40}
                        placeholder="Chapter"
                        value={draft.chapterLabel}
                        onChange={(event) =>
                          update({ chapterLabel: event.target.value })
                        }
                        className="h-12 text-base"
                      />
                    </Field>
                  )}
                </fieldset>
              )}
            </>
          )}

          {step === "you" && (
            <>
              <p className="text-ink-muted">
                You'll be the admin. We'll send a 6-digit code to your WhatsApp
                to check the number is yours.
              </p>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field id="first-name" label="First name">
                  <Input
                    id="first-name"
                    required
                    maxLength={100}
                    autoComplete="given-name"
                    value={draft.firstName}
                    onChange={(event) =>
                      update({ firstName: event.target.value })
                    }
                    className="h-12 text-base"
                  />
                </Field>
                <Field id="last-name" label="Last name">
                  <Input
                    id="last-name"
                    required
                    maxLength={100}
                    autoComplete="family-name"
                    value={draft.lastName}
                    onChange={(event) =>
                      update({ lastName: event.target.value })
                    }
                    className="h-12 text-base"
                  />
                </Field>
              </div>
              <Field
                id="owner-phone"
                label="WhatsApp number"
                hint="Indian numbers can skip +91."
              >
                <Input
                  id="owner-phone"
                  type="tel"
                  required
                  autoComplete="tel"
                  aria-describedby="owner-phone-hint"
                  placeholder="98000 00001"
                  value={draft.phone}
                  onChange={(event) => update({ phone: event.target.value })}
                  className="h-12 text-base"
                />
              </Field>
            </>
          )}

          {step === "code" && challenge && (
            <>
              <p className="text-ink-muted">
                {challenge.provider === "dev"
                  ? "Test mode: no WhatsApp message is sent. Use your test code for "
                  : "We sent it on WhatsApp to "}
                <strong className="text-ink">{challenge.phone}</strong>. It
                works for 5 minutes.
              </p>
              <Field id="owner-code" label="6-digit code">
                <Input
                  id="owner-code"
                  required
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  title="6 digits"
                  maxLength={6}
                  value={otp}
                  onChange={(event) => {
                    setOtp(event.target.value.replace(/\D/g, ""));
                    setError(null);
                  }}
                  className="h-14 text-center text-2xl tracking-[0.5em]"
                />
              </Field>
              <button
                type="button"
                disabled={busy}
                onClick={() => void sendCode()}
                className="text-sm font-semibold text-link hover:underline disabled:opacity-50"
              >
                Send a new code
              </button>
            </>
          )}

          {errorMessage}
        </div>

        <div className="mt-8 flex gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={goBack}
            className="h-12 px-4 text-base"
          >
            <ArrowLeft aria-hidden="true" /> Back
          </Button>
          {step !== "kind" && (
            <Button
              type="submit"
              disabled={busy}
              className="h-12 flex-1 px-3 text-base sm:flex-none sm:px-8"
            >
              {busy && <Spinner label="Please wait" />}
              {step === "code"
                ? "Create community"
                : step === "you"
                  ? "Send code"
                  : "Continue"}
              {!busy && <ArrowRight aria-hidden="true" />}
            </Button>
          )}
        </div>
      </form>

      {step !== "kind" && (
        <div
          className={cn(
            "lg:sticky lg:top-24 lg:block lg:self-start",
            step !== "look" && "hidden",
          )}
        >
          <CommunityPreview draft={draft} />
        </div>
      )}
    </div>
  );
}