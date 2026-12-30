import { useEffect, useRef } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from "framer-motion";
import { useTenantStore } from "../stores/useTenantStore";
import { TradePattern } from "./TradePattern";

/** An event badge on a lanyard. It swings a little whenever it changes. */
export function MemberBadge({
  name,
  work,
  joined,
}: {
  name: string;
  work: string;
  /** Adds the stamp. */
  joined: boolean;
}) {
  const community = useTenantStore((s) => s.tenant?.branding.name);
  const reduced = useReducedMotion();
  const rotate = useMotionValue(0);
  const side = useRef(1);

  useEffect(() => {
    if (reduced) return;
    side.current = -side.current;
    const swing = animate(rotate, 0, {
      type: "spring",
      stiffness: 45,
      damping: 4,
      velocity: side.current * (joined ? 90 : 35),
    });
    return () => swing.stop();
  }, [name, work, joined, reduced, rotate]);

  return (
    <motion.div
      initial={{ y: -320 }}
      animate={{ y: 0 }}
      transition={{ type: "spring", stiffness: 90, damping: 13 }}
      style={{ rotate, transformOrigin: "50% -160px" }}
      className="mx-auto w-full max-w-72 lg:max-w-80"
    >
      <span
        aria-hidden="true"
        className="mx-auto -mt-72 block h-72 w-7 bg-(--c-accent)"
      />
      <span
        aria-hidden="true"
        className="relative z-10 mx-auto -mb-3 block h-7 w-10 rounded-md border-4 border-ink-muted bg-surface"
      />
      <div className="overflow-hidden rounded-2xl bg-surface text-ink shadow-2xl">
        <p className="relative isolate overflow-hidden bg-surface-alt px-6 pt-5 pb-2 text-center lg:pt-6 lg:pb-3 text-sm font-semibold text-ink-muted">
          <TradePattern className="opacity-15" />
          {community}
        </p>
        <div className="flex min-h-28 flex-col items-center justify-center px-5 py-4 text-center lg:min-h-52">
          <p className="max-w-full font-heading text-2xl leading-tight font-bold break-words lg:text-4xl">
            {name || "Your name"}
          </p>
          <p className="mt-2 max-w-full break-words text-ink-muted">
            {work || "What you do"}
          </p>
        </div>
        <div className="relative grid h-12 place-items-center border-t-2 lg:h-14 border-dashed border-line">
          {joined ? (
            <motion.p
              initial={{ scale: 2.4, opacity: 0, rotate: 8 }}
              animate={{ scale: 1, opacity: 1, rotate: -4 }}
              transition={{ type: "spring", stiffness: 420, damping: 22 }}
              className="rounded-md border-3 border-success px-3 py-0.5 font-heading text-lg font-bold text-success"
            >
              Member
            </motion.p>
          ) : (
            <p className="text-sm text-ink-muted">New member</p>
          )}
        </div>
      </div>
    </motion.div>
  );
}
