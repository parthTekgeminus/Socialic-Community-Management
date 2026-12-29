import { Palette } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { THEME_PRESETS } from "../theme/presets";
import { resolveTheme } from "@/theme/resolveTheme";
import { THEME_PRESET_IDS } from "../theme/types";
import { useThemeStore } from "../stores/useThemeStore";

/** Compact header theme switcher powered by shadcn DropdownMenu. */
export function ThemeMenu() {
  const resolved = useThemeStore((s) => s.resolved);
  const previewId = useThemeStore((s) => s.previewId);
  const setPreview = useThemeStore((s) => s.setPreview);

  const activeId = previewId ?? resolved.presetId;
  const communityId = useThemeStore((s) => resolveTheme(s.branding).presetId);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Choose color theme"
        title="Choose color theme"
        className="grid size-9 place-items-center rounded-full border border-line bg-surface text-ink-muted transition outline-none hover:bg-surface-alt hover:text-ink focus-visible:ring-2 focus-visible:ring-ring/50 aria-expanded:border-primary aria-expanded:bg-primary-soft aria-expanded:text-link"
      >
        <Palette aria-hidden="true" className="size-4" />
      </DropdownMenuTrigger>

      <DropdownMenuContent className="w-64">
        <DropdownMenuLabel>Theme palette</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup
          value={activeId}
          onValueChange={(value) =>
            setPreview(value === communityId ? null : value)
          }
        >
          {THEME_PRESET_IDS.map((id) => {
            const preset = THEME_PRESETS[id];
            const swatches = [
              preset.palette.primary,
              preset.palette.accent,
              preset.palette.bg,
              preset.palette.ink,
            ];

            return (
              <DropdownMenuRadioItem
                key={id}
                value={id}
                closeOnClick={false}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Palette aria-hidden="true" className="size-4 shrink-0" />
                  <span className="truncate">{preset.name}</span>
                </span>
                <span
                  aria-hidden="true"
                  className="flex shrink-0 items-center gap-1"
                >
                  {swatches.map((hex, index) => (
                    <span
                      key={`${id}-${index}`}
                      className="size-2.5 rounded-full border border-black/15"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </span>
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
