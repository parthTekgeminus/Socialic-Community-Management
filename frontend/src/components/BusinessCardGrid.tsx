import { BusinessCard } from "./BusinessCard";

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

interface BusinessCardGridProps {
  items: BusinessCardItem[];
  onOpen: (businessId: string) => void;
}

export function BusinessCardGrid({ items, onOpen }: BusinessCardGridProps) {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <li key={item.businessId}>
          <BusinessCard
            name={item.businessName}
            category={item.category}
            tagline={item.tagline || item.description}
            city={item.city}
            verified={item.isVerified}
            unclaimed={item.claimStatus === "unclaimed"}
            onOpen={() => onOpen(item.businessId)}
          />
        </li>
      ))}
    </ul>
  );
}