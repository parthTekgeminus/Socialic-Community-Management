import {
  useEffect,
  useRef,
  type ReactNode,
  type SubmitEvent,
} from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

/** A label, its input and an optional hint. */
export function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="text-sm break-words text-ink-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

/** A large radio button or checkbox with an explanation. */
export function Option({
  type,
  title,
  text,
  checked,
  onChange,
}: {
  type: "radio" | "checkbox";
  title: string;
  text: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer gap-3 rounded-card border-2 border-line bg-surface p-4 transition-colors hover:border-ink-muted has-checked:border-link has-checked:bg-primary-soft">
      <input
        type={type}
        name={type === "radio" ? "access" : undefined}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-1 size-4 shrink-0"
      />
      <span>
        <span className="block font-semibold text-ink">{title}</span>
        <span className="block text-sm text-ink-muted">{text}</span>
      </span>
    </label>
  );
}

/** One question on a screen, with progress, Back and an optional preview. */
export function StepForm({
  index,
  total,
  title,
  error,
  busy = false,
  nextLabel,
  onBack,
  onSubmit,
  preview,
  previewOnPhone = false,
  children,
}: {
  index: number;
  total: number;
  title: string;
  error: string | null;
  busy?: boolean;
  /** Leave out when choosing an answer moves on by itself. */
  nextLabel?: string;
  onBack: () => void;
  onSubmit: () => void;
  preview?: ReactNode;
  previewOnPhone?: boolean;
  children: ReactNode;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, [index]);

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <div
      className={cn(
        "mx-auto grid grid-cols-1 gap-10",
        preview ? "max-w-5xl lg:grid-cols-[minmax(0,1fr)_22rem]" : "max-w-3xl",
      )}
    >
      <form onSubmit={submit} className="min-w-0">
        <p className="text-sm font-semibold text-ink-muted">
          Step {index + 1} of {total}
        </p>
        <div aria-hidden="true" className="mt-2 flex gap-1.5">
          {Array.from({ length: total }, (_, position) => (
            <span
              key={position}
              className={cn(
                "h-1.5 flex-1 rounded-full",
                position <= index ? "bg-primary" : "bg-line",
              )}
            />
          ))}
        </div>
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="mt-8 scroll-mt-24 text-3xl text-ink outline-none sm:text-4xl"
        >
          {title}
        </h1>

        <div
          key={index}
          className="mt-6 space-y-5 motion-safe:animate-in motion-safe:duration-300 motion-safe:fade-in"
        >
          {children}
          {error && (
            <p
              role="alert"
              className="rounded-field bg-danger-soft p-3 text-sm font-semibold text-danger"
            >
              {error}
            </p>
          )}
        </div>

        <div className="mt-8 flex gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={onBack}
            className="h-12 px-4 text-base"
          >
            <ArrowLeft aria-hidden="true" /> Back
          </Button>
          {nextLabel && (
            <Button
              type="submit"
              disabled={busy}
              className="h-12 flex-1 px-3 text-base sm:flex-none sm:px-8"
            >
              {busy && <Spinner label="Please wait" />}
              {nextLabel}
              {!busy && <ArrowRight aria-hidden="true" />}
            </Button>
          )}
        </div>
      </form>

      {preview && (
        <div
          className={cn(
            "lg:sticky lg:top-24 lg:block lg:self-start",
            !previewOnPhone && "hidden",
          )}
        >
          {preview}
        </div>
      )}
    </div>
  );
}