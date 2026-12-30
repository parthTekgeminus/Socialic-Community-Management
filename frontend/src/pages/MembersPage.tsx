import { useState, type SubmitEvent } from "react";
import { Link, useSearchParams } from "react-router";
import { Search } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { RevealItem } from "../components/motion/Reveal";
import { useMembersQuery, useRoleMutation } from "../hooks/useMembers";
import { useIsAdmin } from "../hooks/useReview";
import { getApiErrorMessage } from "../services/apiClient";
import type { Member } from "../services/membersApi";
import { useTenantStore } from "../stores/useTenantStore";
import { initialsOf } from "../utils/formatters";

/** Lets an admin choose who else is an admin. */
function RoleButton({ uid, member }: { uid: string; member: Member }) {
  const change = useRoleMutation();
  const isAdmin = member.role === "community_admin";
  const name = member.name || member.phone || "this member";

  const ask = () => {
    if (change.isPending) return;
    const question = isAdmin
      ? `Stop ${name} from being an admin? They stay a member.`
      : `Make ${name} an admin? They can approve and remove cards, change the settings, and choose other admins.`;
    if (!window.confirm(question)) return;
    change.mutate({ uid, role: isAdmin ? "member" : "community_admin" });
  };

  return (
    <div>
      <Button
        variant="outline"
        aria-disabled={change.isPending}
        aria-label={isAdmin ? `Remove ${name} as admin` : `Make ${name} an admin`}
        onClick={ask}
      >
        {change.isPending
          ? "Saving…"
          : isAdmin
            ? "Remove as admin"
            : "Make admin"}
      </Button>
      {change.isError && (
        <p role="alert" className="mt-2 text-sm font-semibold text-danger">
          {getApiErrorMessage(change.error, "Couldn't change it. Try again.")}
        </p>
      )}
    </div>
  );
}

function MemberRow({ member, index }: { member: Member; index: number }) {
  const work = [member.designation, member.employer].filter(Boolean).join(", ");
  const isAdmin = member.role !== "member";

  return (
    <RevealItem index={index} className="flex gap-4 py-5">
      <Avatar aria-hidden="true" className="size-12">
        <AvatarFallback>{initialsOf(member.name, "?")}</AvatarFallback>
      </Avatar>
      <div className="flex min-w-0 flex-1 flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h2 className="flex flex-wrap items-center gap-2 text-lg text-ink">
            <span className="min-w-0 break-words">
              {member.name || "No name yet"}
            </span>
            {member.isYou && <Badge variant="outline">You</Badge>}
            {isAdmin && <Badge variant="soft">Admin</Badge>}
          </h2>
          {work && <p className="break-words text-ink-muted">{work}</p>}
          {member.phone && (
            <p className="text-sm text-ink-muted">{member.phone}</p>
          )}
          {member.cards.length > 0 && (
            <ul className="mt-2 space-y-1">
              {member.cards.map((card) => (
                <li key={card.businessId} className="break-words">
                  <Link
                    to={`/businesses/${encodeURIComponent(card.businessId)}`}
                    className="font-semibold text-link hover:underline"
                  >
                    {card.businessName}
                  </Link>{" "}
                  <span className="text-sm text-ink-muted">
                    {[card.category, card.city].filter(Boolean).join(", ")}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        {member.uid && !member.isYou && member.role !== "super_admin" && (
          <RoleButton uid={member.uid} member={member} />
        )}
      </div>
    </RevealItem>
  );
}

function MemberList({ q }: { q: string }) {
  const query = useMembersQuery(q);
  const pages = query.data?.pages;

  if (query.isPending) {
    return <Skeleton className="h-80 w-full rounded-card" />;
  }

  if (!pages) {
    return (
      <p role="alert" className="text-ink-muted">
        Couldn't load the members.{" "}
        <button
          type="button"
          onClick={() => void query.refetch()}
          className="font-semibold text-link hover:underline"
        >
          Try again
        </button>
      </p>
    );
  }

  const members = pages.flatMap((page) => page.items);
  const total = pages[0].total;

  if (total === 0) {
    return (
      <p className="text-lg text-ink-muted">
        {q
          ? `Nobody matches “${q}”. Try a shorter word, such as a first name or a trade.`
          : "Nobody has added their name yet."}
      </p>
    );
  }

  return (
    <div>
      <p role="status" className="text-ink-muted">
        {total === 1 ? "1 person" : `${total} people`}
      </p>
      <ul className="mt-2 divide-y divide-line border-y border-line">
        {members.map((member, index) => (
          <MemberRow key={member.uid ?? index} member={member} index={index} />
        ))}
      </ul>
      {query.hasNextPage && (
        <Button
          variant="outline"
          size="lg"
          aria-disabled={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage({ cancelRefetch: false })}
          className="mt-6 w-full sm:w-auto"
        >
          {query.isFetchingNextPage ? "Loading…" : "Show more"}
        </Button>
      )}
      {query.isFetchNextPageError && (
        <p role="alert" className="mt-2 text-sm font-semibold text-danger">
          Couldn't load more. Try again.
        </p>
      )}
    </div>
  );
}

function SearchForm({
  q,
  onSearch,
}: {
  q: string;
  onSearch: (q: string) => void;
}) {
  const [text, setText] = useState(q);
  const [lastQ, setLastQ] = useState(q);

  // The Back button changes the search, so show that one in the box.
  if (q !== lastQ) {
    setLastQ(q);
    setText(q);
  }

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    onSearch(text.trim());
  };

  return (
    <form role="search" onSubmit={submit} className="flex max-w-xl gap-2">
      <Input
        type="search"
        enterKeyHint="search"
        maxLength={100}
        aria-label="Search members"
        placeholder="Name or trade"
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="h-12 text-base"
      />
      <Button type="submit" className="h-12 px-5 text-base">
        <Search aria-hidden="true" /> Search
      </Button>
    </form>
  );
}

/** Find people in the community by name, work or trade. */
export function MembersPage() {
  const isAdmin = useIsAdmin();
  const community = useTenantStore((s) => s.tenant?.branding.name);
  // In the address, so the Back button returns to the same search.
  const [params, setParams] = useSearchParams();
  const q = params.get("q")?.trim() ?? "";

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-3xl text-ink sm:text-4xl">Members</h1>
        <p className="mt-2 max-w-prose text-ink-muted">
          People in {community ?? "your community"}. Open someone's business
          card to call or message them.
          {isAdmin && " Only admins see the phone numbers on this page."}
        </p>
      </div>
      <SearchForm
        q={q}
        onSearch={(next) => setParams(next ? { q: next } : {})}
      />
      <MemberList q={q} />
    </div>
  );
}