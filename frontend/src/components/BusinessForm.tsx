import { useEffect, useState, type FormEvent } from "react";
import {
  Building2,
  ContactRound,
  MapPin,
  type LucideIcon,
} from "lucide-react";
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
import { Alert } from "./ui/Alert";
import { Button, ButtonLink } from "./ui/Button";
import { Spinner } from "./ui/Spinner";
import { TextField } from "./ui/TextField";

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
    <div className="mb-5 flex items-start gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-link">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <div>
        <h2 id={id} className="text-xl text-ink">
          {title}
        </h2>
        <p className="mt-1 text-sm text-ink-muted">{description}</p>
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

/** Shared create/edit business listing form with community taxonomies and custom fields. */
export function BusinessForm({
  initialValues,
  submitLabel,
  savingLabel,
  cancelTo = "/dashboard",
  cancelLabel = "Back to dashboard",
  errorTitle = "We couldn’t save this listing",
  onSubmit,
}: BusinessFormProps) {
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

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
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
        <div className="mb-6">
          <Alert tone="error" title={errorTitle}>
            {error}
          </Alert>
        </div>
      )}
      {taxonomyError && (
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex-1">
            <Alert tone="error" title="Business options didn’t load">
              {taxonomyError}
            </Alert>
          </div>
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
        <p className="flex items-center gap-3 py-8 text-ink-muted">
          <Spinner label="Loading business options" />
          Loading community categories…
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-8">
          <section aria-labelledby="business-basics-heading">
            <FormSectionHeading
              id="business-basics-heading"
              icon={Building2}
              title="Business details"
              description="Choose the closest match. You can refine your listing later."
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                label="Business name"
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
              <div>
                <label
                  htmlFor="business-category"
                  className="block text-sm font-semibold text-ink"
                >
                  Category{" "}
                  <span className="text-danger" aria-hidden="true">
                    *
                  </span>
                </label>
                <select
                  id="business-category"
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
                  className="mt-1.5 w-full rounded-field border border-line bg-surface px-3.5 py-2.5 text-base text-ink disabled:opacity-60"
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
                <div>
                  <label
                    htmlFor="business-subcategory"
                    className="block text-sm font-semibold text-ink"
                  >
                    Specialty
                  </label>
                  <select
                    id="business-subcategory"
                    name="subCategory"
                    value={form.subCategory}
                    onChange={(event) =>
                      setField("subCategory", event.target.value)
                    }
                    className="mt-1.5 w-full rounded-field border border-line bg-surface px-3.5 py-2.5 text-base text-ink"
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
              <div>
                <label
                  htmlFor="business-entity-type"
                  className="block text-sm font-semibold text-ink"
                >
                  Business type{" "}
                  <span className="text-danger" aria-hidden="true">
                    *
                  </span>
                </label>
                <select
                  id="business-entity-type"
                  name="entityType"
                  required
                  disabled={entityTypes.length === 0}
                  value={form.entityType}
                  onChange={(event) =>
                    setField("entityType", event.target.value)
                  }
                  className="mt-1.5 w-full rounded-field border border-line bg-surface px-3.5 py-2.5 text-base text-ink disabled:opacity-60"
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
              <TextField
                label="Short introduction"
                name="tagline"
                maxLength={200}
                value={form.tagline}
                onChange={(event) => setField("tagline", event.target.value)}
              />
              <TextField
                label="Website"
                name="websiteUrl"
                type="url"
                inputMode="url"
                placeholder="https://example.com"
                value={form.websiteUrl}
                onChange={(event) =>
                  setField("websiteUrl", event.target.value)
                }
              />
              <div className="sm:col-span-2">
                <label
                  htmlFor="business-description"
                  className="block text-sm font-semibold text-ink"
                >
                  What do you offer?
                </label>
                <textarea
                  id="business-description"
                  name="description"
                  rows={4}
                  maxLength={2000}
                  value={form.description}
                  onChange={(event) =>
                    setField("description", event.target.value)
                  }
                  className="mt-1.5 w-full rounded-field border border-line bg-surface px-3.5 py-2.5 text-base text-ink placeholder:text-ink-muted/70"
                  placeholder="Describe your products or services."
                />
                <p className="mt-1 text-right text-xs text-ink-muted">
                  {form.description.length}/2000
                </p>
              </div>
              <TextField
                label="Specialities"
                name="specialities"
                hint="Separate entries with commas."
                value={form.specialities}
                onChange={(event) =>
                  setField("specialities", event.target.value)
                }
              />
              <TextField
                label="Search keywords"
                name="keywords"
                hint="Help members find you. Separate entries with commas."
                value={form.keywords}
                onChange={(event) => setField("keywords", event.target.value)}
              />
            </div>
          </section>

          <section
            aria-labelledby="business-address-heading"
            className="border-t border-line pt-7"
          >
            <FormSectionHeading
              id="business-address-heading"
              icon={MapPin}
              title="Business address"
              description="Add the primary location members can visit."
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <TextField
                  label="Address line 1"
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
              <div className="sm:col-span-2">
                <TextField
                  label="Address line 2"
                  name="addressLine2"
                  autoComplete="address-line2"
                  maxLength={200}
                  value={form.addressLine2}
                  onChange={(event) =>
                    setField("addressLine2", event.target.value)
                  }
                />
              </div>
              <TextField
                label="City"
                name="city"
                autoComplete="address-level2"
                required
                maxLength={80}
                value={form.city}
                onChange={(event) => setField("city", event.target.value)}
              />
              <TextField
                label="State or region"
                name="state"
                autoComplete="address-level1"
                required
                maxLength={80}
                value={form.state}
                onChange={(event) => setField("state", event.target.value)}
              />
              <TextField
                label="Country"
                name="country"
                autoComplete="country-name"
                required
                maxLength={80}
                value={form.country}
                onChange={(event) => setField("country", event.target.value)}
              />
              <TextField
                label="Postal code"
                name="pin"
                autoComplete="postal-code"
                required
                minLength={2}
                maxLength={20}
                value={form.pin}
                onChange={(event) => setField("pin", event.target.value)}
              />
            </div>
          </section>

          <section
            aria-labelledby="business-contact-heading"
            className="border-t border-line pt-7"
          >
            <FormSectionHeading
              id="business-contact-heading"
              icon={ContactRound}
              title="Contact and privacy"
              description="Choose what other members can see on the listing."
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                label="Contact name"
                name="ownerName"
                autoComplete="name"
                required
                minLength={1}
                maxLength={120}
                value={form.ownerName}
                onChange={(event) => setField("ownerName", event.target.value)}
              />
              <TextField
                label="Contact phone"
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
              <TextField
                label="Contact email"
                name="ownerEmail"
                type="email"
                autoComplete="email"
                maxLength={254}
                value={form.ownerEmail}
                onChange={(event) =>
                  setField("ownerEmail", event.target.value)
                }
              />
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
                  <span className="font-semibold text-ink">
                    Hide my contact details from the public listing
                  </span>
                  <span className="mt-1 block text-sm text-ink-muted">
                    You and community admins can still see them.
                  </span>
                </span>
              </label>
            </div>
          </section>

          {businessFields.length > 0 && (
            <div className="border-t border-line pt-7">
              <CustomFieldsEditor
                fields={businessFields}
                values={form.customFields}
                onChange={(value) => setField("customFields", value)}
                title="Additional business details"
                description="Extra listing fields requested by this community."
              />
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-line pt-6 sm:flex-row sm:justify-between">
            <ButtonLink to={cancelTo} variant="ghost">
              {cancelLabel}
            </ButtonLink>
            <Button
              type="submit"
              size="lg"
              loading={saving}
              disabled={loadingTaxonomies || Boolean(taxonomyError)}
            >
              {saving ? savingLabel : submitLabel}
            </Button>
          </div>
        </form>
      )}
    </>
  );
}
