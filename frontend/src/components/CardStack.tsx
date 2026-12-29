import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import {
  listBusinesses,
  type BusinessDirectoryItem,
} from "../services/businessApi";
import { useTenantStore } from "../stores/useTenantStore";
import { BusinessCard } from "./BusinessCard";

const EXAMPLES = [
  { name: "Your business", category: "Textiles & Apparel" },
  { name: "Your supplier", category: "Packaging & Wood" },
  { name: "Your next customer", category: "IT & Software" },
];

const PLACES = [
  "top-0 left-0 -rotate-3",
  "top-[33%] right-0 rotate-2 sm:top-[31%]",
  "top-[66%] left-[3%] -rotate-1 sm:top-[64%]",
];

/** Up to three businesses, each from a different trade. */
function pickThree(items: BusinessDirectoryItem[]) {
  const seen = new Set<string>();
  return items
    .filter((item) => {
      if (item.claimStatus === "unclaimed" || seen.has(item.category)) {
        return false;
      }
      seen.add(item.category);
      return true;
    })
    .slice(0, 3)
    .map((item) => ({
      name: item.businessName,
      category: item.category,
      verified: item.isVerified,
      to: `/businesses/${encodeURIComponent(item.businessId)}`,
    }));
}

/** Visiting cards on a table. Uses real listings when guests may see them. */
export function CardStack({ className }: { className?: string }) {
  const tenant = useTenantStore((s) => s.tenant);
  const { data, isLoading } = useQuery({
    queryKey: ["businesses", "card-stack", tenant?.communityId ?? ""],
    queryFn: ({ signal }) => listBusinesses({ limit: 30, signal }),
    enabled: Boolean(tenant?.dependencies.publicDirectory),
  });

  const real = pickThree(data?.items ?? []);
  const isReal = real.length === 3;
  const cards = isReal ? real : EXAMPLES;

  return (
    <figure className={className}>
      <div className="relative aspect-10/12 sm:aspect-square">
        {!isLoading &&
          cards.map((card, index) => (
            <div
              key={card.name}
              className={cn("absolute w-[68%] sm:w-[57%]", PLACES[index])}
            >
              <BusinessCard {...card} />
            </div>
          ))}
      </div>
      <figcaption className="mt-3 text-center text-sm opacity-80">
        {isLoading
          ? "\u00A0"
          : isReal
            ? `From the ${tenant?.branding.name} directory`
            : "Example cards"}
      </figcaption>
    </figure>
  );
}