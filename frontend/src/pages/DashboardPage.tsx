import { CircleCheck, Circle } from "lucide-react";
import { Badge } from "../components/ui/Badge";
import { Card } from "../components/ui/Card";
import { useAuthStore } from "../stores/useAuthStore";
import { useTenantStore } from "../stores/useTenantStore";

function Step({
  done,
  title,
  description,
}: {
  done: boolean;
  title: string;
  description: string;
}) {
  const Icon = done ? CircleCheck : Circle;
  return (
    <li className="flex items-start gap-3">
      <Icon
        aria-hidden="true"
        className={`mt-0.5 size-6 shrink-0 ${done ? "text-success" : "text-ink-muted"}`}
      />
      <div className="flex-1">
        <p className="font-semibold text-ink">{title}</p>
        <p className="text-sm text-ink-muted">{description}</p>
      </div>
      {done ? <Badge tone="success">Done</Badge> : <Badge>Next up</Badge>}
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
        Finish setting up so other members can find you.
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-6">
          <h2 className="text-xl text-ink">Your setup</h2>
          <ol className="mt-5 space-y-5">
            <Step
              done
              title="Verify your phone"
              description={`Signed in as ${user.phone}.`}
            />
            <Step
              done={user.isProfileSubmitted}
              title="Complete your profile"
              description="Your name, role and community details."
            />
            <Step
              done={user.isBusinessSubmitted}
              title="List your business"
              description="Add it to the directory so members can search for it."
            />
          </ol>
        </Card>

        <Card className="p-6">
          <h2 className="text-xl text-ink">About this community</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">Grouped by</dt>
              <dd className="font-semibold text-ink">
                {deps.hasChapters ? (deps.chapterLabel ?? "Chapter") : "Not grouped"}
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
              <dd className="font-semibold text-ink">{schemas.memberFields.length}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">Extra business fields</dt>
              <dd className="font-semibold text-ink">{schemas.businessFields.length}</dd>
            </div>
          </dl>
        </Card>
      </div>
    </div>
  );
}
