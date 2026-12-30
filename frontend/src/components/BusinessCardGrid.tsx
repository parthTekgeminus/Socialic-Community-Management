import { BusinessCard } from "./BusinessCard";
import { RevealItem } from "./motion/Reveal";

export interface BusinessCardItem {
  businessId: string;
  businessName: string;
  category: string;
  tagline?: string;
  description?: string;
  city?: string;
  isVerified: boolean;
  claimStatus?: string;
}

export function BusinessCardGrid({ items }: { items: BusinessCardItem[] }) {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item, index) => (
        <RevealItem key={item.businessId} index={index}>
          <BusinessCard
            name={item.businessName}
            category={item.category}
            tagline={item.tagline || item.description}
            city={item.city}
            verified={item.isVerified}
            unclaimed={item.claimStatus === "unclaimed"}
            to={`/businesses/${encodeURIComponent(item.businessId)}`}
          />
        </RevealItem>
      ))}
    </ul>
  );
}
