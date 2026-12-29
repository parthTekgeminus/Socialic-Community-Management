import { Link } from "react-router";
import { MessageCircle, Search } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CardStack } from "../components/CardStack";
import { CategoryTiles } from "../components/CategoryTiles";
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
              className={cn(buttonVariants({ size: "lg" }), "h-12 text-base")}
            >
              <MessageCircle aria-hidden="true" /> Sign in with WhatsApp
            </Link>
            <Link
              to="/get-started?step=kind"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-12 text-base",
              )}
            >
              Start your own community
            </Link>
          </div>
        </div>
        <CardStack className="mx-auto w-full max-w-lg text-ink" />
      </section>

      <section className="grid items-center gap-8 rounded-card bg-primary p-6 text-on-primary sm:p-10 lg:grid-cols-2">
        <div>
          <h2 className="text-3xl sm:text-4xl">Just say what you need</h2>
          <p className="mt-3 max-w-md text-lg">
            Ask the way you'd ask a friend. Answers come only from businesses
            listed in this community.
          </p>
        </div>
        <ul className="space-y-3">
          {[
            "Who makes wooden boxes in Pune?",
            "Someone to handle GST filing",
            "Cold storage transport to Mumbai",
          ].map((example) => (
            <li
              key={example}
              className="flex items-center gap-3 rounded-btn bg-surface px-4 py-3 text-ink"
            >
              <Search
                aria-hidden="true"
                className="size-5 shrink-0 text-ink-muted"
              />
              {example}
            </li>
          ))}
        </ul>
      </section>

      <CategoryTiles title="Find members by trade" />

      <section>
        <h2 className="text-3xl text-ink">How to join</h2>
        <ol className="mt-6 grid gap-8 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="border-t-2 border-ink pt-4">
              <h3 className="text-xl text-ink">
                {index + 1}. {step.title}
              </h3>
              <p className="mt-2 text-ink-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}