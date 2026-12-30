import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useShowcaseCards } from "../hooks/useShowcaseCards";
import { BusinessCard } from "./BusinessCard";

const PLACES = [
  { className: "top-0 left-0", rotate: -3 },
  { className: "top-[33%] right-0 sm:top-[31%]", rotate: 2 },
  { className: "top-[66%] left-[3%] sm:top-[64%]", rotate: -1 },
];

/** Visiting cards dealt onto a table. Real listings when guests may see them. */
export function CardStack({ className }: { className?: string }) {
  const { cards, caption, isLoading } = useShowcaseCards();

  return (
    <figure className={className}>
      <div className="relative aspect-10/12 sm:aspect-square">
        {!isLoading &&
          cards.map((card, index) => {
            const { rotate, className: place } = PLACES[index];
            return (
              <motion.div
                key={card.name}
                initial={{ opacity: 0, y: -90, rotate: rotate * 7 }}
                animate={{ opacity: 1, y: 0, rotate }}
                whileHover={{ rotate: 0, scale: 1.04, zIndex: 10 }}
                transition={{
                  type: "spring",
                  stiffness: 190,
                  damping: 19,
                  delay: index * 0.13,
                }}
                className={cn("absolute w-[68%] sm:w-[57%]", place)}
              >
                <BusinessCard
                  name={card.name}
                  category={card.category}
                  verified={card.verified}
                  to={card.to}
                />
              </motion.div>
            );
          })}
      </div>
      <figcaption className="mt-3 text-center text-sm opacity-80">
        {isLoading ? "\u00A0" : caption}
      </figcaption>
    </figure>
  );
}
