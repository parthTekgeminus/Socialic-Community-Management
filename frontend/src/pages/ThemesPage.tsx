import { Check, Palette } from "lucide-react";
import { Alert } from "../components/ui/Alert";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { TextField } from "../components/ui/TextField";
import { useThemeStore } from "../stores/useThemeStore";
import { contrastRatio } from "../theme/color";
import { THEME_PRESETS } from "../theme/presets";
import { THEME_PRESET_IDS } from "../theme/types";

const CHECKS: { label: string; fg: string; bg: string }[] = [
  { label: "Button label on button", fg: "--c-on-primary", bg: "--c-primary-fill" },
  { label: "Link text on cards", fg: "--c-link", bg: "--c-surface" },
  { label: "Body text on page", fg: "--c-ink", bg: "--c-bg" },
  { label: "Muted text on page", fg: "--c-ink-muted", bg: "--c-bg" },
  { label: "Muted text on cards", fg: "--c-ink-muted", bg: "--c-surface" },
];

export function ThemesPage() {
  const resolved = useThemeStore((s) => s.resolved);
  const previewId = useThemeStore((s) => s.previewId);
  const setPreview = useThemeStore((s) => s.setPreview);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-3 text-3xl text-ink sm:text-4xl">
            <Palette aria-hidden="true" className="size-8 text-brand" />
            Theme presets
          </h1>
          <p className="mt-2 max-w-2xl text-ink-muted">
            Every community picks one preset, then adjusts colours, font and
            button shape. This page previews them on the whole app. Nothing is
            saved yet.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => setPreview(null)}
          disabled={previewId === null}
        >
          Back to this community's theme
        </Button>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" role="radiogroup" aria-label="Theme presets">
        {THEME_PRESET_IDS.map((id) => {
          const preset = THEME_PRESETS[id];
          const active = resolved.presetId === id;
          const p = preset.palette;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setPreview(id)}
              className={`rounded-card border-2 bg-surface p-4 text-left shadow-card transition-colors ${
                active ? "border-primary" : "border-line hover:border-ink-muted"
              }`}
            >
              <div className="flex gap-1.5" aria-hidden="true">
                {[p.primary, p.accent, p.bg, p.ink].map((c) => (
                  <span
                    key={c}
                    className="size-7 rounded-full border border-black/10"
                    style={{ background: c }}
                  />
                ))}
              </div>
              <p className="mt-3 flex items-center gap-2 font-heading text-lg font-bold text-ink">
                {preset.name}
                {active && <Check aria-label="Selected" className="size-4 text-success" />}
              </p>
              <p className="mt-1 text-sm text-ink-muted">{preset.description}</p>
            </button>
          );
        })}
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <Card className="space-y-5 p-6">
          <h2 className="text-xl text-ink">Components</h2>
          <div className="flex flex-wrap items-center gap-3">
            <Button>Primary</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="ghost">Ghost</Button>
            <Button size="sm">Small</Button>
            <Button disabled>Disabled</Button>
          </div>
          <TextField
            label="Business name"
            hint="As it appears on your card."
            placeholder="Shree Timber Traders"
          />
          <TextField label="Mobile number" error="Enter 10 digits." defaultValue="98000" />
          <div className="flex flex-wrap gap-2">
            <Badge>Neutral</Badge>
            <Badge tone="primary">Primary</Badge>
            <Badge tone="success">Verified</Badge>
          </div>
          <Alert tone="info" title="Heads up">Info message.</Alert>
          <Alert tone="success">Saved your profile.</Alert>
          <Alert tone="error">Could not reach the server.</Alert>
        </Card>

        <Card className="p-6">
          <h2 className="text-xl text-ink">Readability check</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Contrast of the colours this theme actually uses. 4.5 or more passes
            WCAG AA for normal text.
          </p>
          <table className="mt-4 w-full text-sm">
            <tbody>
              {CHECKS.map((check) => {
                const ratio = contrastRatio(
                  resolved.vars[check.fg],
                  resolved.vars[check.bg],
                );
                return (
                  <tr key={check.label} className="border-t border-line">
                    <td className="py-2.5 pr-3 text-ink">{check.label}</td>
                    <td className="py-2.5 pr-3 font-mono text-ink">{ratio.toFixed(1)}:1</td>
                    <td className="py-2.5 text-right">
                      <Badge tone={ratio >= 4.5 ? "success" : "neutral"}>
                        {ratio >= 4.5 ? "Pass" : "Large text only"}
                      </Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-4 text-sm text-ink-muted">
            Brand colours are adjusted automatically, so a community can pick
            any colour and still get readable buttons and links.
          </p>
        </Card>
      </div>
    </div>
  );
}
