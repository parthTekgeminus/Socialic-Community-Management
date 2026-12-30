import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { Link, Navigate, useLocation, useSearchParams } from "react-router";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { CodeInput } from "../components/CodeInput";
import { SearchScene } from "../components/SearchScene";
import { SplitScreen } from "../layouts/SplitScreen";
import { useAuthStore } from "../stores/useAuthStore";
import { useTenantStore } from "../stores/useTenantStore";
import { safePath } from "../utils/returnPath";

const SLIDE = { type: "spring", stiffness: 320, damping: 32 } as const;

/** Mobile number first, then the code. New people carry on to /welcome. */
export function SignInPage() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const communityName =
    useTenantStore((s) => s.tenant?.branding.name) ?? "Socialic";
  const wanted =
    safePath((location.state as { from?: unknown } | null)?.from) ??
    safePath(searchParams.get("redirect")) ??
    "/";
  // New people see /welcome anyway, and nobody else needs it.
  const target = wanted === "/welcome" ? "/" : wanted;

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
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  if (user) {
    // Someone without a name has just joined, so ask who they are.
    const isNew = !user.firstName && !user.lastName;
    return (
      <Navigate
        to={isNew ? "/welcome" : target}
        replace
        state={isNew ? { from: target } : undefined}
      />
    );
  }

  const sendCode = async (event: SubmitEvent) => {
    event.preventDefault();
    if (await requestOtp(phone)) {
      setOtp("");
      setWait(30);
    }
  };

  const checkCode = async (event: SubmitEvent) => {
    event.preventDefault();
    await verifyOtp(otp);
  };

  const resend = async () => {
    if (wait > 0 || !challenge) return;
    if (await requestOtp(challenge.phone)) {
      setOtp("");
      setWait(30);
    }
  };

  const problem = error && (
    <motion.p
      role="alert"
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      className="text-sm font-semibold text-danger"
    >
      {error}
    </motion.p>
  );

  return (
    <SplitScreen
      picture={
        <>
          <p className="mx-auto mb-10 hidden max-w-lg text-center font-heading text-4xl leading-tight font-bold text-balance lg:block xl:text-5xl">
            Every member's business, one search away.
          </p>
          <SearchScene />
        </>
      }
    >
      {initializing ? (
        <p className="flex items-center gap-2 text-ink-muted">
          <Spinner label="Checking your session" />
          Checking your session…
        </p>
      ) : (
        <AnimatePresence mode="wait" initial={false}>
          {!challenge ? (
            <motion.form
              key="phone"
              onSubmit={(event) => void sendCode(event)}
              initial={{ opacity: 0, x: -40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40, transition: { duration: 0.15 } }}
              transition={SLIDE}
              className="space-y-6"
            >
              <div>
                <h1 className="text-3xl leading-tight text-ink sm:text-4xl">
                  Sign in or join {communityName}
                </h1>
                <p className="mt-3 text-lg text-ink-muted">
                  Enter your number and we'll send a 6-digit code on WhatsApp.
                  There's no password.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="signin-phone">Mobile number</Label>
                <Input
                  id="signin-phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="98000 00001"
                  required
                  aria-describedby="signin-phone-hint"
                  aria-invalid={error ? true : undefined}
                  value={phone}
                  onChange={(event) => {
                    setPhone(event.target.value);
                    clearError();
                  }}
                  className="h-16 border-2 px-4 text-xl font-semibold tracking-wide"
                />
                <p id="signin-phone-hint" className="text-sm text-ink-muted">
                  Indian numbers can skip +91.
                </p>
                {problem}
              </div>

              <Button
                type="submit"
                disabled={submitting || phone.trim().length < 6}
                className="group h-14 w-full text-lg"
              >
                {submitting ? (
                  <Spinner label="Please wait" />
                ) : (
                  <MessageCircle aria-hidden="true" className="size-5" />
                )}
                {submitting ? "Sending code…" : "Send code"}
                {!submitting && (
                  <ArrowRight
                    aria-hidden="true"
                    className="size-5 transition-transform group-hover:translate-x-1"
                  />
                )}
              </Button>

              <p className="text-ink-muted">
                Looking for a different community?{" "}
                <Link
                  to="/get-started"
                  className="font-semibold text-link hover:underline"
                >
                  Find it or start one
                </Link>
              </p>
            </motion.form>
          ) : (
            <motion.form
              key="code"
              onSubmit={(event) => void checkCode(event)}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 40, transition: { duration: 0.15 } }}
              transition={SLIDE}
              onAnimationStart={() => codeRef.current?.focus()}
              className="space-y-6"
            >
              <div>
                <h1 className="text-3xl leading-tight text-ink sm:text-4xl">
                  Enter your code
                </h1>
                <p className="mt-3 text-lg text-ink-muted">
                  {challenge.provider === "dev"
                    ? "Test mode: no WhatsApp message is sent. Use your test code for "
                    : "We sent it on WhatsApp to "}
                  <strong className="whitespace-nowrap text-ink">
                    {challenge.phone}
                  </strong>
                  . It works for 5 minutes.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="signin-otp">6-digit code</Label>
                <CodeInput
                  ref={codeRef}
                  id="signin-otp"
                  value={otp}
                  invalid={Boolean(error)}
                  onChange={(code) => {
                    setOtp(code);
                    clearError();
                  }}
                />
                {problem}
              </div>

              <Button
                type="submit"
                disabled={submitting || otp.length !== 6}
                className="h-14 w-full text-lg"
              >
                {submitting && <Spinner label="Please wait" />}
                {submitting ? "Checking…" : "Verify and sign in"}
              </Button>

              <div className="flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={resetChallenge}
                  className="flex items-center gap-1.5 font-semibold text-ink-muted hover:text-ink"
                >
                  <ArrowLeft aria-hidden="true" className="size-4" /> Change
                  number
                </button>
                <button
                  type="button"
                  onClick={() => void resend()}
                  disabled={wait > 0 || submitting}
                  className="font-semibold text-link tabular-nums disabled:text-ink-muted"
                >
                  {wait > 0 ? `Resend in ${wait}s` : "Resend code"}
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      )}
    </SplitScreen>
  );
}
