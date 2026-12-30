import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { Link, useLocation } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { CustomFieldsEditor } from "../components/CustomFieldsEditor";
import { MemberBadge } from "../components/MemberBadge";
import { Field } from "../components/StepForm";
import { SplitScreen } from "../layouts/SplitScreen";
import { getApiErrorMessage } from "../services/apiClient";
import { updateMemberProfile } from "../services/profileApi";
import { useAuthStore } from "../stores/useAuthStore";
import { useTenantStore } from "../stores/useTenantStore";
import {
  serializeCustomFields,
  validateCustomFields,
} from "../utils/customFields";
import { safePath } from "../utils/returnPath";

/** The last part of signing up: who are you, and what do you do? */
export function WelcomePage() {
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const syncUser = useAuthStore((s) => s.syncUser);
  const tenant = useTenantStore((s) => s.tenant);
  const queryClient = useQueryClient();
  const state = useLocation().state as { from?: unknown } | null;
  const target = safePath(state?.from) ?? "/";

  const [form, setForm] = useState({
    firstName: user?.firstName ?? "",
    lastName: user?.lastName ?? "",
    designation: user?.designation ?? "",
    employer: user?.employer ?? "",
  });
  const [customFields, setCustomFields] = useState(user?.customFields ?? {});
  const [saving, setSaving] = useState(false);
  const [joined, setJoined] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (joined) doneRef.current?.focus();
  }, [joined]);

  if (!user || !accessToken) return null;

  const community = tenant?.branding.name ?? "Socialic";
  const customSpecs = tenant?.dataSchemas.memberFields ?? [];
  const mustAsk = customSpecs.filter((spec) => spec.required);

  const save = async (event: SubmitEvent) => {
    event.preventDefault();
    const problem = validateCustomFields(customSpecs, customFields);
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const updated = await updateMemberProfile(accessToken, {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        designation: form.designation.trim() || undefined,
        employer: form.employer.trim() || undefined,
        // This saves the whole profile, so send back what we don't ask for.
        middleName: user.middleName,
        email: user.email,
        alternatePhone: user.alternatePhone,
        chapterId: user.chapterId,
        customFields: serializeCustomFields(customSpecs, customFields),
      });
      queryClient.setQueryData(["profile", updated.uid], updated);
      syncUser(updated);
      setJoined(true);
    } catch (err) {
      setError(getApiErrorMessage(err, "Couldn't save it. Try again."));
    } finally {
      setSaving(false);
    }
  };

  const field = (
    key: keyof typeof form,
    label: string,
    props: React.ComponentProps<"input">,
  ) => (
    <Field id={`welcome-${key}`} label={label}>
      <Input
        id={`welcome-${key}`}
        value={form[key]}
        onChange={(event) => {
          setError(null);
          setForm((current) => ({ ...current, [key]: event.target.value }));
        }}
        className="h-14 border-2 text-lg"
        {...props}
      />
    </Field>
  );

  return (
    <SplitScreen
      picture={
        <MemberBadge
          name={`${form.firstName} ${form.lastName}`.trim()}
          work={[form.designation, form.employer].filter(Boolean).join(", ")}
          joined={joined}
        />
      }
    >
      {joined ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <div>
            <h1
              ref={doneRef}
              tabIndex={-1}
              className="text-3xl leading-tight break-words text-ink outline-none sm:text-4xl"
            >
              You're in, {user.firstName}
            </h1>
            <p className="mt-3 text-lg text-ink-muted">
              {target === "/"
                ? "Next, make a business card so members can find you and call you."
                : "You can now go back to the page you wanted."}
            </p>
          </div>
          <div className="space-y-3">
            <Link
              to={target === "/" ? "/businesses/new" : target}
              className={cn(buttonVariants(), "h-14 w-full text-lg")}
            >
              {target === "/" ? "Make my business card" : "Continue"}
              <ArrowRight aria-hidden="true" className="size-5" />
            </Link>
            {target === "/" && (
              <Link
                to="/"
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "h-14 w-full text-lg",
                )}
              >
                Look around first
              </Link>
            )}
          </div>
        </motion.div>
      ) : (
        <form onSubmit={(event) => void save(event)} className="space-y-6">
          <div>
            <h1 className="text-3xl leading-tight text-ink sm:text-4xl">
              Welcome to {community}. Who are you?
            </h1>
            <p className="mt-3 text-lg text-ink-muted">
              Members will see this. Your phone number stays private unless you
              put it on a business card.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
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
          </div>
          {field("designation", "What you do (optional)", {
            maxLength: 120,
            placeholder: "Director",
            autoComplete: "organization-title",
          })}
          {field("employer", "Company (optional)", {
            maxLength: 160,
            autoComplete: "organization",
          })}

          {mustAsk.length > 0 && (
            <CustomFieldsEditor
              fields={mustAsk}
              values={customFields}
              onChange={(next) => {
                setError(null);
                setCustomFields(next);
              }}
              title={`For ${community}`}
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

          <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
            <Button
              type="submit"
              disabled={saving}
              className="h-14 flex-1 px-6 text-lg"
            >
              {saving && <Spinner label="Please wait" />}
              Join {community}
            </Button>
            <Link
              to={target}
              className="font-semibold text-link hover:underline"
            >
              Do this later
            </Link>
          </div>
        </form>
      )}
    </SplitScreen>
  );
}
