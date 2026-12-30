import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { BRAND } from "../brand";
import { CommunityLive } from "../components/onboarding/CommunityLive";
import { CreateCommunity } from "../components/onboarding/CreateCommunity";
import { JoinCommunity } from "../components/onboarding/JoinCommunity";
import { PreviewCycle } from "../components/onboarding/PreviewCycle";
import { TradePattern } from "../components/TradePattern";
import type { CommunitySignupResponse } from "../services/platformApi";

/** Join a community, or start one. Also shown when an address has no community. */
export function GetStartedPage({
  standalone = false,
}: {
  standalone?: boolean;
}) {
  const [params] = useSearchParams();
  const [created, setCreated] = useState<CommunitySignupResponse | null>(null);

  const brand = standalone && (
    <p className="mb-10 font-heading text-2xl font-bold">{BRAND.name}</p>
  );

  if (created || params.has("step")) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 text-ink sm:px-6 lg:py-16">
        {brand}
        {created ? (
          <CommunityLive result={created} />
        ) : (
          <CreateCommunity onCreated={setCreated} />
        )}
      </div>
    );
  }

  return (
    <>
      <section className="relative isolate overflow-hidden bg-primary text-on-primary">
        <TradePattern />
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
          {brand}
          <div className="grid items-center gap-12 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <h1 className="text-4xl leading-[1.08] sm:text-6xl">
                Join a community, or start your own
              </h1>
              <p className="mt-6 max-w-xl text-xl">
                Give your group one place to find, trust and buy from each
                other. You'll need a name and your WhatsApp number.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
                <Link
                  to="?step=kind"
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "group h-14 px-6 text-lg",
                  )}
                >
                  Start a community
                  <ArrowRight
                    aria-hidden="true"
                    className="transition-transform group-hover:translate-x-1"
                  />
                </Link>
                <a href="#communities" className="font-semibold underline">
                  See all communities
                </a>
              </div>
            </div>
            <div className="mx-auto w-full max-w-sm">
              <PreviewCycle />
            </div>
          </div>
        </div>
      </section>

      <section
        id="communities"
        className="mx-auto max-w-7xl scroll-mt-16 px-4 py-12 sm:px-6 lg:py-16"
      >
        <h2 className="mb-6 text-3xl text-ink">Communities on {BRAND.name}</h2>
        <JoinCommunity />
      </section>
    </>
  );
}
