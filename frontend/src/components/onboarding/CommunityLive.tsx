import { ArrowRight, MessageCircle } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { CommunitySignupResponse } from "../../services/platformApi";

/** Shown once the community exists. */
export function CommunityLive({ result }: { result: CommunitySignupResponse }) {
  const { name } = result.community.branding;
  const { origin, host } = new URL(result.redirectUrl);
  const invite = `Join ${name} on Socialic, our business network:\n${origin}`;

  return (
    <section className="mx-auto max-w-2xl rounded-card bg-primary p-6 text-on-primary sm:p-10">
      <h1 className="text-3xl sm:text-4xl">{name} is live</h1>
      <p className="mt-3 text-lg break-words">
        Its address is <strong>{host}</strong>
      </p>
      <p className="mt-6">
        You're the admin. Open it and sign in with {result.admin.phone}. We'll
        send one more code, because each community has its own sign-in.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <a
          href={result.redirectUrl}
          className={cn(
            buttonVariants({ variant: "outline", size: "lg" }),
            "h-12 text-base",
          )}
        >
          Open and sign in <ArrowRight aria-hidden="true" />
        </a>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(invite)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-12 items-center gap-2 rounded-btn border border-current px-6 font-semibold hover:underline"
        >
          <MessageCircle aria-hidden="true" className="size-5" /> Invite on
          WhatsApp
        </a>
      </div>
    </section>
  );
}