import type { ReactNode } from "react";
import { ScanLine, Search, Users } from "lucide-react";
import { ButtonLink } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import { buttonStyles } from "../components/ui/buttonStyles";
import { Card } from "../components/ui/Card";
import { useAuthStore } from "../stores/useAuthStore";
import { useTenantStore } from "../stores/useTenantStore";

function Feature({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <Card className="flex flex-col gap-3 p-6">
      <span className="inline-flex size-11 items-center justify-center rounded-full bg-primary-soft text-link">
        {icon}
      </span>
      <h3 className="text-xl text-ink">{title}</h3>
      <p className="text-ink-muted">{children}</p>
      <div className="mt-auto pt-1">
        <Badge>Coming soon</Badge>
      </div>
    </Card>
  );
}

export function LandingPage() {
  const tenant = useTenantStore((s) => s.tenant);
  const user = useAuthStore((s) => s.user);
  const name = tenant?.branding.name ?? "Socialic";
  const deps = tenant?.dependencies;

  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:py-20">
        <div>
          <h1 className="text-4xl leading-[1.1] text-ink sm:text-5xl">
            Do business with people{" "}
            <span className="text-brand">your community already trusts.</span>
          </h1>
          {tenant?.branding.tagline && (
            <p className="mt-5 max-w-xl text-lg font-semibold text-ink">
              {tenant.branding.tagline}
            </p>
          )}
          <p className="mt-3 max-w-xl text-lg text-ink-muted">
            Search the directory in plain language, keep the visiting cards you
            collect, and pool small orders into bulk buys.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {user ? (
              <ButtonLink to="/dashboard" size="lg">
                Open your dashboard
              </ButtonLink>
            ) : (
              <ButtonLink to="/sign-in" size="lg">
                Sign in with your phone
              </ButtonLink>
            )}
            <a
              href="#features"
              className={buttonStyles({ variant: "outline", size: "lg" })}
            >
              See what you can do
            </a>
          </div>
          <p className="mt-4 text-sm text-ink-muted">
            We send a one-time code to your WhatsApp number. No password.
          </p>
        </div>

        <Card className="p-5" aria-label="Example search">
          <p className="text-sm font-semibold text-ink-muted">Example search</p>
          <div className="mt-2 flex items-center gap-2 rounded-field border border-line bg-page px-3.5 py-3 text-ink">
            <Search aria-hidden="true" className="size-4 shrink-0 text-ink-muted" />
            <span>teak wood supplier in Pune</span>
          </div>
          <p className="mt-5 text-sm font-semibold text-ink">
            Verified businesses that match
          </p>
          <ul aria-hidden="true" className="mt-3 space-y-3">
            {[72, 58, 64].map((width) => (
              <li
                key={width}
                className="flex items-center gap-3 rounded-field border border-line/70 p-3"
              >
                <span className="size-9 shrink-0 rounded-full bg-surface-alt" />
                <span className="flex-1 space-y-2">
                  <span
                    className="block h-2.5 rounded-full bg-surface-alt"
                    style={{ width: `${width}%` }}
                  />
                  <span className="block h-2 w-2/5 rounded-full bg-surface-alt" />
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      <section
        id="features"
        className="scroll-mt-24 rounded-t-[2rem] bg-surface py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="max-w-2xl text-3xl text-ink sm:text-4xl">
            What you can do in {name}
          </h2>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            <Feature icon={<Search aria-hidden="true" />} title="Describe what you need">
              Ask the way you would ask a friend, like “who can supply wooden
              boxes in Surat”. Answers come only from businesses listed here.
            </Feature>
            {(deps?.bizscanEnabled ?? true) && (
              <Feature icon={<ScanLine aria-hidden="true" />} title="Keep every visiting card">
                Scan the cards you collect, even from businesses outside the
                community. They stay private to you.
              </Feature>
            )}
            <Feature icon={<Users aria-hidden="true" />} title="Buy together">
              Need one piece when the supplier sells a hundred? Pool orders with
              other members, then get a split list for pickup.
            </Feature>
          </div>
        </div>
      </section>

      <section className="bg-surface-alt py-14">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-4 sm:px-6">
          <div>
            <h2 className="text-2xl text-ink sm:text-3xl">
              Ready to join {name}?
            </h2>
            {deps?.hasChapters && (
              <p className="mt-1 text-ink-muted">
                Members are grouped by {deps.chapterLabel ?? "chapter"}, so you
                find people near you first.
              </p>
            )}
          </div>
          <ButtonLink to={user ? "/dashboard" : "/sign-in"} size="lg">
            {user ? "Open your dashboard" : "Sign in"}
          </ButtonLink>
        </div>
      </section>
    </>
  );
}
