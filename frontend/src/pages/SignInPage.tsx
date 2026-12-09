import { useState, type FormEvent } from "react";
import { Navigate, useLocation } from "react-router";
import { CommunityLogo } from "../components/CommunityLogo";
import { Alert } from "../components/ui/Alert";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Spinner } from "../components/ui/Spinner";
import { TextField } from "../components/ui/TextField";
import { useAuthStore } from "../stores/useAuthStore";
import { useTenantStore } from "../stores/useTenantStore";

export function SignInPage() {
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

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

  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");

  const name = tenant?.branding.name ?? "Socialic";

  if (user) return <Navigate to={from ?? "/dashboard"} replace />;

  const onRequest = (event: FormEvent) => {
    event.preventDefault();
    void requestOtp(phone);
  };

  const onVerify = (event: FormEvent) => {
    event.preventDefault();
    void verifyOtp(otp);
  };

  const changePhone = () => {
    setOtp("");
    resetChallenge();
  };

  const resend = () => {
    if (!challenge) return;
    setOtp("");
    void requestOtp(challenge.phone);
  };

  return (
    <div className="grid min-h-[calc(100dvh-8rem)] lg:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-ink p-12 text-page lg:flex">
        <CommunityLogo size={44} />
        <div>
          <h1 className="max-w-md text-4xl leading-tight">
            Welcome to {name}
          </h1>
          <p className="mt-4 max-w-md text-lg opacity-85">
            {tenant?.branding.tagline ??
              "Your community's directory, contacts and group buys in one place."}
          </p>
        </div>
        <p className="text-sm opacity-70">
          Your number is only used to sign you in.
        </p>
      </aside>

      <section className="flex items-center justify-center px-4 py-12 sm:px-6">
        <Card className="w-full max-w-md p-6 sm:p-8">
          <h2 id="sign-in-heading" className="text-2xl text-ink">
            {challenge ? "Enter your code" : "Sign in"}
          </h2>

          {initializing ? (
            <p className="mt-6 flex items-center gap-2 text-ink-muted">
              <Spinner label="Checking your session" />
              Checking your session…
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              {error && <Alert tone="error">{error}</Alert>}

              {!challenge ? (
                <form
                  onSubmit={onRequest}
                  aria-labelledby="sign-in-heading"
                  className="space-y-4"
                >
                  <TextField
                    label="Mobile number"
                    hint="10 digits, or with country code like +919800000001."
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    enterKeyHint="next"
                    placeholder="98000 00001"
                    required
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      clearError();
                    }}
                  />
                  <Button type="submit" fullWidth size="lg" loading={submitting}>
                    {submitting ? "Sending code" : "Send code"}
                  </Button>
                </form>
              ) : (
                <form
                  onSubmit={onVerify}
                  aria-labelledby="sign-in-heading"
                  className="space-y-4"
                >
                  <TextField
                    label="6-digit code"
                    hint={
                      challenge.provider === "dev"
                        ? `Sent to ${challenge.phone}. In development, find it in the backend terminal (AUTH:DEV_OTP).`
                        : `Sent to ${challenge.phone} on WhatsApp.`
                    }
                    name="otp"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    enterKeyHint="done"
                    pattern="\d{6}"
                    maxLength={6}
                    placeholder="123456"
                    required
                    autoFocus
                    className="font-mono text-lg tracking-[0.35em]"
                    value={otp}
                    onChange={(e) => {
                      setOtp(e.target.value.replace(/\D/g, "").slice(0, 6));
                      clearError();
                    }}
                  />
                  <Button type="submit" fullWidth size="lg" loading={submitting}>
                    {submitting ? "Verifying" : "Verify and sign in"}
                  </Button>
                  <div className="flex justify-between">
                    <Button variant="ghost" size="sm" onClick={resend} disabled={submitting}>
                      Resend code
                    </Button>
                    <Button variant="ghost" size="sm" onClick={changePhone} disabled={submitting}>
                      Use a different number
                    </Button>
                  </div>
                </form>
              )}
            </div>
          )}
        </Card>
      </section>
    </div>
  );
}
