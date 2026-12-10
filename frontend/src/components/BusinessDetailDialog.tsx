import { useEffect, useId, useRef } from "react";
import { Link } from "react-router";
import {
  BadgeCheck,
  Building2,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  UserRound,
  X,
} from "lucide-react";
import type { BusinessDirectoryItem } from "../services/businessApi";
import { useAuthStore } from "../stores/useAuthStore";
import { formatHostname, initialsOf, safeHttpUrl } from "../utils/formatters";
import { Badge } from "./ui/Badge";

/**
 * Native modal dialog displaying full directory details, contacts, and addresses.
 * Uses showModal() for built-in top-layer stacking, focus trapping, and backdrop inertness.
 */
export function BusinessDetailDialog({
  business,
  onClose,
}: {
  business: BusinessDirectoryItem | null;
  onClose: () => void;
}) {
  const headingId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (business && !dialog.open) {
      dialog.showModal();
    } else if (!business && dialog.open) {
      dialog.close();
    }
  }, [business]);

  const user = useAuthStore((store) => store.user);
  const canEdit =
    Boolean(user && business) &&
    (user?.uid === business?.ownerUid ||
      user?.role === "community_admin" ||
      user?.role === "super_admin");
  const website = safeHttpUrl(business?.websiteUrl);
  const logo = safeHttpUrl(business?.logoUrl);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={business ? headingId : undefined}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      className="m-auto max-h-[88dvh] w-[min(42rem,calc(100%-2rem))] overflow-y-auto overscroll-contain rounded-card border border-line bg-surface p-0 text-ink shadow-card backdrop:bg-black/55 backdrop:backdrop-blur-xs"
    >
      {business && (
        <div className="p-6 sm:p-7">
          <div className="flex items-start justify-between gap-4 border-b border-line pb-5">
            <div className="flex min-w-0 items-start gap-3.5">
              {logo ? (
                <img
                  src={logo}
                  alt=""
                  className="size-12 shrink-0 rounded-xl border border-line object-cover"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary-soft font-heading text-base font-bold text-link"
                >
                  {initialsOf(business.businessName, "B")}
                </span>
              )}

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    id={headingId}
                    className="font-heading text-2xl font-bold text-ink"
                  >
                    {business.businessName}
                  </h2>
                  {business.isVerified && (
                    <Badge tone="success">
                      <BadgeCheck aria-hidden="true" className="mr-1 size-3.5" />
                      Verified
                    </Badge>
                  )}
                  {business.publicationStatus === "pending_review" && (
                    <Badge tone="primary">Pending review</Badge>
                  )}
                </div>

                <p className="mt-1 text-sm font-medium text-link">
                  {business.category}
                  {business.subCategory ? ` · ${business.subCategory}` : ""}
                </p>

                <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-ink-muted">
                  <Building2 aria-hidden="true" className="size-3.5" />
                  {business.entityType}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {canEdit && business && (
                <Link
                  to={`/businesses/${encodeURIComponent(business.businessId)}/edit`}
                  onClick={onClose}
                  aria-label={`Edit ${business.businessName}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-page px-3 text-xs font-semibold text-ink transition hover:bg-surface-alt"
                >
                  <Pencil aria-hidden="true" className="size-3.5" />
                  Edit
                </Link>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close details"
                className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-page text-ink-muted transition hover:bg-surface-alt hover:text-ink"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </div>
          </div>

          <div className="mt-5 space-y-6">
            {(business.tagline || business.description) && (
              <div className="space-y-2">
                {business.tagline && (
                  <p className="text-base font-semibold text-ink">
                    {business.tagline}
                  </p>
                )}
                {business.description && (
                  <p className="whitespace-pre-line text-sm leading-relaxed text-ink-muted">
                    {business.description}
                  </p>
                )}
              </div>
            )}

            {business.specialities.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-ink-muted">
                  Specialities
                </h3>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {business.specialities.map((item) => (
                    <li
                      key={item}
                      className="rounded-full border border-line bg-surface-alt/70 px-3 py-1 text-xs font-semibold text-ink"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-field border border-line bg-page p-4">
                <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-ink-muted">
                  Contact &amp; Links
                </h3>
                <ul className="mt-3 space-y-2.5 text-sm">
                  {business.phones.map((phone) => {
                    const digits = phone.number.replace(/\D/g, "");
                    const isWhatsapp =
                      phone.type === "whatsapp" && digits.length >= 7;
                    return (
                      <li
                        key={`${phone.type}-${phone.number}`}
                        className="flex items-center justify-between gap-2"
                      >
                        <a
                          href={`tel:${phone.number}`}
                          className="inline-flex items-center gap-2 font-medium text-ink hover:text-link"
                        >
                          <Phone
                            aria-hidden="true"
                            className="size-4 text-ink-muted"
                          />
                          <span>{phone.number}</span>
                        </a>
                        {isWhatsapp ? (
                          <a
                            href={`https://wa.me/${digits}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-semibold text-success hover:opacity-85"
                          >
                            <MessageCircle
                              aria-hidden="true"
                              className="size-3"
                            />
                            WhatsApp
                          </a>
                        ) : (
                          <span className="text-xs capitalize text-ink-muted">
                            {phone.type}
                          </span>
                        )}
                      </li>
                    );
                  })}

                  {business.emails.map((email) => (
                    <li key={email}>
                      <a
                        href={`mailto:${email}`}
                        className="inline-flex items-center gap-2 break-all text-ink hover:text-link"
                      >
                        <Mail
                          aria-hidden="true"
                          className="size-4 shrink-0 text-ink-muted"
                        />
                        <span>{email}</span>
                      </a>
                    </li>
                  ))}

                  {website && (
                    <li>
                      <a
                        href={website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-link hover:underline"
                      >
                        <Globe aria-hidden="true" className="size-4 shrink-0" />
                        <span>{formatHostname(website)}</span>
                        <ExternalLink aria-hidden="true" className="size-3.5" />
                      </a>
                    </li>
                  )}

                  {business.phones.length === 0 &&
                    business.emails.length === 0 &&
                    !website && (
                      <li className="text-xs text-ink-muted">
                        No direct business links provided.
                      </li>
                    )}
                </ul>
              </div>

              <div className="rounded-field border border-line bg-page p-4">
                <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-ink-muted">
                  Owner Contact
                </h3>
                {business.ownerContact ? (
                  <div className="mt-3 space-y-1.5 text-sm">
                    <p className="inline-flex items-center gap-2 font-semibold text-ink">
                      <UserRound
                        aria-hidden="true"
                        className="size-4 text-ink-muted"
                      />
                      <span>{business.ownerContact.name}</span>
                    </p>
                    <p>
                      <a
                        href={`tel:${business.ownerContact.phone}`}
                        className="inline-flex items-center gap-2 text-ink-muted hover:text-link"
                      >
                        <Phone aria-hidden="true" className="size-4" />
                        <span>{business.ownerContact.phone}</span>
                      </a>
                    </p>
                    {business.ownerContact.email && (
                      <p>
                        <a
                          href={`mailto:${business.ownerContact.email}`}
                          className="inline-flex items-center gap-2 break-all text-ink-muted hover:text-link"
                        >
                          <Mail aria-hidden="true" className="size-4 shrink-0" />
                          <span>{business.ownerContact.email}</span>
                        </a>
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="mt-3 text-xs leading-relaxed text-ink-muted">
                    Owner details are kept private for this listing.
                  </p>
                )}
              </div>
            </div>

            {business.addresses.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-ink-muted">
                  Locations
                </h3>
                <ul className="mt-2.5 grid gap-3 sm:grid-cols-2">
                  {business.addresses.map((addr, index) => {
                    const mapsUrl = safeHttpUrl(addr.googleMapsUrl);
                    return (
                      <li
                        key={`${addr.label}-${index}`}
                        className="rounded-field border border-line bg-page p-3.5 text-sm"
                      >
                        <p className="flex items-center gap-1.5 font-semibold text-ink">
                          <MapPin aria-hidden="true" className="size-3.5 text-link" />
                          <span>{addr.label}</span>
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                          {addr.addressLine1}
                          {addr.addressLine2 ? `, ${addr.addressLine2}` : ""}
                          <br />
                          {addr.city}, {addr.state} {addr.pin}
                        </p>
                        {mapsUrl && (
                          <a
                            href={mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-link hover:underline"
                          >
                            Open in Google Maps
                            <ExternalLink aria-hidden="true" className="size-3" />
                          </a>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}