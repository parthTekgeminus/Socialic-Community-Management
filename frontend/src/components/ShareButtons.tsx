import { useState } from "react";
import { Check, Copy, MessageCircle } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Send a business's link on WhatsApp, or copy it. */
export function ShareButtons({
  businessId,
  name,
  primary = false,
}: {
  businessId: string;
  name: string;
  /** Makes WhatsApp the main button on the page. */
  primary?: boolean;
}) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">(
    "idle",
  );
  const url = `${window.location.origin}/businesses/${encodeURIComponent(businessId)}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <a
          href={`https://wa.me/?text=${encodeURIComponent(`${name}\n${url}`)}`}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            buttonVariants({
              variant: primary ? "default" : "outline",
              size: "lg",
            }),
            "flex-1 px-4",
          )}
        >
          <MessageCircle aria-hidden="true" /> Share on WhatsApp
        </a>
        <Button
          variant="outline"
          size="lg"
          onClick={() => void copy()}
          className="flex-1 px-4"
        >
          {copyState === "copied" ? (
            <Check aria-hidden="true" />
          ) : (
            <Copy aria-hidden="true" />
          )}
          {copyState === "copied" ? "Copied" : "Copy link"}
        </Button>
      </div>
      {copyState === "failed" && (
        <p role="alert" className="mt-2 text-sm break-all text-danger">
          Couldn't copy it. The link is {url}
        </p>
      )}
    </div>
  );
}