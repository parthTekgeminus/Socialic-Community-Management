import type { ReactNode } from "react";

type Tone = "error" | "info" | "success";

const TONES: Record<Tone, string> = {
  error: "border-danger bg-danger-soft",
  info: "border-info bg-info-soft",
  success: "border-success bg-success-soft",
};

export function Alert({
  tone = "info",
  title,
  children,
}: {
  tone?: Tone;
  title?: string;
  children: ReactNode;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-field border-l-4 px-4 py-3 text-sm text-ink ${TONES[tone]}`}
    >
      {title && <p className="font-semibold">{title}</p>}
      <div>{children}</div>
    </div>
  );
}
