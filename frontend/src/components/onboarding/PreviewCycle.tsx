import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { PauseButton } from "../motion/PauseButton";
import { Tilt } from "../motion/Tilt";
import { CommunityPreview } from "./CommunityPreview";

const EXAMPLES = [
  {
    name: "Pune Founders",
    slug: "pune-founders",
    tagline: "Trusted businesses across Pune",
    themeId: "peacock",
  },
  {
    name: "Surat Textile Club",
    slug: "surat-textile-club",
    tagline: "Mills, dyers and traders in one place",
    themeId: "modern-minimal",
  },
  {
    name: "Asha's Network",
    slug: "ashas-network",
    tagline: "People I'd recommend to a friend",
    themeId: "supabase-dark",
  },
];

/** The same page as three different communities, one after another. */
export function PreviewCycle() {
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const running = !reduced && !paused;

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(
      () => setIndex((current) => (current + 1) % EXAMPLES.length),
      3200,
    );
    return () => clearInterval(timer);
  }, [running]);

  return (
    <div>
      <Tilt>
        <CommunityPreview draft={EXAMPLES[index]} caption={null} />
      </Tilt>
      <p className="mt-4 flex items-center justify-center gap-3 text-sm">
        Example communities
        {!reduced && (
          <PauseButton
            paused={paused}
            onToggle={() => setPaused((current) => !current)}
          />
        )}
      </p>
    </div>
  );
}
