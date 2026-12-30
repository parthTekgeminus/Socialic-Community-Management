import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { THEME_PRESET_LIST } from "../../theme/presets";

/** Colour choices as real radio buttons, so arrow keys work too. */
export function ThemePicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (themeId: string) => void;
}) {
  return (
    <fieldset>
      <legend className="sr-only">Colours</legend>
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {THEME_PRESET_LIST.map(({ id, name, palette }) => (
          <label
            key={id}
            className="relative cursor-pointer rounded-card border-2 border-line bg-surface p-2 transition hover:-translate-y-0.5 hover:border-ink-muted has-checked:border-link has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-link"
          >
            <input
              type="radio"
              name="theme"
              value={id}
              checked={value === id}
              onChange={() => onChange(id)}
              className="sr-only"
            />
            {value === id && (
              <motion.span
                aria-hidden="true"
                layoutId="chosen-theme"
                transition={{ type: "spring", stiffness: 420, damping: 30 }}
                className="absolute -top-2.5 -right-2.5 z-10 grid size-7 place-items-center rounded-full bg-primary text-on-primary"
              >
                <Check className="size-4" />
              </motion.span>
            )}
            <span
              aria-hidden="true"
              style={{ backgroundColor: palette.bg, borderColor: palette.line }}
              className="flex h-16 items-end gap-1.5 rounded-field border p-2"
            >
              <span
                style={{ backgroundColor: palette.primary }}
                className="h-full flex-1 rounded-sm"
              />
              <span
                style={{ backgroundColor: palette.accent }}
                className="h-1/2 w-4 rounded-sm"
              />
              <span
                style={{ backgroundColor: palette.ink }}
                className="h-1/2 w-4 rounded-sm"
              />
            </span>
            <span className="mt-2 block text-sm font-semibold text-ink">
              {name}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}