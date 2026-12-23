import { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValueEvent,
  useScroll,
} from "framer-motion";
import {
  BookUser,
  Building2,
  LogIn,
  LogOut,
  Menu,
  Plus,
  UserRound,
  X,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { BRAND } from "../brand";
import { CommunityLogo } from "../components/CommunityLogo";
import { Footer } from "../components/Footer";
import { ThemeMenu } from "../components/ThemeMenu";
import { useAuthStore } from "../stores/useAuthStore";

const NAV = [
  {
    to: "/businesses",
    label: "Directory",
    end: true,
    icon: Building2,
  },
] as const;

function isActive(pathname: string, to: string): boolean {
  return pathname === to;
}

export function AppShell() {
  const user = useAuthStore((s) => s.user);
  const initializing = useAuthStore((s) => s.initializing);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [mobileMenu, setMobileMenu] = useState<{
    open: boolean;
    pathname: string;
  }>({ open: false, pathname });
  const [scrolled, setScrolled] = useState(false);

  const mobileOpen = mobileMenu.open && mobileMenu.pathname === pathname;
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 8));

  const handleLogout = async () => {
    setMobileMenu({ open: false, pathname });
    await logout();
    navigate("/");
  };

  const visibleNav = user ? NAV : [];
  const name = BRAND.name;
  const initials =
    `${user?.firstName[0] ?? ""}${user?.lastName[0] ?? ""}`.toUpperCase() ||
    "M";

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-dvh flex-col">
        <header
          className={`top-0 z-30 border-b bg-none backdrop-blur-xl transition-all duration-300 ${
            scrolled
              ? "outline-none border-transparent bg-none shadow-card"
              : "outline-none border-transparent bg-none"
          }`}
        >
          <div
            className={`mx-auto grid h-16 max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 sm:px-6 ${
              visibleNav.length > 0 ? "md:grid-cols-[auto_1fr_auto]" : ""
            }`}
          >
            <NavLink to="/" className="group flex min-w-0 items-center gap-3">
              <motion.span
                whileHover={{ rotate: -6, scale: 1.05 }}
                transition={{ type: "spring", stiffness: 300 }}
              >
                <CommunityLogo />
              </motion.span>
              <span className="min-w-0">
                <span className="block truncate font-heading text-lg leading-tight font-bold text-ink">
                  {name}
                </span>
                <span className="hidden text-[11px] font-semibold tracking-[0.18em] text-ink-muted uppercase sm:block">
                  Business Network
                </span>
              </span>
            </NavLink>

            {visibleNav.length > 0 && (
              <nav
                aria-label="Main"
                className="hidden justify-center bg-transparent md:flex"
              >
                <ul className="flex items-center gap-1 rounded-full border border-line bg-surface/70 p-1">
                  {visibleNav.map((item) => {
                    const active = isActive(pathname, item.to);
                    return (
                      <li key={item.to} className="relative">
                        {active && (
                          <motion.span
                            layoutId="nav-pill"
                            className="absolute inset-0 rounded-full bg-primary-soft"
                            transition={{
                              type: "spring",
                              stiffness: 380,
                              damping: 30,
                            }}
                          />
                        )}
                        <NavLink
                          to={item.to}
                          end={item.end}
                          className={`relative flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors ${
                            active
                              ? "text-link"
                              : "text-ink-muted hover:text-ink"
                          }`}
                        >
                          <item.icon aria-hidden="true" className="size-4" />
                          {item.label}
                        </NavLink>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            )}

            <div className="flex items-center gap-2">
              <ThemeMenu />
              {!user && !initializing && (
                <NavLink
                  to="/sign-in"
                  className="flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-sm font-semibold text-on-primary shadow-card transition hover:opacity-90 sm:px-4 sm:py-2"
                >
                  <LogIn aria-hidden="true" className="size-4" /> Sign in
                </NavLink>
              )}
              {user && (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    aria-label="Account menu"
                    title={`${user.firstName} ${user.lastName}`}
                    className="hidden size-9 place-items-center rounded-full bg-brand-gradient text-sm font-bold text-on-primary ring-2 ring-surface transition outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring/50 sm:grid"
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
                      My profile
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => navigate("/profile?tab=contacts")}
                    >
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
              {visibleNav.length > 0 && (
                <button
                  type="button"
                  className="grid size-9 place-items-center rounded-full border border-line bg-surface text-ink md:hidden"
                  aria-label={mobileOpen ? "Close menu" : "Open menu"}
                  aria-expanded={mobileOpen}
                  onClick={() => setMobileMenu({ open: !mobileOpen, pathname })}
                >
                  {mobileOpen ? (
                    <X aria-hidden="true" className="size-4" />
                  ) : (
                    <Menu aria-hidden="true" className="size-4" />
                  )}
                </button>
              )}
            </div>
          </div>

          <AnimatePresence>
            {mobileOpen && visibleNav.length > 0 && (
              <motion.nav
                aria-label="Mobile"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden border-t border-line bg-surface md:hidden"
              >
                <ul className="space-y-1 px-4 py-3">
                  {visibleNav.map((item, i) => (
                    <motion.li
                      key={item.to}
                      initial={{ x: -12, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      transition={{ delay: i * 0.04 }}
                    >
                      <NavLink
                        to={item.to}
                        end={item.end}
                        onClick={() => setMobileMenu({ open: false, pathname })}
                        className={`flex items-center gap-3 rounded-field px-3 py-2.5 font-semibold ${
                          isActive(pathname, item.to)
                            ? "bg-primary-soft text-link"
                            : "text-ink hover:bg-surface-alt"
                        }`}
                      >
                        <item.icon aria-hidden="true" className="size-4" />
                        {item.label}
                      </NavLink>
                    </motion.li>
                  ))}
                  {user && (
                    <>
                      <li>
                        <NavLink
                          to="/profile"
                          end
                          onClick={() => setMobileMenu({ open: false, pathname })}
                          className="flex items-center gap-3 rounded-field px-3 py-2.5 font-semibold text-ink hover:bg-surface-alt"
                        >
                          <UserRound aria-hidden="true" className="size-4" />
                          My profile
                        </NavLink>
                      </li>
                      <li>
                        <NavLink
                          to="/profile?tab=contacts"
                          onClick={() => setMobileMenu({ open: false, pathname })}
                          className="flex items-center gap-3 rounded-field px-3 py-2.5 font-semibold text-ink hover:bg-surface-alt"
                        >
                          <BookUser aria-hidden="true" className="size-4" />
                          Contacts
                        </NavLink>
                      </li>
                      <li>
                        <button
                          type="button"
                          onClick={() => void handleLogout()}
                          className="flex w-full items-center gap-3 rounded-field px-3 py-2.5 font-semibold text-danger hover:bg-danger-soft"
                        >
                          <LogOut aria-hidden="true" className="size-4" /> Sign out
                        </button>
                      </li>
                    </>
                  )}
                </ul>
              </motion.nav>
            )}
          </AnimatePresence>
        </header>

        <main className="flex-1">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
          >
            <Outlet />
          </motion.div>
        </main>

        <Footer />
      </div>
    </MotionConfig>
  );
}
