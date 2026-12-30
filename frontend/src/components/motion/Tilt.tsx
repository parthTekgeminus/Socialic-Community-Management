import type { PointerEvent, ReactNode } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";

const SPRING = { stiffness: 180, damping: 18 };
const MOST_DEGREES = 7;

/** Leans towards the mouse, like a card held in the hand. */
export function Tilt({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const still = useReducedMotion();
  const rotateX = useSpring(useMotionValue(0), SPRING);
  const rotateY = useSpring(useMotionValue(0), SPRING);

  const lean = (event: PointerEvent<HTMLDivElement>) => {
    if (still || event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    rotateY.set(
      ((event.clientX - box.left) / box.width - 0.5) * 2 * MOST_DEGREES,
    );
    rotateX.set(
      ((event.clientY - box.top) / box.height - 0.5) * -2 * MOST_DEGREES,
    );
  };

  const settle = () => {
    rotateX.set(0);
    rotateY.set(0);
  };

  return (
    <div className={className} onPointerMove={lean} onPointerLeave={settle}>
      <motion.div style={{ rotateX, rotateY, transformPerspective: 900 }}>
        {children}
      </motion.div>
    </div>
  );
}
