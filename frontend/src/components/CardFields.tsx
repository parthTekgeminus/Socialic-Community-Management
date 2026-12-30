import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type {
  TenantCategory,
  TenantEntityTypeGroup,
} from "../services/taxonomiesApi";
import type { BusinessFormValues } from "../utils/businessForm";
import { BusinessCard } from "./BusinessCard";
import { Field, Option } from "./StepForm";

const SELECT =
  "flex h-12 w-full rounded-field border border-input bg-surface px-3.5 text-base text-ink shadow-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30";

type TextKey = Exclude<
  keyof BusinessFormValues,
  "hideOwnerInfo" | "customFields"
>;

interface CardFieldsProps {
  values: BusinessFormValues;
  update: (patch: Partial<BusinessFormValues>) => void;
}

function TextField({
  name,
  label,
  hint,
  values,
  update,
  ...inputProps
}: CardFieldsProps &
  Omit<ComponentProps<"input">, "name"> & {
    name: TextKey;
    label: string;
    hint?: string;
  }) {
  const id = `card-${name}`;
  return (
    <Field id={id} label={label} hint={hint}>
      <Input
        id={id}
        name={name}
        aria-describedby={hint ? `${id}-hint` : undefined}
        value={values[name]}
        onChange={(event) => update({ [name]: event.target.value })}
        className="h-12 text-base"
        {...inputProps}
      />
    </Field>
  );
}

