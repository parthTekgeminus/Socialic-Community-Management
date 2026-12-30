import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { categoryStyle } from "@/theme/categoryStyle";
import { fetchTenantTaxonomies } from "../services/taxonomiesApi";
import { RevealItem } from "./motion/Reveal";
import { useTenantStore } from "../stores/useTenantStore";

/** The community's trades, in the same colours as their cards. */
export function CategoryTiles({ title }: { title: string }) {
  const communityId = useTenantStore((s) => s.tenant?.communityId ?? "");
  const { data } = useQuery({
    queryKey: ["taxonomies", communityId],
    queryFn: ({ signal }) => fetchTenantTaxonomies(signal),
    staleTime: 5 * 60_000,
  });
  const categories = data?.categories ?? [];

  if (categories.length === 0) return null;

  return (
    <section aria-label={title}>
      <h2 className="text-2xl text-ink">{title}</h2>
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {categories.map(({ categoryId, name }, index) => {
          const style = categoryStyle(name);
          return (
            <RevealItem key={categoryId} index={index}>
              <Link
                to={`/businesses?category=${encodeURIComponent(name)}`}
                style={{ backgroundColor: style.fill, color: style.text }}
                className="flex h-full min-h-20 items-end rounded-card p-3 text-sm leading-tight font-semibold transition-transform hover:-translate-y-1"
              >
                {name}
              </Link>
            </RevealItem>
          );
        })}
      </ul>
    </section>
  );
}