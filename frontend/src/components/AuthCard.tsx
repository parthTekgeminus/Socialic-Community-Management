import { useState, type FormEvent } from "react";
import { useAuthStore } from "../stores/useAuthStore";
import { useTenantStore } from "../stores/useTenantStore";

export function AuthCard() {
  const tenant = useTenantStore((s) => s.tenant);
  const user = useAuthStore((s) => s.user);
  const challenge = useAuthStore((s) => s.challenge);
  const initializing = useAuthStore((s) => s.initializing);
  const submitting = useAuthStore((s) => s.submitting);
  const error = useAuthStore((s) => s.error);
  const requestOtp = useAuthStore((s) => s.requestOtp);
  const verifyOtp = useAuthStore((s) => s.verifyOtp);
  const resetChallenge = useAuthStore((s) => s.resetChallenge);
  const clearError = useAuthStore((s) => s.clearError);
  const logout = useAuthStore((s) => s.logout);

  const [phoneInput, setPhoneInput] = useState("");
  const [otpInput, setOtpInput] = useState("");

  const accentBtnClass = tenant ? "bg-[var(--tenant-primary)]" : "bg-slate-800";

  const handleRequestSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void requestOtp(phoneInput);
  };

  const handleVerifySubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void verifyOtp(otpInput);
  };

  const handleChangePhone = () => {
    setOtpInput("");
    resetChallenge();
  };

  const handleResend = () => {
    if (!challenge) return;
    setOtpInput("");
    void requestOtp(challenge.phone);
  };

  if (initializing) {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
        Checking active member session...
      </div>
    );
  }

  if (user) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-semibold text-slate-900">
              {user.firstName} {user.lastName}
            </p>
            <p className="text-xs text-slate-500">
              {user.phone} · {user.role}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            disabled={submitting}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {submitting ? "Signing out..." : "Sign out"}
          </button>
        </div>

        <dl className="mt-3 grid grid-cols-2 gap-y-1.5 text-xs">
          <dt className="text-slate-600">User ID</dt>
          <dd className="font-mono">{user.uid}</dd>
          <dt className="text-slate-600">Verification</dt>
          <dd className="font-mono">
            {user.isVerified ? "Verified" : "Pending"}
          </dd>
          <dt className="text-slate-600">Profile / Business</dt>
          <dd className="font-mono">
            {user.isProfileSubmitted ? "Profile ready" : "Profile incomplete"} ·{" "}
            {user.isBusinessSubmitted ? "Business listed" : "No business yet"}
          </dd>
        </dl>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
      <h2 id="member-auth-heading" className="font-semibold text-slate-900">
        Member Sign-In (WhatsApp OTP)
      </h2>

      {error && (
        <div
          role="alert"
          aria-live="assertive"
          className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
        >
          {error}
        </div>
      )}

      {!challenge ? (
        <form
          onSubmit={handleRequestSubmit}
          aria-labelledby="member-auth-heading"
          className="mt-3 space-y-3"
        >
          <div>
            <label
              htmlFor="auth-phone"
              className="block text-xs font-medium text-slate-700"
            >
              Mobile number <span aria-hidden="true">*</span>
            </label>
            <p id="auth-phone-hint" className="mt-0.5 text-xs text-slate-500">
              Enter 10 digits (e.g. 9800000001) or full E.164 (+919800000001).
            </p>
            <input
              id="auth-phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              enterKeyHint="next"
              aria-describedby="auth-phone-hint"
              value={phoneInput}
              onChange={(e) => {
                setPhoneInput(e.target.value);
                clearError();
              }}
              placeholder="+91 98000 00001"
              required
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tenant-primary)]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className={`w-full rounded-lg px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 ${accentBtnClass}`}
          >
            {submitting ? "Sending code..." : "Send OTP"}
          </button>
        </form>
      ) : (
        <form
          onSubmit={handleVerifySubmit}
          aria-labelledby="member-auth-heading"
          className="mt-3 space-y-3"
        >
          <div>
            <label
              htmlFor="auth-otp"
              className="block text-xs font-medium text-slate-700"
            >
              6-digit verification code <span aria-hidden="true">*</span>
            </label>
            <p id="auth-otp-hint" className="mt-0.5 text-xs text-slate-500">
              Sent to <span className="font-mono">{challenge.phone}</span>
              {challenge.provider === "dev"
                ? " — check your backend dev terminal for [AUTH:DEV_OTP]."
                : " via WhatsApp."}
            </p>
            <input
              id="auth-otp"
              name="otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              enterKeyHint="done"
              pattern="\d{6}"
              maxLength={6}
              aria-describedby="auth-otp-hint"
              value={otpInput}
              onChange={(e) => {
                setOtpInput(e.target.value.replace(/\D/g, "").slice(0, 6));
                clearError();
              }}
              placeholder="123456"
              required
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 font-mono text-lg tracking-[0.35em] text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tenant-primary)]"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={submitting}
              className={`flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 ${accentBtnClass}`}
            >
              {submitting ? "Verifying..." : "Verify & Sign In"}
            </button>
            <button
              type="button"
              onClick={handleResend}
              disabled={submitting}
              className="rounded-lg border border-slate-300 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Resend
            </button>
            <button
              type="button"
              onClick={handleChangePhone}
              disabled={submitting}
              className="rounded-lg border border-slate-300 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Change
            </button>
          </div>
        </form>
      )}
    </div>
  );
}