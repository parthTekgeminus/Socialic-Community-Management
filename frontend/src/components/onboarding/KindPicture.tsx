import { motion } from "framer-motion";
import type { CommunityKind } from "../../types/tenant";

const CENTRE = { x: 60, y: 40 };
const PEOPLE = [
  { x: 18, y: 16 },
  { x: 102, y: 16 },
  { x: 112, y: 58 },
  { x: 60, y: 72 },
  { x: 8, y: 58 },
];

/** Everyone linked to everyone, or everyone linked to you. */
export function KindPicture({ kind }: { kind: CommunityKind }) {
  const isGroup = kind === "organization";
  const lines = isGroup
    ? PEOPLE.map((from, i) => [from, PEOPLE[(i + 1) % PEOPLE.length]])
    : PEOPLE.map((from) => [CENTRE, from]);

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 80"
      className="h-28 text-link transition-transform duration-300 group-hover:scale-105"
    >
      {lines.map(([from, to], index) => (
        <motion.line
          key={index}
          x1={from.x}
          y1={from.y}
          x2={to.x}
          y2={to.y}
          stroke="currentColor"
          strokeWidth="2"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.5, delay: 0.25 + index * 0.08 }}
        />
      ))}
      {PEOPLE.map((person, index) => (
        <motion.circle
          key={index}
          cx={person.x}
          cy={person.y}
          r="7"
          fill={isGroup ? "currentColor" : "var(--c-surface)"}
          stroke="currentColor"
          strokeWidth="2"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{
            type: "spring",
            stiffness: 400,
            damping: 18,
            delay: index * 0.06,
          }}
        />
      ))}
      {!isGroup && (
        <circle cx={CENTRE.x} cy={CENTRE.y} r="12" fill="currentColor" />
      )}
    </svg>
  );
}
