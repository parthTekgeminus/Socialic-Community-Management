import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { Link, Navigate, useLocation, useSearchParams } from "react-router";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  KeyRound,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import { BRAND } from "../brand";
import { CommunityLogo } from "../components/CommunityLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { useAuthStore } from "../stores/useAuthStore";

export function SignInPage() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const from = (location.state as { from?: string } | null)?.from;
  const redirectParam = searchParams.get("redirect");
  const target =
    from?.startsWith("/") && !from.startsWith("//")
      ? from
      : redirectParam?.startsWith("/") && !redirectParam.startsWith("//")
        ? redirectParam
        : "/businesses";

  const {
    user,
    challenge,
    initializing,
    submitting,
    error,
    requestOtp,
    verifyOtp,
    resetChallenge,
    clearError,
  } = useAuthStore();

  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [wait, setWait] = useState(0);
  const otpRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  if (user) {
    return <Navigate to={target} replace />;
  }

  const onPhone = async (e: SubmitEvent) => {
    e.preventDefault();
    if (await requestOtp(phone)) {
      setOtp("");
      setWait(30);
      setTimeout(() => otpRef.current?.focus(), 50);
    }
  };

  const onCode = async (e: SubmitEvent) => {
    e.preventDefault();
    await verifyOtp(otp);
  };

  const resend = async () => {
    if (wait > 0 || !challenge) return;
    if (await requestOtp(challenge.phone)) setWait(30);
  };

  return (
    <div className="relative grid min-h-[calc(100dvh-8rem)] overflow-hidden lg:grid-cols-2">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-brand-gradient p-12 text-on-primary lg:flex">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-grid-faint opacity-40"
        />
        <CommunityLogo size={44} />
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="relative"
        >
          <h1 className="max-w-md text-4xl leading-tight">
            Welcome to {BRAND.name}
          </h1>
          <p className="mt-4 max-w-md text-lg opacity-90">{BRAND.tagline}</p>
        </motion.div>
        <p className="relative flex items-center gap-2 text-sm opacity-85">
          <ShieldCheck aria-hidden="true" className="size-4" /> Your number is
          only used to sign you in.
        </p>
      </aside>

      <section className="flex items-center justify-center px-4 py-12 sm:px-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45 }}
          className="w-full max-w-md rounded-card border border-line bg-surface p-8 shadow-card"
        >
          {initializing ? (
            <p className="flex items-center gap-2 py-8 text-ink-muted">
              <Spinner label="Checking your session" />
              Checking your session…
            </p>
          ) : (
            <AnimatePresence mode="wait">
              {!challenge ? (
                <motion.form
                  key="phone"
                  onSubmit={(e) => void onPhone(e)}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 16 }}
                >
                  <span className="grid size-14 place-items-center rounded-2xl bg-success-soft text-success">
                    <MessageCircle aria-hidden="true" className="size-7" />
                  </span>
                  <h2 className="mt-5 text-2xl text-ink">
                    Sign in with WhatsApp
                  </h2>
                  <p className="mt-2 text-ink-muted">
                    Enter your mobile number. We'll send a 6-digit code to your
                    WhatsApp. New members get an account automatically.
                  </p>
                  <div className="mt-6 space-y-1.5">
                    <Label htmlFor="signin-phone">
                      Mobile number{" "}
                      <span aria-hidden="true" className="text-danger">
                        *
                      </span>
                    </Label>
                    <p className="text-xs text-ink-muted">
                      Indian numbers can skip +91.
                    </p>
                    <Input
                      id="signin-phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="98000 00001"
                      required
                      aria-invalid={error ? true : undefined}
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        clearError();
                      }}
                    />
                    {error && (
                      <p role="alert" className="text-xs text-danger">
                        {error}
                      </p>
                    )}
                  </div>
                  <div className="mt-6">
                    <Button
                      type="submit"
                      className="w-full"
                      size="lg"
                      disabled={submitting || phone.trim().length < 6}
                    >
                      {submitting ? (
                        <>
                          <Spinner label="Sending code" />
                          Sending code…
                        </>
                      ) : (
                        <>
                          Send code <ArrowRight aria-hidden="true" />
                        </>
                      )}
                    </Button>
                  </div>
                  <p className="mt-5 border-t border-line pt-4 text-center text-xs text-ink-muted">
                    Want to start a community or join a different one?{" "}
                    <Link
                      to="/get-started"
                      className="font-semibold text-link hover:underline"
                    >
                      Get started
                    </Link>
                  </p>
                </motion.form>
              ) : (
                <motion.form
                  key="code"
                  onSubmit={(e) => void onCode(e)}
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -16 }}
                >
                  <span className="grid size-14 place-items-center rounded-2xl bg-primary-soft text-link">
                    <KeyRound aria-hidden="true" className="size-7" />
                  </span>
                  <h2 className="mt-5 text-2xl text-ink">Enter your code</h2>
                  <p className="mt-2 text-ink-muted">
                    {challenge.provider === "dev" ? (
                      <>
                        OTP has been successfully sent to {" "}
                        <span className="font-semibold text-ink">
                          {challenge.phone}
                        </span>
                      </>
                    ) : (
                      <>
                        We sent a 6-digit code on WhatsApp to{" "}
                        <span className="font-semibold text-ink">
                          {challenge.phone}
                        </span>
                        . It is valid for 5 minutes.
                      </>
                    )}
                  </p>
                  <div className="mt-6 space-y-1.5">
                    <Label htmlFor="signin-otp">
                      6-digit code{" "}
                      <span aria-hidden="true" className="text-danger">
                        *
                      </span>
                    </Label>
                    <Input
                      id="signin-otp"
                      ref={otpRef}
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      required
                      aria-invalid={error ? true : undefined}
                      value={otp}
                      className="h-12 text-center text-2xl tracking-[0.5em]"
                      onChange={(e) => {
                        setOtp(e.target.value.replace(/\D/g, "").slice(0, 6));
                        clearError();
                      }}
                    />
                    {error && (
                      <p role="alert" className="text-xs text-danger">
                        {error}
                      </p>
                    )}
                  </div>
                  <div className="mt-6 space-y-3">
                    <Button
                      type="submit"
                      className="w-full"
                      size="lg"
                      disabled={submitting || otp.length !== 6}
                    >
                      {submitting && <Spinner label="Checking" />}
                      {submitting ? "Checking…" : "Verify and sign in"}
                    </Button>
                    <div className="flex items-center justify-between text-sm">
                      <button
                        type="button"
                        onClick={resetChallenge}
                        className="flex items-center gap-1 font-semibold text-ink-muted hover:text-ink"
                      >
                        <ArrowLeft aria-hidden="true" className="size-4" />{" "}
                        Change number
                      </button>
                      <button
                        type="button"
                        onClick={() => void resend()}
                        disabled={wait > 0 || submitting}
                        className="font-semibold text-link disabled:text-ink-muted"
                      >
                        {wait > 0 ? `Resend in ${wait}s` : "Resend code"}
                      </button>
                    </div>
                  </div>
                  <p className="mt-5 border-t border-line pt-4 text-center text-xs text-ink-muted">
                    Want to start a community or join a different one?{" "}
                    <Link
                      to="/get-started"
                      className="font-semibold text-link hover:underline"
                    >
                      Get started
                    </Link>
                  </p>
                </motion.form>
              )}
            </AnimatePresence>
          )}
        </motion.div>
      </section>
    </div>
  );
}
