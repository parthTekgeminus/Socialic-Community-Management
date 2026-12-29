import { useQuery } from "@tanstack/react-query";
import { fetchTenantTaxonomies } from "../services/taxonomiesApi";
import { useTenantStore } from "../stores/useTenantStore";

/** The community's trades and business types. They rarely change. */
export function useTaxonomiesQuery() {
  const communityId = useTenantStore((s) => s.tenant?.communityId ?? "");
  return useQuery({
    queryKey: ["taxonomies", communityId],
    queryFn: ({ signal }) => fetchTenantTaxonomies(signal),
    staleTime: 5 * 60_000,
  });
}