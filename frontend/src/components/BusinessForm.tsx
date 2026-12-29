import { useEffect, useId, useState, type SubmitEvent } from "react";
import { Link } from "react-router";
import {
  AlertCircle,
  Building2,
  ContactRound,
  MapPin,
  type LucideIcon,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { getApiErrorMessage } from "../services/apiClient";
import {
  fetchTenantTaxonomies,
  type TenantCategory,
  type TenantEntityTypeGroup,
} from "../services/taxonomiesApi";
import { useTenantStore } from "../stores/useTenantStore";
import {
  splitCommaList,
  type BusinessFormValues,
} from "../utils/businessForm";
import { validateCustomFields } from "../utils/customFields";
import { CustomFieldsEditor } from "./CustomFieldsEditor";

const selectClassName =
  "flex h-10 w-full rounded-field border border-input bg-surface px-3.5 py-2 text-sm text-ink shadow-xs transition-[color,box-shadow,border-color] outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:opacity-60";

function FormSectionHeading({
  id,
  icon: Icon,
  title,
  description,
}: {
  id: string;
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-4 flex items-start gap-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-soft text-link">
        <Icon aria-hidden="true" className="size-4" />
      </span>
      <div>
        <h2 id={id} className="text-lg font-bold text-ink">
          {title}
        </h2>
        <p className="text-xs text-ink-muted">{description}</p>
      </div>
    </div>
  );
}

interface BusinessFormProps {
  initialValues: BusinessFormValues;
  submitLabel: string;
  savingLabel: string;
  cancelTo?: string;
  cancelLabel?: string;
  errorTitle?: string;
  onSubmit: (values: BusinessFormValues) => Promise<void>;
}

/** Shared create/edit business listing form built with shadcn/ui inputs & labels. */
export function BusinessForm({
  initialValues,
  submitLabel,
  savingLabel,
  cancelTo = "/businesses",
  cancelLabel = "Back to directory",
  errorTitle = "We couldn’t save this listing",
  onSubmit,
}: BusinessFormProps) {
  const pfx = useId();
  const tenant = useTenantStore((store) => store.tenant);
  const businessFields = tenant?.dataSchemas.businessFields ?? [];

  const [form, setForm] = useState<BusinessFormValues>(() => initialValues);
  const [categories, setCategories] = useState<TenantCategory[]>([]);
  const [entityTypes, setEntityTypes] = useState<TenantEntityTypeGroup[]>([]);
  const [completedKey, setCompletedKey] = useState<string | null>(null);
  const [taxonomyError, setTaxonomyError] = useState<string | null>(null);
  const [retryTaxonomies, setRetryTaxonomies] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const fetchKey = `${tenant?.communityId ?? "default"}:${retryTaxonomies}`;
  const loadingTaxonomies = completedKey !== fetchKey;

  useEffect(() => {
    const controller = new AbortController();
    void fetchTenantTaxonomies(controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setCategories(result.categories);
        setEntityTypes(result.entityTypes);
        if (result.categories.length === 0 || result.entityTypes.length === 0) {
          setTaxonomyError(
            "This community has not configured its business categories or types yet.",
          );
        } else {
          setTaxonomyError(null);
        }
      })
      .catch((loadError: unknown) => {
        if (!controller.signal.aborted) {
          setTaxonomyError(
            getApiErrorMessage(loadError, "Could not load business categories."),
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setCompletedKey(fetchKey);
      });

    return () => controller.abort();
  }, [fetchKey]);

  const setField = <K extends keyof BusinessFormValues>(
    key: K,
    value: BusinessFormValues[K],
  ) => {
    setError(null);
    setForm((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (categories.length === 0 || entityTypes.length === 0) {
      setError(
        "Business categories are not available yet. Please retry loading them.",
      );
      return;
    }

    const customFieldError = validateCustomFields(
      businessFields,
      form.customFields,
    );
    if (customFieldError) {
      setError(customFieldError);
      return;
    }

    if (splitCommaList(form.specialities).length > 30) {
      setError("Add no more than 30 specialities.");
      return;
    }
    if (splitCommaList(form.keywords).length > 50) {
      setError("Add no more than 50 search keywords.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSubmit(form);
    } catch (saveError) {
      setError(
        getApiErrorMessage(saveError, "Could not save your business listing."),
      );
    } finally {
      setSaving(false);
    }
  };

  const selectedCategory = categories.find(
    (category) => category.name === form.category,
  );

  return (
    <>
      {error && (
        <Alert variant="destructive" className="mb-5">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>{errorTitle}</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {taxonomyError && (
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Alert variant="destructive" className="flex-1">
            <AlertCircle aria-hidden="true" />
            <AlertTitle>Business options didn't load</AlertTitle>
            <AlertDescription>{taxonomyError}</AlertDescription>
          </Alert>
          <Button
            variant="outline"
            onClick={() => {
              setTaxonomyError(null);
              setRetryTaxonomies((value) => value + 1);
            }}
          >
            Retry
          </Button>
        </div>
      )}

      {loadingTaxonomies ? (
        <p className="flex items-center gap-3 py-8 text-sm text-ink-muted">
          <Spinner label="Loading business options" />
          Loading community categories…
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          <section aria-labelledby={`${pfx}-basics`}>
            <FormSectionHeading
              id={`${pfx}-basics`}
              icon={Building2}
              title="Business details"
              description="Choose the closest match. You can refine your listing later."
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor={`${pfx}-biz-name`}>
                  Business name{" "}
                  <span className="text-danger" aria-hidden="true">
                    *
                  </span>
                </Label>
                <Input
                  id={`${pfx}-biz-name`}
                  name="businessName"
                  autoComplete="organization"
                  required
                  minLength={2}
                  maxLength={160}
                  value={form.businessName}
                  onChange={(event) =>
                    setField("businessName", event.target.value)
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={`${pfx}-category`}>
                  Category{" "}
                  <span className="text-danger" aria-hidden="true">
                    *
                  </span>
                </Label>
                <select
                  id={`${pfx}-category`}
                  name="category"
                  required
                  disabled={categories.length === 0}
                  value={form.category}
                  onChange={(event) => {
                    setError(null);
                    setForm((current) => ({
                      ...current,
                      category: event.target.value,
                      subCategory: "",
                    }));
                  }}
                  className={selectClassName}
                >
                  <option value="">Choose a category</option>
                  {categories.map((category) => (
                    <option key={category.categoryId} value={category.name}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              {Boolean(selectedCategory?.subCategories.length) && (
                <div className="space-y-1.5">
                  <Label htmlFor={`${pfx}-subcat`}>Specialty</Label>
                  <select
                    id={`${pfx}-subcat`}
                    name="subCategory"
                    value={form.subCategory}
                    onChange={(event) =>
                      setField("subCategory", event.target.value)
                    }
                    className={selectClassName}
                  >
                    <option value="">Choose a specialty (optional)</option>
                    {selectedCategory?.subCategories.map((subCategory) => (
                      <option key={subCategory} value={subCategory}>
                        {subCategory}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor={`${pfx}-entity`}>
                  Business type{" "}
                  <span className="text-danger" aria-hidden="true">
                    *
                  </span>
                </Label>
                <select
                  id={`${pfx}-entity`}
                  name="entityType"
                  required
                  disabled={entityTypes.length === 0}
                  value={form.entityType}
                  onChange={(event) =>
                    setField("entityType", event.target.value)
                  }
                  className={selectClassName}
                >
                  <option value="">Choose a business type</option>
                  {entityTypes.map((group) => (
                    <optgroup key={group.country} label={group.country}>
                      {group.types.map((type) => (
                        <option key={`${group.country}-${type}`} value={type}>
                          {type}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={`${pfx}-tagline`}>Short introduction</Label>
                <Input
                  id={`${pfx}-tagline`}
                  name="tagline"
                  maxLength={200}
                  value={form.tagline}
                  onChange={(event) => setField("tagline", event.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={`${pfx}-web`}>Website</Label>
                <Input
                  id={`${pfx}-web`}
                  name="websiteUrl"
                  type="url"
                  inputMode="url"
                  placeholder="https://example.com"
                  value={form.websiteUrl}
                  onChange={(event) =>
                    setField("websiteUrl", event.target.value)
                  }
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor={`${pfx}-desc`}>What do you offer?</Label>
                <Textarea
                  id={`${pfx}-desc`}
                  name="description"
                  rows={3}
                  maxLength={2000}
                  value={form.description}
                  onChange={(event) =>
                    setField("description", event.target.value)
                  }
                  placeholder="Describe your products or services."
                />
                <p className="text-right text-xs text-ink-muted">
                  {form.description.length}/2000
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={`${pfx}-specs`}>Specialities</Label>
                <Input
                  id={`${pfx}-specs`}
                  name="specialities"
                  value={form.specialities}
                  onChange={(event) =>
                    setField("specialities", event.target.value)
                  }
                />
                <p className="text-xs text-ink-muted">
                  Separate entries with commas.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={`${pfx}-keywords`}>Search keywords</Label>
                <Input
                  id={`${pfx}-keywords`}
                  name="keywords"
                  value={form.keywords}
                  onChange={(event) => setField("keywords", event.target.value)}
                />
                <p className="text-xs text-ink-muted">
                  Help members find you. Separate with commas.
                </p>
              </div>
            </div>
          </section>

          <Separator />

          <section aria-labelledby={`${pfx}-address`}>
            <FormSectionHeading
              id={`${pfx}-address`}
              icon={MapPin}
              title="Business address"
              description="Add the primary location members can visit."
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor={`${pfx}-addr1`}>
                  Address line 1{" "}
                  <span className="text-danger" aria-hidden="true">
                    *
                  </span>
                </Label>
                <Input
                  id={`${pfx}-addr1`}
                  name="addressLine1"
                  autoComplete="address-line1"
                  required
                  maxLength={200}
                  value={form.addressLine1}
                  onChange={(event) =>
                    setField("addressLine1", event.target.value)
                  }
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor={`${pfx}-addr2`}>Address line 2</Label>
                <Input
                  id={`${pfx}-addr2`}
                  name="addressLine2"
                  autoComplete="address-line2"
                  maxLength={200}
                  value={form.addressLine2}
                  onChange={(event) =>
                    setField("addressLine2", event.target.value)
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={`${pfx}-city`}>
                  City{" "}
                  <span className="text-danger" aria-hidden="true">
                    *
                  </span>
                </Label>
                <Input
                  id={`${pfx}-city`}
                  name="city"
                  autoComplete="address-level2"
                  required
                  maxLength={80}
                  value={form.city}
                  onChange={(event) => setField("city", event.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={`${pfx}-state`}>
                  State or region{" "}
                  <span className="text-danger" aria-hidden="true">
                    *
                  </span>
                </Label>
                <Input
                  id={`${pfx}-state`}
                  name="state"
                  autoComplete="address-level1"
                  required
                  maxLength={80}
                  value={form.state}
                  onChange={(event) => setField("state", event.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={`${pfx}-country`}>
                  Country{" "}
                  <span className="text-danger" aria-hidden="true">
                    *
                  </span>
                </Label>
                <Input
                  id={`${pfx}-country`}
                  name="country"
                  autoComplete="country-name"
                  required
                  maxLength={80}
                  value={form.country}
                  onChange={(event) => setField("country", event.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={`${pfx}-pin`}>
                  Postal code{" "}
                  <span className="text-danger" aria-hidden="true">
                    *
                  </span>
                </Label>
                <Input
                  id={`${pfx}-pin`}
                  name="pin"
                  autoComplete="postal-code"
                  required
                  minLength={2}
                  maxLength={20}
                  value={form.pin}
                  onChange={(event) => setField("pin", event.target.value)}
                />
              </div>
            </div>
          </section>

          <Separator />

          <section aria-labelledby={`${pfx}-contact`}>
            <FormSectionHeading
              id={`${pfx}-contact`}
              icon={ContactRound}
              title="Contact and privacy"
              description="Choose what other members can see on the listing."
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor={`${pfx}-owner-name`}>
                  Contact name{" "}
                  <span className="text-danger" aria-hidden="true">
                    *
                  </span>
                </Label>
                <Input
                  id={`${pfx}-owner-name`}
                  name="ownerName"
                  autoComplete="name"
                  required
                  minLength={1}
                  maxLength={120}
                  value={form.ownerName}
                  onChange={(event) =>
                    setField("ownerName", event.target.value)
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={`${pfx}-owner-phone`}>
                  Contact phone{" "}
                  <span className="text-danger" aria-hidden="true">
                    *
                  </span>
                </Label>
                <Input
                  id={`${pfx}-owner-phone`}
                  name="ownerPhone"
                  type="tel"
                  autoComplete="tel"
                  required
                  minLength={5}
                  maxLength={24}
                  value={form.ownerPhone}
                  onChange={(event) =>
                    setField("ownerPhone", event.target.value)
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={`${pfx}-owner-email`}>Contact email</Label>
                <Input
                  id={`${pfx}-owner-email`}
                  name="ownerEmail"
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  value={form.ownerEmail}
                  onChange={(event) =>
                    setField("ownerEmail", event.target.value)
                  }
                />
              </div>

              <label className="flex items-start gap-3 sm:col-span-2">
                <input
                  type="checkbox"
                  checked={form.hideOwnerInfo}
                  onChange={(event) =>
                    setField("hideOwnerInfo", event.target.checked)
                  }
                  className="mt-1 size-4 accent-primary"
                />
                <span>
                  <span className="block text-sm font-semibold text-ink">
                    Hide my contact details from the public listing
                  </span>
                  <span className="block text-xs text-ink-muted">
                    You and community admins can still see them.
                  </span>
                </span>
              </label>
            </div>
          </section>

          {businessFields.length > 0 && (
            <>
              <Separator />
              <CustomFieldsEditor
                fields={businessFields}
                values={form.customFields}
                onChange={(value) => setField("customFields", value)}
                title="Additional business details"
                description="Extra listing fields requested by this community."
              />
            </>
          )}

          <Separator />

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
            <Link
              to={cancelTo}
              className={cn(buttonVariants({ variant: "ghost" }))}
            >
              {cancelLabel}
            </Link>
            <Button
              type="submit"
              size="lg"
              disabled={saving || loadingTaxonomies || Boolean(taxonomyError)}
            >
              {saving && <Spinner label="Saving" />}
              {saving ? savingLabel : submitLabel}
            </Button>
          </div>
        </form>
      )}
    </>
  );
}
