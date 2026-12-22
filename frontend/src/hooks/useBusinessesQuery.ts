import { useQuery } from "@tanstack/react-query";
import {
  listBusinesses,
  type BusinessDirectoryQuery,
} from "../services/businessApi";

export function useBusinessesQuery(
  params: Omit<BusinessDirectoryQuery, "signal">,
) {
  return useQuery({
    queryKey: [
      "businesses",
      params.accessToken ? "auth" : "anon",
      params.q ?? "",
      params.category ?? "",
      params.city ?? "",
      params.mine ?? false,
      params.page ?? 1,
      params.limit ?? 12,
    ],
    queryFn: ({ signal }) => listBusinesses({ ...params, signal }),
  });
}
