import { Link } from "react-router";
import { motion } from "framer-motion";
import { MessageCircle } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CardStack } from "../components/CardStack";
import { CategoryTiles } from "../components/CategoryTiles";
import { Reveal, RevealItem } from "../components/motion/Reveal";
import { SearchScene } from "../components/SearchScene";
import { TradePattern } from "../components/TradePattern";
import { useTenantStore } from "../stores/useTenantStore";

const STEPS = [
  {
    title: "Sign in with WhatsApp",
    text: "Enter your mobile number and the code we send. There's no password.",
  },
  {
    title: "Make your business card",
    text: "Say what you sell, where you are and how to reach you.",
  },
  {
    title: "Get found",
    text: "Members find you by asking for what they need. Share your card's link anywhere.",
  },
];

/** The public front page, for people who aren't signed in. */
export function LandingPage() {
  const communityName =
    useTenantStore((s) => s.tenant?.branding.name) ?? "Socialic";

  return (
    <div className="mx-auto max-w-7xl space-y-20 px-4 py-10 sm:px-6 lg:py-16">
      <section className="grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <h1 className="text-4xl leading-[1.08] text-ink sm:text-6xl">
            Do business with people your community already trusts.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-ink-muted">
            {communityName} members use Socialic to find suppliers, win
            customers and keep every business contact in one place.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/sign-in"
              className={cn(buttonVariants(), "h-14 px-6 text-lg")}
            >
              <MessageCircle aria-hidden="true" /> Sign in with WhatsApp
            </Link>
            <Link
              to="/get-started?step=kind"
              className={cn(
                buttonVariants({ variant: "outline" }),
                "h-14 px-6 text-lg",
              )}
            >
              Start your own community
            </Link>
          </div>
        </div>
        <CardStack className="mx-auto w-full max-w-lg text-ink" />
      </section>

      <Reveal className="relative isolate grid items-center gap-10 overflow-hidden rounded-3xl bg-primary p-6 text-on-primary sm:p-12 lg:grid-cols-2">
        <TradePattern />
        <div>
          <h2 className="text-3xl sm:text-5xl">Just say what you need</h2>
          <p className="mt-4 max-w-md text-lg">
            Ask the way you'd ask a friend. Answers come only from businesses
            listed in this community.
          </p>
        </div>
        <SearchScene />
      </Reveal>

      <CategoryTiles title="Find members by trade" />

      <section>
        <h2 className="text-3xl text-ink">How to join</h2>
        <ol className="mt-6 grid gap-8 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <RevealItem key={step.title} index={index}>
              <motion.span
                aria-hidden="true"
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: index * 0.25 }}
                className="block h-0.5 origin-left bg-ink"
              />
              <h3 className="mt-4 text-xl text-ink">
                {index + 1}. {step.title}
              </h3>
              <p className="mt-2 text-ink-muted">{step.text}</p>
            </RevealItem>
          ))}
        </ol>
      </section>
    </div>
  );
}
