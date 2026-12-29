import { useQuery } from "@tanstack/react-query";
import { listPublicCommunities } from "../services/platformApi";

export function useCommunitiesQuery() {
  return useQuery({
    queryKey: ["communities"],
    queryFn: ({ signal }) => listPublicCommunities(signal),
  });
}