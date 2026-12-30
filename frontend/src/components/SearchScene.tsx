import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { useShowcaseCards } from "../hooks/useShowcaseCards";
import { BusinessCard } from "./BusinessCard";
import { PauseButton } from "./motion/PauseButton";

/** Three cards held like a hand of cards. */
const HAND = [
  { x: "-32%", y: "2%", rotate: -9 },
  { x: "0%", y: "-4%", rotate: 1 },
  { x: "32%", y: "4%", rotate: 10 },
];

/** The other two move apart, so they still show behind the one that's found. */
function asideFrom(found: number, index: number) {
  const isLeft = index === (found + 1) % 3;
  return isLeft
    ? { x: "-52%", y: "10%", rotate: -12, scale: 0.88 }
    : { x: "52%", y: "10%", rotate: 12, scale: 0.88 };
}

/** Types each search in turn, then waits before the next one. */
function useTyping(searches: string[], running: boolean) {
  const [at, setAt] = useState({ card: 0, letters: 0 });
  const search = searches[at.card];
  const finished = !running || at.letters >= search.length;

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(
      () =>
        setAt(({ card, letters }) =>
          finished
            ? { card: (card + 1) % searches.length, letters: 0 }
            : { card, letters: letters + 1 },
        ),
      finished ? 2800 : 55,
    );
    return () => clearTimeout(timer);
  }, [running, finished, at, searches.length]);

  return {
    text: finished ? search : search.slice(0, at.letters),
    found: finished ? at.card : null,
  };
}

/** Shows what Socialic does: ask for something, and the right card comes up. */
export function SearchScene({ className }: { className?: string }) {
  const { cards, caption, isLoading } = useShowcaseCards();
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const { text, found } = useTyping(
    cards.map((card) => card.search),
    !reduced && !paused && !isLoading,
  );

  return (
    <figure className={className}>
      <div aria-hidden="true">
        <p className="mx-auto flex h-12 max-w-md items-center gap-3 rounded-btn bg-surface px-4 text-base text-ink shadow-card sm:h-14 sm:text-lg">
          <Search className="size-5 shrink-0 text-ink-muted" />
          <span className="truncate">{text}</span>
          {!reduced && (
            <span
              className={cn(
                "-ml-2.5 h-6 w-0.5 shrink-0 bg-link",
                found !== null && "animate-pulse",
              )}
            />
          )}
        </p>

        <div className="relative mx-auto mt-8 aspect-5/3 w-48 max-w-72 sm:mt-10 sm:w-[54%]">
          {!isLoading &&
            cards.map((card, index) => {
              const isFound = found === index;
              return (
                <motion.div
                  key={card.name}
                  initial={{ x: "0%", y: "140%", rotate: 0, opacity: 0 }}
                  animate={
                    found === null
                      ? { ...HAND[index], scale: 1, opacity: 1 }
                      : isFound
                        ? { x: "0%", y: "-4%", rotate: 0, scale: 1.1, opacity: 1 }
                        : { ...asideFrom(found, index), opacity: 1 }
                  }
                  transition={{ type: "spring", stiffness: 170, damping: 20 }}
                  style={{ zIndex: isFound ? 10 : index }}
                  className="absolute inset-0"
                >
                  <BusinessCard
                    name={card.name}
                    category={card.category}
                    verified={card.verified}
                  />
                </motion.div>
              );
            })}
        </div>
      </div>
      <figcaption className="mt-6 flex items-center justify-center gap-3 text-sm">
        {isLoading ? "\u00A0" : caption}
        {!reduced && (
          <PauseButton
            paused={paused}
            onToggle={() => setPaused((current) => !current)}
          />
        )}
      </figcaption>
    </figure>
  );
}
