import { Pause, Play } from "lucide-react";

/** Anything that keeps moving by itself needs a way to stop it. */
export function PauseButton({
  paused,
  onToggle,
}: {
  paused: boolean;
  onToggle: () => void;
}) {
  const Icon = paused ? Play : Pause;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={paused ? "Play animation" : "Pause animation"}
      className="grid size-9 shrink-0 place-items-center rounded-full border border-current/40 transition-colors hover:border-current focus-visible:outline-current"
    >
      <Icon aria-hidden="true" className="size-4" />
    </button>
  );
}
