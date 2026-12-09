import {
  ArrowRight,
  Building2,
  Phone,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { ButtonLink } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import { Card } from "../components/ui/Card";
import { useAuthStore } from "../stores/useAuthStore";
import { useTenantStore } from "../stores/useTenantStore";

function Step({
  icon: Icon,
  done,
  title,
  description,
  to,
  state,
  action,
}: {
  icon: LucideIcon;
  done: boolean;
  title: string;
  description: string;
  to?: string;
  state?: unknown;
  action?: string;
}) {
  return (
    <li className="flex items-start gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-link">
        <Icon aria-hidden="true" className="size-5" />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="font-semibold text-ink">{title}</p>
          {done ? <Badge tone="success">Done</Badge> : <Badge>Next up</Badge>}
        </div>
        <p className="mt-1 text-sm text-ink-muted">{description}</p>
      </div>

      {to && action && (
        <ButtonLink
          to={to}
          state={state}
          variant={done ? "ghost" : "outline"}
          size="sm"
          className="self-start"
        >
          {action}
          <ArrowRight aria-hidden="true" className="size-4" />
        </ButtonLink>
      )}
    </li>
  );
}

export function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const tenant = useTenantStore((s) => s.tenant);
  if (!user || !tenant) return null;

  const { dependencies: deps, dataSchemas: schemas } = tenant;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl text-ink sm:text-4xl">
        {user.isProfileSubmitted
          ? `Hello, ${user.firstName}`
          : `Welcome to ${tenant.branding.name}`}
      </h1>
      <p className="mt-2 text-ink-muted">
        Build your member profile and add a business so the community can find
        you.
      </p>

      {!user.isProfileSubmitted || !user.isBusinessSubmitted ? (
        <div className="mt-6">
          <ButtonLink
            to={user.isProfileSubmitted ? "/businesses/new" : "/profile"}
            size="lg"
          >
            {user.isProfileSubmitted
              ? "List your business"
              : "Complete your profile"}
          </ButtonLink>
        </div>
      ) : (
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Badge tone="success">Your setup is complete</Badge>
          <ButtonLink to="/businesses/new" variant="outline" size="sm">
            Add another business
          </ButtonLink>
        </div>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-6">
          <h2 className="text-xl text-ink">Your setup</h2>
          <ol className="mt-5 space-y-5">
            <Step
              icon={Phone}
              done
              title="Verify your phone"
              description={`Signed in as ${user.phone}.`}
            />
            <Step
              icon={UserRound}
              done={user.isProfileSubmitted}
              title="Complete your profile"
              description={
                user.isProfileSubmitted
                  ? "Your member details are saved."
                  : "Add your name, role and community details."
              }
              to="/profile"
              action={
                user.isProfileSubmitted ? "Edit profile" : "Complete profile"
              }
            />
            <Step
              icon={Building2}
              done={user.isBusinessSubmitted}
              title="List your business"
              description={
                user.isBusinessSubmitted
                  ? "Your business listing has been submitted."
                  : user.isProfileSubmitted
                    ? "Add your business to the community directory."
                    : "Complete your profile first, then add a business listing."
              }
              to={user.isProfileSubmitted ? "/businesses/new" : "/profile"}
              state={
                user.isProfileSubmitted
                  ? undefined
                  : { from: "/businesses/new" }
              }
              action={
                user.isBusinessSubmitted
                  ? "Add another"
                  : user.isProfileSubmitted
                    ? "List a business"
                    : "Finish profile first"
              }
            />
          </ol>
        </Card>

        <Card className="p-6">
          <h2 className="text-xl text-ink">About this community</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">Grouped by</dt>
              <dd className="font-semibold text-ink">
                {deps.hasChapters
                  ? (deps.chapterLabel ?? "Chapter")
                  : "Not grouped"}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">Visiting-card scanner</dt>
              <dd className="font-semibold text-ink">
                {deps.bizscanEnabled ? "On" : "Off"}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">Extra profile fields</dt>
              <dd className="font-semibold text-ink">
                {schemas.memberFields.length}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">Extra business fields</dt>
              <dd className="font-semibold text-ink">
                {schemas.businessFields.length}
              </dd>
            </div>
          </dl>
        </Card>
      </div>
    </div>
  );
}
