import { useState } from "react";
import { NavLink, Outlet } from "react-router";
import { LogOut, UserRound, X } from "lucide-react";
import { CommunityLogo } from "../components/CommunityLogo";
import { Footer } from "../components/Footer";
import { ThemeMenu } from "../components/ThemeMenu";
import { Button, ButtonLink } from "../components/ui/Button";
import { useAuthStore } from "../stores/useAuthStore";
import { useTenantStore } from "../stores/useTenantStore";

interface NavItem {
  to: string;
  label: string;
  end?: boolean;
}

function AnnouncementBar({ text }: { text: string }) {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;

  return (
    <div className="bg-primary text-on-primary">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2 text-sm sm:px-6">
        <p className="text-balance">{text}</p>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss announcement"
          className="shrink-0 rounded-full p-1 hover:bg-on-primary/15"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>
    </div>
  );
}

export function AppShell() {
  const tenant = useTenantStore((s) => s.tenant);
  const user = useAuthStore((s) => s.user);
  const initializing = useAuthStore((s) => s.initializing);
  const submitting = useAuthStore((s) => s.submitting);
  const logout = useAuthStore((s) => s.logout);

  const name = tenant?.branding.name ?? "Socialic";
  const announcement = tenant?.feedConfig?.announcementText;

  const nav: NavItem[] = [
    { to: "/", label: "Home", end: true },
    { to: "/businesses", label: "Directory" },
  ];
  if (user) {
    nav.push({ to: "/dashboard", label: "Dashboard" });
  }

  return (
    <div className="flex min-h-dvh flex-col">
      {announcement && <AnnouncementBar text={announcement} />}

      <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
          <NavLink to="/" className="flex items-center gap-3">
            <CommunityLogo />
            <span className="font-heading text-lg font-bold text-ink">
              {name}
            </span>
          </NavLink>

          <nav
            aria-label="Main"
            className="order-last -mx-1 flex w-full gap-1 overflow-x-auto md:order-none md:mx-0 md:w-auto"
          >
            {nav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className="rounded-btn px-3 py-1.5 text-sm font-semibold whitespace-nowrap text-ink-muted hover:bg-surface-alt hover:text-ink aria-[current=page]:bg-primary-soft aria-[current=page]:text-link"
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            {user && (
              <>
                <span className="hidden text-sm text-ink-muted lg:inline">
                  {user.phone}
                </span>
                <ButtonLink
                  to="/businesses/new"
                  variant="outline"
                  size="sm"
                  className="hidden sm:inline-flex"
                >
                  List a business
                </ButtonLink>
              </>
            )}

            <ThemeMenu />

            {user ? (
              <>
                <NavLink
                  to="/profile"
                  aria-label="My profile"
                  title="My profile"
                  className="grid size-9 place-items-center rounded-full border border-line bg-surface text-ink-muted transition hover:bg-surface-alt hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-[current=page]:border-primary aria-[current=page]:bg-primary-soft aria-[current=page]:text-link"
                >
                  <UserRound aria-hidden="true" className="size-4" />
                </NavLink>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void logout()}
                  loading={submitting}
                >
                  <LogOut aria-hidden="true" className="size-4" />
                  Sign out
                </Button>
              </>
            ) : (
              !initializing && (
                <ButtonLink to="/sign-in" size="sm">
                  Sign in
                </ButtonLink>
              )
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <Footer />
    </div>
  );
}
