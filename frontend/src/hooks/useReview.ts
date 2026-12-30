import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  deleteBusiness,
  getReviewQueue,
  reviewBusiness,
  type ReviewInput,
} from "../services/businessApi";
import { useAuthStore } from "../stores/useAuthStore";

export function useIsAdmin(): boolean {
  const role = useAuthStore((s) => s.user?.role);
  return role === "community_admin" || role === "super_admin";
}

/** Cards waiting for an admin. Does nothing for other members. */
export function useReviewQueue() {
  const isAdmin = useIsAdmin();
  const accessToken = useAuthStore((s) => s.accessToken);
  return useQuery({
    queryKey: ["businesses", "review"],
    queryFn: ({ signal }) => getReviewQueue(accessToken ?? "", signal),
    enabled: isAdmin && Boolean(accessToken),
  });
}

/** Approve a card, or give or remove its verified tick. */
export function useReviewMutation() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      businessId,
      ...input
    }: ReviewInput & { businessId: string }) =>
      reviewBusiness(accessToken ?? "", businessId, input),
    // Also after an error, because the card may have changed meanwhile.
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["ai-search"] });
      return queryClient.invalidateQueries({ queryKey: ["businesses"] });
    },
  });
}

/** Remove a card that doesn't belong in the community. */
export function useRemoveMutation() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (businessId: string) =>
      deleteBusiness(accessToken ?? "", businessId),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ["businesses"] }),
  });
}