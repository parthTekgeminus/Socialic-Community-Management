import { useId } from "react";
import { Link } from "react-router";
import { BadgeCheck, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { categoryStyle } from "@/theme/categoryStyle";

interface BusinessCardProps {
  name: string;
  category: string;
  tagline?: string;
  city?: string;
  verified?: boolean;
  unclaimed?: boolean;
  /** When set, the whole card links to this page. */
  to?: string;
  /** Use "h1" when the card is the title of the page. */
  heading?: "h1" | "h3";
  className?: string;
}

/** The Socialic signature: every business is a visiting card. */
export function BusinessCard({
  name,
  category,
  tagline,
  city,
  verified,
  unclaimed,
  to,
  heading: Heading = "h3",
  className,
}: BusinessCardProps) {
  const patternId = useId();
  const style = categoryStyle(category);

  return (
    <div
      className={cn(
        "group/card @container relative isolate flex aspect-5/3 flex-col overflow-hidden rounded-card p-4 shadow-card",
        to && "transition-transform duration-300 hover:-translate-y-1.5",
        className,
      )}
      style={{ backgroundColor: style.fill, color: style.text }}
    >
      <svg
        aria-hidden="true"
        className="absolute inset-y-0 right-0 -z-10 h-full w-2/5 opacity-40 transition-transform duration-500 ease-out group-hover/card:scale-125 mask-[linear-gradient(to_right,transparent_12%,black_75%)]"
      >
        <defs>
          <pattern
            id={patternId}
            width="40"
            height="40"
            patternUnits="userSpaceOnUse"
          >
            <path
              d={style.motif}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>

      <p className="flex items-center gap-1.5 text-sm font-semibold">
        {category}
        {verified && <BadgeCheck aria-label="Verified" className="size-4" />}
        {unclaimed && (
          <span className="ml-auto rounded-full bg-white px-2 py-0.5 text-xs text-black">
            Unclaimed
          </span>
        )}
      </p>
      <Heading className="mt-auto line-clamp-2 max-w-[85%] text-[clamp(1.25rem,7.4cqi,2.6rem)] leading-[1.15]">
        {to ? (
          <Link
            to={to}
            className="outline-none after:absolute after:inset-0 after:rounded-card focus-visible:after:outline-3 focus-visible:after:-outline-offset-6 focus-visible:after:outline-current"
          >
            {name}
          </Link>
        ) : (
          name
        )}
      </Heading>
      {tagline && (
        <p className="mt-1.5 line-clamp-1 max-w-[85%] text-sm">{tagline}</p>
      )}
      {city && (
        <p className="mt-1 flex items-center gap-1 text-sm font-semibold">
          <MapPin aria-hidden="true" className="size-3.5" /> {city}
        </p>
      )}
    </div>
  );
}
