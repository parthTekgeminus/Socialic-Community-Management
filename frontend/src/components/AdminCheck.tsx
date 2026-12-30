import { BadgeCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useReviewMutation } from "../hooks/useReview";
import { getApiErrorMessage } from "../services/apiClient";
import type {
  BusinessDirectoryItem,
  ReviewInput,
} from "../services/businessApi";

/** What an admin can decide about one card. */
export function AdminCheck({
  business,
  onDone,
}: {
  business: BusinessDirectoryItem;
  onDone?: (action: ReviewInput["action"]) => void;
}) {
  const review = useReviewMutation();
  const { businessId, businessName, verifiedName, isVerified } = business;
  const isPending = business.publicationStatus === "pending_review";

  // Nobody can vouch for a card until its owner has claimed it.
  if (!isPending && business.claimStatus === "unclaimed") return null;

  const decide = (action: ReviewInput["action"]) => {
    review
      .mutateAsync({ businessId, action, businessName })
      .then(() => onDone?.(action))
      .catch(() => undefined); // Shown below as review.error.
  };

  return (
    <div className="space-y-3">
      {verifiedName && (
        <p className="text-ink">
          The name was <strong>{verifiedName}</strong> when an admin checked it.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {isPending ? (
          <Button
            size="lg"
            disabled={review.isPending}
            onClick={() => decide("approve")}
          >
            Approve
          </Button>
        ) : (
          <>
            {!isVerified && (
              <Button
                size="lg"
                disabled={review.isPending}
                onClick={() => decide("give_tick")}
              >
                <BadgeCheck aria-hidden="true" /> Give the verified tick
              </Button>
            )}
            {(isVerified || verifiedName) && (
              <Button
                size="lg"
                variant="outline"
                disabled={review.isPending}
                onClick={() => decide("remove_tick")}
              >
                {isVerified ? "Remove the verified tick" : "Leave the tick off"}
              </Button>
            )}
          </>
        )}
      </div>
      {review.isError && (
        <p role="alert" className="text-sm font-semibold text-danger">
          {getApiErrorMessage(review.error, "Couldn't save that. Try again.")}
        </p>
      )}
    </div>
  );
}