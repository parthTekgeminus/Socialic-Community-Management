import { useState } from "react";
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
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import type { BusinessDirectoryItem } from "../services/businessApi";
import { useAuthStore } from "../stores/useAuthStore";
import { useTenantStore } from "../stores/useTenantStore";
import { formatHostname, initialsOf, safeHttpUrl } from "../utils/formatters";
import { BusinessClaimDialog } from "./BusinessClaimDialog";

/** Full business listing modal built on shadcn/ui Dialog. */
export function BusinessDetailDialog({
  business,
  onClose,
  onBusinessClaimed,
}: {
  business: BusinessDirectoryItem | null;
  onClose: () => void;
  onBusinessClaimed?: (updated: BusinessDirectoryItem) => void;
}) {
  const [claimOpen, setClaimOpen] = useState(false);

  const user = useAuthStore((store) => store.user);
  const tenant = useTenantStore((store) => store.tenant);
  const communityName = tenant?.branding.name ?? "community";
  const isUnclaimed = business?.claimStatus === "unclaimed";
  const canEdit =
    Boolean(user && business) &&
    ((Boolean(business?.ownerUid) && user?.uid === business?.ownerUid) ||
      user?.role === "community_admin" ||
      user?.role === "super_admin");
  const website = safeHttpUrl(business?.websiteUrl);
  const logo = safeHttpUrl(business?.logoUrl);

  return (
    <>
      <Dialog
        open={Boolean(business) && !claimOpen}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) onClose();
        }}
      >
        <DialogContent className="max-h-[88dvh] w-[min(44rem,calc(100%-2rem))] max-w-none overflow-y-auto rounded-card border border-line bg-surface p-0 sm:max-w-2xl">
          {business && (
            <div className="p-6">
              <DialogHeader className="pr-10">
                <div className="flex items-start gap-3.5">
                  <Avatar className="size-12 rounded-xl">
                    {logo && <AvatarImage src={logo} />}
                    <AvatarFallback className="text-base">
                      {initialsOf(business.businessName, "B")}
                    </AvatarFallback>
                  </Avatar>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <DialogTitle className="font-heading text-2xl font-bold text-ink">
                        {business.businessName}
                      </DialogTitle>
                      {business.isVerified && (
                        <Badge variant="success">
                          <BadgeCheck aria-hidden="true" />
                          Verified
                        </Badge>
                      )}
                      {isUnclaimed && (
                        <Badge variant="soft">Listed by {communityName}</Badge>
                      )}
                      {business.publicationStatus === "pending_review" && (
                        <Badge variant="info">Pending review</Badge>
                      )}
                    </div>
                    <DialogDescription className="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink-muted">
                      <span className="font-medium text-link">
                        {business.category}
                        {business.subCategory
                          ? ` · ${business.subCategory}`
                          : ""}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs">
                        <Building2 aria-hidden="true" className="size-3.5" />
                        {business.entityType}
                      </span>
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              {canEdit && (
                <div className="mt-4 flex justify-end">
                  <Link
                    to={`/businesses/${encodeURIComponent(business.businessId)}/edit`}
                    onClick={onClose}
                    aria-label={`Edit ${business.businessName}`}
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                    )}
                  >
                    <Pencil aria-hidden="true" />
                    Edit listing
                  </Link>
                </div>
              )}

              <Separator className="my-5" />

              <div className="space-y-5">
                {isUnclaimed && (
                  <div className="flex flex-col gap-3 rounded-field border border-primary/30 bg-primary-soft/50 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-2.5 text-sm">
                      <ShieldCheck
                        aria-hidden="true"
                        className="mt-0.5 size-4 shrink-0 text-link"
                      />
                      <div>
                        <p className="font-semibold text-ink">
                          Is this your business?
                        </p>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          Listed by {communityName}. Claim it with OTP
                          verification to manage details and contact visibility.
                        </p>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      className="shrink-0"
                      onClick={() => setClaimOpen(true)}
                    >
                      Claim it
                    </Button>
                  </div>
                )}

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
                    <h3 className="text-xs font-bold tracking-[0.12em] text-ink-muted uppercase">
                      Specialities
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {business.specialities.map((item) => (
                        <Badge key={item} variant="outline">
                          {item}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-field border border-line bg-page p-4">
                    <h3 className="text-xs font-bold tracking-[0.12em] text-ink-muted uppercase">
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
                            <Globe
                              aria-hidden="true"
                              className="size-4 shrink-0"
                            />
                            <span>{formatHostname(website)}</span>
                            <ExternalLink
                              aria-hidden="true"
                              className="size-3.5"
                            />
                          </a>
                        </li>
                      )}

                      {business.phones.length === 0 &&
                        business.emails.length === 0 &&
                        !website && (
                          <li className="text-xs text-ink-muted">
                            {isUnclaimed
                              ? "Direct contact details are hidden until the owner claims this listing."
                              : "No direct business links provided."}
                          </li>
                        )}
                    </ul>
                  </div>

                  <div className="rounded-field border border-line bg-page p-4">
                    <h3 className="text-xs font-bold tracking-[0.12em] text-ink-muted uppercase">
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
                              <Mail
                                aria-hidden="true"
                                className="size-4 shrink-0"
                              />
                              <span>{business.ownerContact.email}</span>
                            </a>
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="mt-3 text-xs leading-relaxed text-ink-muted">
                        {isUnclaimed
                          ? "Personal contact details are hidden until the owner claims this listing."
                          : "Owner details are kept private for this listing."}
                      </p>
                    )}
                  </div>
                </div>

                {business.addresses.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold tracking-[0.12em] text-ink-muted uppercase">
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
                              <MapPin
                                aria-hidden="true"
                                className="size-3.5 text-link"
                              />
                              <span>{addr.label}</span>
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                              {addr.addressLine1}
                              {addr.addressLine2
                                ? `, ${addr.addressLine2}`
                                : ""}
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
                                <ExternalLink
                                  aria-hidden="true"
                                  className="size-3"
                                />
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
        </DialogContent>
      </Dialog>

      <BusinessClaimDialog
        open={claimOpen}
        business={business}
        onOpenChange={setClaimOpen}
        onClaimed={(updated) => {
          onBusinessClaimed?.(updated);
        }}
      />
    </>
  );
}
