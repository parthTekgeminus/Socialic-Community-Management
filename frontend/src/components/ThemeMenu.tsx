import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Palette, RotateCcw } from "lucide-react";
import { THEME_PRESETS } from "../theme/presets";
import { THEME_PRESET_IDS } from "../theme/types";
import { useThemeStore } from "../stores/useThemeStore";

/**
 * Compact header theme switcher popover (presets + 4-dot palette preview).
 * Keeps the menu open when comparing presets so users see live color changes;
 * closes on Escape, Tab, reset, toggle click, or outside pointerdown.
 */
export function ThemeMenu() {
  const [open, setOpen] = useState(false);
  const triggerId = useId();
  const menuId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const resolved = useThemeStore((s) => s.resolved);
  const previewId = useThemeStore((s) => s.previewId);
  const setPreview = useThemeStore((s) => s.setPreview);

  const activeId = previewId ?? resolved.presetId;

  useEffect(() => {
    if (!open) return;

    const menuEl = menuRef.current;
    const selectedOrFirst =
      menuEl?.querySelector<HTMLButtonElement>('[aria-checked="true"]') ??
      menuEl?.querySelector<HTMLButtonElement>('[role^="menuitem"]');
    selectedOrFirst?.focus();

    function handlePointerDown(event: PointerEvent) {
      if (
        containerRef.current &&
        event.target instanceof Node &&
        !containerRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);

  function handleTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
    }
  }

  function handleMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
      return;
    }

    if (event.key === "Tab") {
      setOpen(false);
      return;
    }

    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>('[role^="menuitem"]') ?? [],
    );
    if (items.length === 0) return;

    const currentIndex = items.findIndex((item) => item === document.activeElement);
    let nextIndex: number;

    if (event.key === "ArrowDown") {
      nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % items.length;
    } else if (event.key === "ArrowUp") {
      nextIndex = currentIndex <= 0 ? items.length - 1 : currentIndex - 1;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = items.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    items[nextIndex]?.focus();
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        aria-label="Choose color theme"
        title="Choose color theme"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((wasOpen) => !wasOpen)}
        onKeyDown={handleTriggerKeyDown}
        className="grid size-9 place-items-center rounded-full border border-line bg-surface text-ink-muted transition hover:bg-surface-alt hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-expanded:border-primary aria-expanded:bg-primary-soft aria-expanded:text-link"
      >
        <Palette aria-hidden="true" className="size-4" />
      </button>

      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-labelledby={triggerId}
          onKeyDown={handleMenuKeyDown}
          className="absolute right-0 z-40 mt-2 max-h-[70vh] w-64 overflow-y-auto rounded-card border border-line bg-surface p-1.5 shadow-card"
        >
          {THEME_PRESET_IDS.map((id) => {
            const preset = THEME_PRESETS[id];
            const isSelected = activeId === id;
            const swatches = [
              preset.palette.primary,
              preset.palette.accent,
              preset.palette.bg,
              preset.palette.ink,
            ];

            return (
              <button
                key={id}
                type="button"
                role="menuitemradio"
                aria-checked={isSelected}
                tabIndex={-1}
                onClick={() => setPreview(id)}
                className={
                  "flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary " +
                  (isSelected
                    ? "bg-primary-soft font-semibold text-link"
                    : "text-ink hover:bg-surface-alt")
                }
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Palette aria-hidden="true" className="size-4 shrink-0" />
                  <span className="truncate">{preset.name}</span>
                </span>
                <span aria-hidden="true" className="flex shrink-0 items-center gap-1">
                  {swatches.map((hex, index) => (
                    <span
                      key={`${id}-${index}`}
                      className="size-2.5 rounded-full border border-black/15"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </span>
              </button>
            );
          })}

          {previewId !== null && (
            <>
              <div role="separator" className="my-1 border-t border-line" />
              <button
                type="button"
                role="menuitem"
                tabIndex={-1}
                onClick={() => {
                  setPreview(null);
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-ink-muted transition hover:bg-surface-alt hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
              >
                <RotateCcw aria-hidden="true" className="size-4 shrink-0" />
                <span>Community default</span>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}