import { useTenantStore } from "../stores/useTenantStore";

function initialsOf(name: string): string {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]);
  return letters.join("").toUpperCase() || "S";
}

export function CommunityLogo({ size = 36 }: { size?: number }) {
  const branding = useTenantStore((s) => s.tenant?.branding);
  const name = branding?.name ?? "Socialic";

  if (branding?.logoUrl) {
    return (
      <img
        src={branding.logoUrl}
        alt={`${name} logo`}
        style={{ height: size }}
        className="w-auto max-w-40 object-contain"
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-primary font-heading font-bold text-on-primary"
    >
      {initialsOf(name)}
    </span>
  );
}
