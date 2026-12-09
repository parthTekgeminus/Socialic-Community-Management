import type { LucideIcon } from "lucide-react";

export function SectionHeading({
  id,
  icon: Icon,
  title,
  description,
}: {
  id: string;
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-5 flex items-start gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-link">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <div>
        <h2 id={id} className="text-xl text-ink">
          {title}
        </h2>
        <p className="mt-1 text-sm text-ink-muted">{description}</p>
      </div>
    </div>
  );
}