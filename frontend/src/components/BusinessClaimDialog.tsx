import { useId, useState, type SubmitEvent } from "react";
import { AlertCircle, CircleCheck, KeyRound, ShieldCheck } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { getApiErrorMessage } from "../services/apiClient";
import {
  requestBusinessClaimOtp,
  verifyBusinessClaimOtp,
  type BusinessDirectoryItem,
  type ClaimOtpRequestResponse,
} from "../services/businessApi";
import { useAuthStore } from "../stores/useAuthStore";
import { useTenantStore } from "../stores/useTenantStore";

function ClaimDialogInner({
  business,
  onClaimed,
  onClose,
}: {
  business: BusinessDirectoryItem;
  onClaimed: (updated: BusinessDirectoryItem) => void;
  onClose: () => void;
}) {
  const otpId = useId();
  const applySession = useAuthStore((s) => s.applySession);
  const tenant = useTenantStore((s) => s.tenant);
  const communityName = tenant?.branding.name ?? "this community";

  const [challenge, setChallenge] = useState<ClaimOtpRequestResponse | null>(
    null,
  );
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const [claimed, setClaimed] = useState(false);

  const handleRequestOtp = async () => {
    setWorking(true);
    setError(null);
    try {
      const response = await requestBusinessClaimOtp(business.businessId);
      setChallenge(response);
      setOtp("");
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          "Could not send a verification code for this listing.",
        ),
      );
    } finally {
      setWorking(false);
    }
  };

  const handleVerify = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!challenge) return;

    const trimmed = otp.trim();
    if (!/^\d{6}$/.test(trimmed)) {
      setError("Enter the 6-digit verification code.");
      return;
    }

    setWorking(true);
    setError(null);
    try {
      const result = await verifyBusinessClaimOtp(business.businessId, {
        challengeId: challenge.challengeId,
        otp: trimmed,
      });
      applySession({
        accessToken: result.accessToken,
        expiresInSeconds: result.expiresInSeconds,
        user: result.user,
      });
      onClaimed(result.business);
      setClaimed(true);
    } catch (err) {
      setError(
        getApiErrorMessage(err, "Incorrect or expired verification code."),
      );
    } finally {
      setWorking(false);
    }
  };

  if (claimed) {
    return (
      <div className="space-y-4 py-2 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-success-soft text-success">
          <CircleCheck aria-hidden="true" className="size-6" />
        </span>
        <div>
          <h3 className="font-heading text-xl font-bold text-ink">
            Ownership verified
          </h3>
          <p className="mt-1 text-sm text-ink-muted">
            You now manage <strong>{business.businessName}</strong> and are
            signed in as its owner.
          </p>
        </div>
        <div className="flex justify-center pt-1">
          <Button onClick={onClose}>View listing</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Verification failed</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {!challenge ? (
        <>
          <Alert variant="info">
            <ShieldCheck aria-hidden="true" />
            <AlertDescription>
              This listing was added by <strong>{communityName}</strong>. For
              privacy, we send a 6-digit OTP only to the owner phone number
              already stored on file.
            </AlertDescription>
          </Alert>

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={onClose} disabled={working}>
              Cancel
            </Button>
            <Button
              onClick={() => void handleRequestOtp()}
              disabled={working}
            >
              {working ? (
                <Spinner label="Sending code" />
              ) : (
                <KeyRound aria-hidden="true" />
              )}
              Send verification code
            </Button>
          </div>
        </>
      ) : (
        <form onSubmit={(event) => void handleVerify(event)} className="space-y-4">
          <p className="text-sm text-ink-muted">
            We sent a 6-digit code to{" "}
            <strong className="font-semibold text-ink">
              {challenge.maskedPhone}
            </strong>
            .
            {challenge.provider === "dev"
              ? " In development, check the backend terminal (AUTH:DEV_OTP)."
              : ""}
          </p>

          <div className="space-y-1.5">
            <Label htmlFor={otpId}>
              6-digit code
              <span aria-hidden="true" className="text-danger">
                *
              </span>
            </Label>
            <Input
              id={otpId}
              name="claimOtp"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="123456"
              required
              maxLength={6}
              value={otp}
              className="text-center text-lg tracking-[0.35em]"
              onChange={(event) =>
                setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))
              }
            />
          </div>

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-between">
            <Button
              type="button"
              variant="ghost"
              disabled={working}
              onClick={() => void handleRequestOtp()}
            >
              Resend code
            </Button>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={working}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={working}>
                {working && <Spinner label="Verifying" />}
                Verify and claim
              </Button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}

export function BusinessClaimDialog({
  open,
  business,
  onOpenChange,
  onClaimed,
}: {
  open: boolean;
  business: BusinessDirectoryItem | null;
  onOpenChange: (open: boolean) => void;
  onClaimed: (updated: BusinessDirectoryItem) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-card border border-line bg-surface p-6 sm:max-w-md">
        <DialogHeader className="pr-8">
          <DialogTitle className="font-heading text-xl font-bold text-ink">
            Claim {business?.businessName ?? "business"}
          </DialogTitle>
          <DialogDescription className="text-sm text-ink-muted">
            Verify ownership to edit this listing and control contact privacy.
          </DialogDescription>
        </DialogHeader>
        {open && business && (
          <ClaimDialogInner
            key={business.businessId}
            business={business}
            onClaimed={onClaimed}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
