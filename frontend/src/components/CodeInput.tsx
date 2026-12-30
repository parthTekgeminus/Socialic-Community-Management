import type { Ref } from "react";
import { motion } from "framer-motion";
import { OTPInput, REGEXP_ONLY_DIGITS } from "input-otp";
import { cn } from "@/lib/utils";

/** Six boxes that are really one input, so pasting and autofill both work. */
export function CodeInput({
  id,
  value,
  onChange,
  invalid = false,
  ref,
}: {
  id: string;
  value: string;
  onChange: (code: string) => void;
  /** Shakes the boxes. */
  invalid?: boolean;
  ref?: Ref<HTMLInputElement>;
}) {
  return (
    <motion.div
      animate={{ x: invalid ? [0, -10, 10, -6, 6, 0] : 0 }}
      transition={{ duration: 0.4 }}
    >
      <OTPInput
        ref={ref}
        id={id}
        required
        maxLength={6}
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern={REGEXP_ONLY_DIGITS}
        pasteTransformer={(text) => text.replace(/\D/g, "")}
        aria-invalid={invalid || undefined}
        value={value}
        onChange={onChange}
        className="outline-none!"
        render={({ slots }) => (
          <div className="flex w-full gap-2">
            {slots.map(({ char, isActive, hasFakeCaret }, index) => (
              <div
                key={index}
                className={cn(
                  "grid h-16 min-w-0 flex-1 place-items-center rounded-field border-2 bg-surface font-heading text-2xl font-bold text-ink transition-[border-color,box-shadow] duration-150",
                  invalid
                    ? "border-danger"
                    : char
                      ? "border-link"
                      : "border-line",
                  isActive && "border-link ring-3 ring-link/25",
                )}
              >
                {char && (
                  <motion.span
                    key={char}
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 500, damping: 22 }}
                  >
                    {char}
                  </motion.span>
                )}
                {hasFakeCaret && (
                  <span className="h-7 w-0.5 bg-link motion-safe:animate-pulse" />
                )}
              </div>
            ))}
          </div>
        )}
      />
    </motion.div>
  );
}
