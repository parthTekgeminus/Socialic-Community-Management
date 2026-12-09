import type { ReactNode } from "react";

type Tone = "neutral" | "primary" | "success";

const TONES: Record<Tone, string> = {
  neutral: "bg-surface-alt text-ink",
  primary: "bg-primary-soft text-link",
  success: "bg-success-soft text-success",
};

export function Badge({
  tone = "neutral",
  children,
}: {
  tone?: Tone;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}
