import { BRAND } from "../brand";
import { useTenantStore } from "../stores/useTenantStore";
import { initialsOf } from "../utils/formatters";

export function CommunityLogo({ size = 36 }: { size?: number }) {
  const branding = useTenantStore((s) => s.tenant?.branding);
  const name = branding?.name ?? BRAND.name;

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
      {initialsOf(name, "S")}
    </span>
  );
}
