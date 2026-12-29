import { Skeleton } from "@/components/ui/skeleton";
import { useAuthStore } from "../stores/useAuthStore";
import { LandingPage } from "./LandingPage";
import { MemberHome } from "./MemberHome";

/** Members get their own home. Everyone else sees the public page. */
export function HomePage() {
  const user = useAuthStore((s) => s.user);
  const initializing = useAuthStore((s) => s.initializing);

  if (initializing) {
    return (
      <div aria-busy="true" className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <Skeleton className="h-64 rounded-card" />
      </div>
    );
  }

  return user ? <MemberHome /> : <LandingPage />;
}