import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type SubmitEvent,
} from "react";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { Tilt } from "./motion/Tilt";
import { TradePattern } from "./TradePattern";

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

  // New questions come from the right, and Back brings them from the left.
  const [last, setLast] = useState({ index, from: 48 });
  if (last.index !== index) {
    setLast({ index, from: index > last.index ? 48 : -48 });
  }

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
        preview
          ? "max-w-6xl lg:grid-cols-[minmax(0,1fr)_28rem] lg:gap-14"
          : "max-w-3xl",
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
              className="h-2 flex-1 overflow-hidden rounded-full bg-line"
            >
              <motion.span
                initial={false}
                animate={{ x: position <= index ? "0%" : "-101%" }}
                transition={{ type: "spring", stiffness: 200, damping: 28 }}
                className="block h-full rounded-full bg-primary"
              />
            </span>
          ))}
        </div>
        <motion.div
          key={index}
          initial={{ opacity: 0, x: last.from }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 32 }}
        >
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="mt-8 scroll-mt-24 text-4xl leading-tight text-ink outline-none sm:text-5xl"
          >
            {title}
          </h1>
          <div className="mt-8 space-y-5">
            {children}
            {error && (
              <motion.p
                role="alert"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-field bg-danger-soft p-3 text-sm font-semibold text-danger"
              >
                {error}
              </motion.p>
            )}
          </div>
        </motion.div>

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
          <div className="relative isolate overflow-hidden rounded-3xl bg-primary-soft p-5 text-link sm:p-10">
            <TradePattern />
            <Tilt>{preview}</Tilt>
          </div>
        </div>
      )}
    </div>
  );
}