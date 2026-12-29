import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { BRAND } from "../brand";
import { CommunityLive } from "../components/onboarding/CommunityLive";
import { CreateCommunity } from "../components/onboarding/CreateCommunity";
import { JoinCommunity } from "../components/onboarding/JoinCommunity";
import type { CommunitySignupResponse } from "../services/platformApi";

/** Join a community, or start one. Also shown when an address has no community. */
export function GetStartedPage({
  standalone = false,
}: {
  standalone?: boolean;
}) {
  const [params] = useSearchParams();
  const [created, setCreated] = useState<CommunitySignupResponse | null>(null);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-16">
      {standalone && (
        <p className="mb-10 font-heading text-2xl font-bold text-ink">
          {BRAND.name}
        </p>
      )}

      {created ? (
        <CommunityLive result={created} />
      ) : params.has("step") ? (
        <CreateCommunity onCreated={setCreated} />
      ) : (
        <>
          <h1 className="max-w-3xl text-4xl leading-[1.08] text-ink sm:text-5xl">
            Join a community, or start your own
          </h1>
          <div className="mt-10 grid items-start gap-10 lg:grid-cols-2">
            <section>
              <h2 className="mb-4 text-2xl text-ink">
                Communities on {BRAND.name}
              </h2>
              <JoinCommunity />
            </section>
            <section className="rounded-card bg-primary p-6 text-on-primary sm:p-10">
              <h2 className="text-3xl">Start your own</h2>
              <p className="mt-3 text-lg">
                Give your group one place to find, trust and buy from each
                other. You'll need a name and your WhatsApp number.
              </p>
              <Link
                to="?step=kind"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "mt-6 h-12 text-base",
                )}
              >
                Start a community <ArrowRight aria-hidden="true" />
              </Link>
            </section>
          </div>
        </>
      )}
    </div>
  );
}