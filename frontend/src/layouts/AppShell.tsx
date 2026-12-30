import {
  Link,
  Outlet,
  ScrollRestoration,
  useLocation,
  useNavigate,
} from "react-router";
import { motion } from "framer-motion";
import {
  BadgeCheck,
  BookUser,
  LogIn,
  LogOut,
  Plus,
  Settings,
  UserRound,
  Users,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useIsAdmin, useReviewQueue } from "../hooks/useReview";
import { cn } from "@/lib/utils";
import { BRAND } from "../brand";
import { CommunityLogo } from "../components/CommunityLogo";
import { Footer } from "../components/Footer";
import { ThemeMenu } from "../components/ThemeMenu";
import { useAuthStore } from "../stores/useAuthStore";
import { BottomTabs } from "./BottomTabs";
import { TOP_NAV, isActive } from "./navItems";

export function AppShell() {
  const isAdmin = useIsAdmin();
  const toCheck = useReviewQueue().data?.total ?? 0;
  const user = useAuthStore((s) => s.user);
  const initializing = useAuthStore((s) => s.initializing);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  // No footer while someone is signing in or answering questions.
  const isBusy =
    pathname === "/sign-in" || new URLSearchParams(search).has("step");

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const initials =
    `${user?.firstName[0] ?? ""}${user?.lastName[0] ?? ""}`.toUpperCase() ||
    "M";

  return (
      <div className={cn("flex min-h-dvh flex-col", user && "pb-20 md:pb-0")}>
        <header className="sticky top-0 z-30 border-b border-line bg-page/90 backdrop-blur-xl">
          <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
            <Link to="/" className="flex min-w-0 items-center gap-3">
              <CommunityLogo />
              <span className="min-w-0">
                <span className="block truncate font-heading text-lg leading-tight font-bold text-ink">
                  {BRAND.name}
                </span>
                <span className="hidden text-xs text-ink-muted sm:block">
                  Business network
                </span>
              </span>
            </Link>

            {user && (
              <nav aria-label="Main" className="ml-4 hidden md:block">
                <ul className="flex items-center gap-1">
                  {TOP_NAV.map((item) => {
                    const active = isActive(pathname, item.to);
                    return (
                      <li key={item.to}>
                        <Link
                          to={item.to}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "relative isolate flex items-center gap-1.5 rounded-btn px-3.5 py-2 text-sm font-semibold transition-colors",
                            active
                              ? "text-link"
                              : "text-ink-muted hover:bg-surface-alt hover:text-ink",
                          )}
                        >
                          {active && (
                            <motion.span
                              aria-hidden="true"
                              layoutId="top-nav"
                              transition={{
                                type: "spring",
                                stiffness: 420,
                                damping: 34,
                              }}
                              className="absolute inset-0 -z-10 rounded-btn bg-primary-soft"
                            />
                          )}
                          <item.icon
                            aria-hidden="true"
                            className="hidden size-4 lg:block"
                          />
                          {item.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            )}

            <div className="ml-auto flex shrink-0 items-center gap-2">
              <ThemeMenu />
              {!user && !initializing && (
                <Link
                  to="/sign-in"
                  className="flex items-center gap-1.5 rounded-btn bg-primary px-4 py-2 text-sm font-semibold text-on-primary transition hover:opacity-90"
                >
                  <LogIn aria-hidden="true" className="size-4" /> Sign in
                </Link>
              )}
              {user && (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    aria-label="Account menu"
                    title={`${user.firstName} ${user.lastName}`}
                    className="grid size-9 place-items-center rounded-full bg-primary text-sm font-bold text-on-primary transition outline-none hover:opacity-90 focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    {initials}
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-56">
                    <DropdownMenuLabel className="normal-case tracking-normal">
                      <span className="block truncate text-sm font-semibold text-ink">
                        {user.firstName} {user.lastName}
                      </span>
                      <span className="block truncate text-xs font-normal text-ink-muted">
                        {user.phone}
                      </span>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => navigate("/profile")}>
                      <UserRound
                        aria-hidden="true"
                        className="size-4 text-ink-muted"
                      />
                      My card
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate("/members")}>
                      <Users
                        aria-hidden="true"
                        className="size-4 text-ink-muted"
                      />
                      Members
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate("/contacts")}>
                      <BookUser
                        aria-hidden="true"
                        className="size-4 text-ink-muted"
                      />
                      Contacts
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => navigate("/businesses/new")}
                    >
                      <Plus
                        aria-hidden="true"
                        className="size-4 text-ink-muted"
                      />
                      Add business
                    </DropdownMenuItem>
                    {isAdmin && (
                      <DropdownMenuItem onClick={() => navigate("/review")}>
                        <BadgeCheck
                          aria-hidden="true"
                          className="size-4 text-ink-muted"
                        />
                        Cards to check{toCheck > 0 && ` (${toCheck})`}
                      </DropdownMenuItem>
                    )}
                    {isAdmin && (
                      <DropdownMenuItem onClick={() => navigate("/settings")}>
                        <Settings
                          aria-hidden="true"
                          className="size-4 text-ink-muted"
                        />
                        Community settings
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => void handleLogout()}
                      className="text-danger data-highlighted:bg-danger-soft"
                    >
                      <LogOut aria-hidden="true" className="size-4" />
                      Sign out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-x-clip">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
          >
            <Outlet />
          </motion.div>
        </main>

        {user ? <BottomTabs /> : !initializing && !isBusy && <Footer />}
        <ScrollRestoration />
      </div>
  );
}
