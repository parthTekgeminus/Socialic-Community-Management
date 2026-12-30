import { useQuery } from "@tanstack/react-query";
import {
  listBusinesses,
  type BusinessDirectoryItem,
} from "../services/businessApi";
import { useTenantStore } from "../stores/useTenantStore";

export interface ShowcaseCard {
  name: string;
  category: string;
  /** A search that this card answers. */
  search: string;
  verified?: boolean;
  to?: string;
}

const EXAMPLES: ShowcaseCard[] = [
  {
    name: "Your supplier",
    category: "Packaging & Wood",
    search: "Wooden boxes in Pune",
  },
  {
    name: "Your business",
    category: "Textiles & Apparel",
    search: "Cotton fabric for uniforms",
  },
  {
    name: "Your next customer",
    category: "IT & Software",
    search: "Someone to build our website",
  },
];

/** Up to three businesses, each from a different trade. */
function pickThree(items: BusinessDirectoryItem[]): ShowcaseCard[] {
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
      search: [item.category, item.addresses[0]?.city]
        .filter(Boolean)
        .join(" in "),
      verified: item.isVerified,
      to: `/businesses/${encodeURIComponent(item.businessId)}`,
    }));
}

/** Three cards for guests. Real ones when guests may see the directory. */
export function useShowcaseCards() {
  const tenant = useTenantStore((s) => s.tenant);
  const { data, isLoading } = useQuery({
    queryKey: ["businesses", "card-stack", tenant?.communityId ?? ""],
    queryFn: ({ signal }) => listBusinesses({ limit: 30, signal }),
    enabled: Boolean(tenant?.dependencies.publicDirectory),
  });
  const real = pickThree(data?.items ?? []);
  const isReal = real.length === 3;

  return {
    isLoading,
    cards: isReal ? real : EXAMPLES,
    caption: isReal
      ? `From the ${tenant?.branding.name} directory`
      : "Example cards",
  };
}