/** The trade as a list, for changing a card that already has one. */
export function TradeField({
  values,
  update,
  categories,
}: CardFieldsProps & { categories: TenantCategory[] }) {
  // A community can rename its trades, so keep the card's own one in the list.
  const isListed = categories.some((item) => item.name === values.category);
  return (
    <Field id="card-category" label="Trade">
      <select
        id="card-category"
        name="category"
        required
        value={values.category}
        onChange={(event) =>
          update({ category: event.target.value, subCategory: "" })
        }
        className={SELECT}
      >
        {!isListed && (
          <option value={values.category}>
            {values.category || "Choose one"}
          </option>
        )}
        {categories.map((item) => (
          <option key={item.categoryId} value={item.name}>
            {item.name}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function NameFields({
  values,
  update,
  countries,
  nameHint,
}: CardFieldsProps & { 
  countries: TenantEntityTypeGroup[];
  nameHint ?: string;
}) {
  const isListed = countries.some((item) =>
    item.types.includes(values.entityType),
  );

  const chooseEntityType = (entityType: string) => {
    // The registration also tells us the country, so they don't type it.
    const group = countries.find((item) => item.types.includes(entityType));
    update({ entityType, country: values.country || group?.country || "" });
  };

  return (
    <>
      <TextField
        name="businessName"
        label="Business name"
        hint={nameHint}
        values={values}
        update={update}
        required
        minLength={2}
        maxLength={160}
        autoComplete="organization"
      />
      <TextField
        name="tagline"
        label="What it does, in one line (optional)"
        values={values}
        update={update}
        maxLength={200}
        placeholder="Export-quality wooden crates since 1994"
      />
      <Field id="card-entityType" label="Registered as">
        <select
          id="card-entityType"
          name="entityType"
          required
          value={values.entityType}
          onChange={(event) => chooseEntityType(event.target.value)}
          className={SELECT}
        >
          {!isListed && (
            <option value={values.entityType}>
              {values.entityType || "Choose one"}
            </option>
          )}
          {countries.map((group) => (
            <optgroup key={group.country} label={group.country}>
              {group.types.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </Field>
    </>
  );
}

export function OfferFields({
  values,
  update,
  categories,
  showKeywords = false,
}: CardFieldsProps & {
  categories: TenantCategory[];
  showKeywords?: boolean;
}) {
  const listed =
    categories.find((item) => item.name === values.category)?.subCategories ??
    [];
  const subCategories =
    values.subCategory && !listed.includes(values.subCategory)
      ? [...listed, values.subCategory]
      : listed;

  return (
    <>
      {subCategories.length > 0 && (
        <fieldset>
          <legend className="text-sm font-semibold text-ink">
            Which is closest? (optional)
          </legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {subCategories.map((name) => {
              const chosen = name === values.subCategory;
              return (
                <button
                  key={name}
                  type="button"
                  aria-pressed={chosen}
                  onClick={() => update({ subCategory: chosen ? "" : name })}
                  className={cn(
                    "min-h-11 rounded-btn border px-4 py-2 text-sm font-semibold transition-colors",
                    chosen
                      ? "border-primary bg-primary text-on-primary"
                      : "border-line bg-surface text-ink hover:border-link",
                  )}
                >
                  {name}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}
      <TextField
        name="specialities"
        label="Products or services (optional)"
        hint="Put a comma between each one. Members search for these words."
        values={values}
        update={update}
        placeholder="Teak crates, export pallets"
      />
      {showKeywords && (
        <TextField
          name="keywords"
          label="Other words people might search for (optional)"
          hint="Put a comma between each one. They help search but aren't shown on the card's page."
          values={values}
          update={update}
          placeholder="Packing, wooden box"
        />
      )}
      <Field id="card-description" label="Tell people more (optional)">
        <Textarea
          id="card-description"
          name="description"
          rows={4}
          maxLength={2000}
          value={values.description}
          onChange={(event) => update({ description: event.target.value })}
          className="text-base"
        />
      </Field>
      <TextField
        name="websiteUrl"
        label="Website (optional)"
        values={values}
        update={update}
        inputMode="url"
        autoCapitalize="none"
        autoComplete="url"
        placeholder="example.com"
      />
    </>
  );
}

export function PlaceFields({ values, update }: CardFieldsProps) {
  const shared = { values, update };
  return (
    <>
      <p className="text-ink-muted">
        The address is shown on the card's page, so use one that customers can
        visit or write to.
      </p>
      <TextField
        name="addressLine1"
        label="Building and street"
        {...shared}
        required
        maxLength={200}
        autoComplete="address-line1"
      />
      <TextField
        name="addressLine2"
        label="Area or landmark (optional)"
        {...shared}
        maxLength={200}
        autoComplete="address-line2"
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          name="city"
          label="City"
          {...shared}
          required
          maxLength={80}
          autoComplete="address-level2"
        />
        <TextField
          name="pin"
          label="PIN code"
          {...shared}
          required
          minLength={2}
          maxLength={20}
          autoComplete="postal-code"
        />
        <TextField
          name="state"
          label="State"
          {...shared}
          required
          maxLength={80}
          autoComplete="address-level1"
        />
        <TextField
          name="country"
          label="Country"
          {...shared}
          required
          maxLength={80}
          autoComplete="country-name"
        />
      </div>
    </>
  );
}

/** Who the card belongs to, compared with the person filling this in. */
export type CardOwner = "me" | "member" | "unclaimed";

export function ContactFields({
  values,
  update,
  owner,
}: CardFieldsProps & { owner: CardOwner }) {
  const shared = { values, update };
  const isMine = owner === "me";
  const isUnclaimed = owner === "unclaimed";

  return (
    <>
      {isUnclaimed && (
        <p className="text-ink-muted">
          Only the owner and the admins can see these. The phone number is how
          they prove it's theirs.
        </p>
      )}
      <TextField
        name="ownerName"
        label={isUnclaimed ? "Owner's name" : "Person to ask for"}
        {...shared}
        required
        maxLength={120}
        autoComplete={isMine ? "name" : "off"}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          name="ownerPhone"
          label="WhatsApp number"
          {...shared}
          type="tel"
          required
          minLength={5}
          maxLength={24}
          autoComplete={isMine ? "tel" : "off"}
        />
        <TextField
          name="ownerEmail"
          label="Email (optional)"
          {...shared}
          type="email"
          maxLength={254}
          autoComplete={isMine ? "email" : "off"}
        />
      </div>
      {!isUnclaimed && (
        <fieldset className="space-y-3">
          <legend className="mb-3 font-heading text-lg font-bold text-ink">
            Who can see these?
          </legend>
          <Option
            type="radio"
            title="Members"
            text="Anyone signed in to this community can call or send a message."
            checked={!values.hideOwnerInfo}
            onChange={() => update({ hideOwnerInfo: false })}
          />
          <Option
            type="radio"
            title={
              isMine
                ? "Only me and the admins"
                : "Only the owner and the admins"
            }
            text="Members can see the card, but not these details."
            checked={values.hideOwnerInfo}
            onChange={() => update({ hideOwnerInfo: true })}
          />
        </fieldset>
      )}
    </>
  );
}

/** The card as it looks with the answers so far. */
export function CardPreview({
  values,
  caption,
  verified,
  unclaimed,
}: {
  values: BusinessFormValues;
  caption: string;
  verified?: boolean;
  unclaimed: boolean;
}) {
  return (
    <figure>
      <BusinessCard
        name={values.businessName.trim() || "Your business"}
        category={values.category}
        tagline={values.tagline.trim()}
        city={values.city.trim()}
        verified={verified}
        unclaimed={unclaimed}
      />
      <figcaption className="mt-3 text-center text-sm text-ink-muted">
        {caption}
      </figcaption>
    </figure>
  );
}

/** Shown instead of the form when there are no trades to choose from. */
export function NoTrades({
  failed,
  onRetry,
}: {
  failed: boolean;
  onRetry: () => void;
}) {
  return (
    <div role="alert" className="mx-auto max-w-3xl space-y-3 text-ink-muted">
      <p>
        {failed
          ? "Couldn't load the list of trades. Check your connection."
          : "This community hasn't set up its trades yet. Ask an admin to add them."}
      </p>
      <Button variant="outline" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
