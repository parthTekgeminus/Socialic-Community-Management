import { useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowRight, MessageCircle } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { CommunitySignupResponse } from "../../services/platformApi";
import { resolveTheme } from "../../theme/resolveTheme";
import { Tilt } from "../motion/Tilt";
import { TradePattern } from "../TradePattern";
import { CommunityPreview } from "./CommunityPreview";

/** One burst from each side, in the new community's own colours. */
function useConfetti(themeId?: string) {
  useEffect(() => {
    let left = false;
    const { vars } = resolveTheme(null, themeId);
    void import("canvas-confetti").then(({ default: confetti }) => {
      if (left) return;
      for (const side of [0, 1]) {
        void confetti({
          particleCount: 90,
          angle: side === 0 ? 60 : 120,
          spread: 70,
          startVelocity: 55,
          origin: { x: side, y: 0.75 },
          colors: [vars["--c-primary"], vars["--c-accent"], "#F2A93B"],
          disableForReducedMotion: true,
        });
      }
    });
    return () => {
      left = true;
    };
  }, [themeId]);
}

/** Shown once the community exists. */
export function CommunityLive({ result }: { result: CommunitySignupResponse }) {
  const { slug, branding } = result.community;
  const { name } = branding;
  const { origin, host } = new URL(result.redirectUrl);
  const invite = `Join ${name} on Socialic, our business network:\n${origin}`;
  useConfetti(branding.themeId);

  return (
    <section className="relative isolate grid items-center gap-10 overflow-hidden rounded-3xl bg-primary p-6 text-on-primary sm:p-12 lg:grid-cols-[1.2fr_1fr]">
      <TradePattern />
      <div className="min-w-0">
        <h1 className="text-4xl leading-tight break-words sm:text-6xl">
          {name} is live
        </h1>
        <p className="mt-4 text-xl break-words">
          Its address is <strong>{host}</strong>
        </p>
        <p className="mt-6 max-w-prose">
          You're the admin. Open it and sign in with {result.admin.phone}. We'll
          send one more code, because each community has its own sign-in.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a
            href={result.redirectUrl}
            className={cn(
              buttonVariants({ variant: "outline" }),
              "h-14 px-6 text-lg",
            )}
          >
            Open and sign in <ArrowRight aria-hidden="true" />
          </a>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(invite)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-14 items-center gap-2 rounded-btn border border-current px-6 text-lg font-semibold hover:underline"
          >
            <MessageCircle aria-hidden="true" className="size-5" /> Invite on
            WhatsApp
          </a>
        </div>
      </div>
      <motion.div
        initial={{ opacity: 0, y: 80, rotate: 8 }}
        animate={{ opacity: 1, y: 0, rotate: 2 }}
        transition={{ type: "spring", stiffness: 120, damping: 14 }}
        className="mx-auto w-full max-w-sm"
      >
        <Tilt>
          <CommunityPreview
            draft={{
              name,
              slug,
              tagline: branding.tagline ?? "",
              themeId: branding.themeId ?? "",
            }}
            caption={null}
          />
        </Tilt>
      </motion.div>
    </section>
  );
}
