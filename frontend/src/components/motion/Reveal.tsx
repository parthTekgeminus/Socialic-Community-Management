import { motion, type HTMLMotionProps } from "framer-motion";

const HIDDEN = { opacity: 0, y: 20 };
const SHOWN = { opacity: 1, y: 0 };
const ONCE = { once: true, margin: "0px 0px -40px" } as const;

/** A section that settles into place the first time it's scrolled to. */
export function Reveal(props: HTMLMotionProps<"section">) {
  return (
    <motion.section
      initial={HIDDEN}
      whileInView={SHOWN}
      viewport={ONCE}
      transition={{ type: "spring", stiffness: 220, damping: 28 }}
      {...props}
    />
  );
}

/** A list item. Neighbours follow each other, up to a short limit. */
export function RevealItem({
  index,
  ...props
}: HTMLMotionProps<"li"> & { index: number }) {
  return (
    <motion.li
      initial={HIDDEN}
      whileInView={SHOWN}
      viewport={ONCE}
      transition={{
        type: "spring",
        stiffness: 260,
        damping: 28,
        delay: Math.min(index % 12, 8) * 0.05,
      }}
      {...props}
    />
  );
}
