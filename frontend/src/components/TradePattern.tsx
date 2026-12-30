import { useId } from "react";
import { cn } from "@/lib/utils";
import { categoryStyle } from "@/theme/categoryStyle";

const TILES = [
  "Packaging",
  "Textiles",
  "Financial",
  "Logistics",
  "Manufacturing",
  "Food",
  "Construction",
  "Healthcare",
  "Renewable",
].map((trade) => categoryStyle(trade).motif);

/** The trade patterns from the business cards, as one quiet background. */
export function TradePattern({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-7",
        className,
      )}
    >
      <defs>
        <pattern
          id={id}
          width="168"
          height="168"
          patternUnits="userSpaceOnUse"
        >
          {TILES.map((motif, index) => (
            <path
              key={motif}
              d={motif}
              transform={`translate(${(index % 3) * 56 + 8} ${Math.floor(index / 3) * 56 + 8})`}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            />
          ))}
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
