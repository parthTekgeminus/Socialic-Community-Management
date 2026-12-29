import { Link, useLocation } from "react-router";
import { cn } from "@/lib/utils";
import { BOTTOM_TABS, isActive } from "./navItems";

/** Main navigation on phones, within reach of the thumb. */
export function BottomTabs() {
  const { pathname, search } = useLocation();

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid grid-cols-4">
        {BOTTOM_TABS.map((item) => {
          const active = isActive(pathname, search, item.to);
          return (
            <li key={item.to}>
              <Link
                to={item.to}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-1 text-xs font-semibold",
                  active ? "text-link" : "text-ink-muted",
                )}
              >
                <span
                  className={cn(
                    "rounded-full px-4 py-1",
                    active && "bg-primary-soft",
                  )}
                >
                  <item.icon aria-hidden="true" className="size-5" />
                </span>
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}