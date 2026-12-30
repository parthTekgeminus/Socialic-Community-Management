import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { listMembers, updateMemberRole } from "../services/membersApi";
import { useAuthStore } from "../stores/useAuthStore";

/** People in this community, 20 at a time. */
export function useMembersQuery(q: string) {
  const accessToken = useAuthStore((s) => s.accessToken);
  const uid = useAuthStore((s) => s.user?.uid);
  return useInfiniteQuery({
    queryKey: ["members", uid, q],
    queryFn: ({ pageParam, signal }) =>
      listMembers(accessToken ?? "", { q, page: pageParam }, signal),
    initialPageParam: 1,
    getNextPageParam: ({ page, limit, total }) =>
      page * limit < total ? page + 1 : undefined,
    enabled: Boolean(accessToken),
  });
}

/** Make someone an admin, or an ordinary member again. */
export function useRoleMutation() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      uid,
      role,
    }: {
      uid: string;
      role: "member" | "community_admin";
    }) => updateMemberRole(accessToken ?? "", uid, role),
    // Also after an error, because another admin may have changed it.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["members"] }),
  });
}