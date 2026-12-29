import { useId, useState, type SubmitEvent } from "react";
import { Link } from "react-router";
import { motion } from "framer-motion";
import {
  AlertCircle,
  BookUser,
  Building2,
  CheckCircle2,
  Lock,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { ContactFormSheet } from "../components/ContactFormSheet";
import { ContactImportDialog } from "../components/ContactImportDialog";
import {
  useContactsQuery,
  useCreateContactMutation,
  useDeleteContactMutation,
  useImportContactsMutation,
  useUpdateContactMutation,
} from "../hooks/useContactsQuery";
import { getApiErrorMessage } from "../services/apiClient";
import type { ContactItem } from "../services/contactsApi";
import { useAuthStore } from "../stores/useAuthStore";
import { initialsOf } from "../utils/formatters";

const PAGE_SIZE = 20;

export function ContactsPage({ embedded = false }: { embedded?: boolean }) {
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const isAdmin =
    user?.role === "community_admin" || user?.role === "super_admin";

  const qId = useId();
  const cityId = useId();
  const linkedId = useId();

  const [qInput, setQInput] = useState("");
  const [cityInput, setCityInput] = useState("");
  const [appliedQ, setAppliedQ] = useState("");
  const [appliedCity, setAppliedCity] = useState("");
  const [linkedFilter, setLinkedFilter] = useState<
    "all" | "linked" | "unlinked"
  >("all");
  const [page, setPage] = useState(1);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<ContactItem | null>(
    null,
  );
  const [importOpen, setImportOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const contactsQuery = useContactsQuery({
    accessToken,
    q: appliedQ || undefined,
    city: appliedCity || undefined,
    linked:
      linkedFilter === "linked"
        ? true
        : linkedFilter === "unlinked"
          ? false
          : undefined,
    page,
    limit: PAGE_SIZE,
  });

  const createMutation = useCreateContactMutation(accessToken);
  const updateMutation = useUpdateContactMutation(accessToken);
  const deleteMutation = useDeleteContactMutation(accessToken);
  const importMutation = useImportContactsMutation(accessToken);

  const items = contactsQuery.data?.items ?? [];
  const total = contactsQuery.data?.total ?? 0;
  const linkedOnPage = items.filter((c) => Boolean(c.linkedBusinessId)).length;
  const privateOnPage = items.length - linkedOnPage;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const hasFilters = Boolean(appliedQ || appliedCity || linkedFilter !== "all");

  const handleSearch = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAppliedQ(qInput.trim());
    setAppliedCity(cityInput.trim());
    setPage(1);
  };

  const handleClear = () => {
    setQInput("");
    setCityInput("");
    setAppliedQ("");
    setAppliedCity("");
    setLinkedFilter("all");
    setPage(1);
  };

  const handleDelete = async (contact: ContactItem) => {
    if (
      !window.confirm(
        `Remove "${contact.fullName}" from your phonebook? This can't be undone.`,
      )
    ) {
      return;
    }

    setActionError(null);
    try {
      await deleteMutation.mutateAsync(contact.contactId);
    } catch (err) {
      setActionError(
        getApiErrorMessage(err, "Could not remove this contact right now."),
      );
    }
  };

  return (
    <div
      className={
        embedded
          ? "space-y-5"
          : "mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6 sm:py-8"
      }
    >
      {/* Header + Actions */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="flex flex-col gap-4 rounded-card border border-line/80 bg-surface p-5 shadow-card md:flex-row md:items-center md:justify-between sm:p-6"
      >
        <div className="max-w-2xl">
          <Badge variant="soft" className="mb-2.5">
            <BookUser aria-hidden="true" />
            Private phonebook
          </Badge>
          {embedded ? (
            <h2 className="text-2xl text-ink sm:text-3xl">Contacts</h2>
          ) : (
            <h1 className="text-2xl text-ink sm:text-3xl">Contacts</h1>
          )}
          <p className="mt-1 text-sm text-ink-muted">
            Organize your networking contacts in one private list.{" "}
            {isAdmin
              ? "As a community admin, you can promote any contact into an unclaimed business listing."
              : "Import contacts anytime from a .vcf or .csv export."}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setImportOpen(true)}>
            <Upload aria-hidden="true" />
            Import .vcf / .csv
          </Button>
          <Button
            onClick={() => {
              setEditingContact(null);
              setSheetOpen(true);
            }}
          >
            <Plus aria-hidden="true" />
            Add contact
          </Button>
        </div>
      </motion.section>

      {/* Compact Stats Strip */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-3.5 p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-link">
              <Users aria-hidden="true" className="size-5" />
            </span>
            <div>
              <p className="font-heading text-xl font-bold text-ink">
                {contactsQuery.isPending ? "—" : total}
              </p>
              <p className="text-xs text-ink-muted">Total contacts</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3.5 p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-success-soft text-success">
              <CheckCircle2 aria-hidden="true" className="size-5" />
            </span>
            <div>
              <p className="font-heading text-xl font-bold text-ink">
                {contactsQuery.isPending ? "—" : linkedOnPage}
              </p>
              <p className="text-xs text-ink-muted">Listed (this page)</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3.5 p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface-alt text-ink-muted">
              <Lock aria-hidden="true" className="size-5" />
            </span>
            <div>
              <p className="font-heading text-xl font-bold text-ink">
                {contactsQuery.isPending ? "—" : privateOnPage}
              </p>
              <p className="text-xs text-ink-muted">Private (this page)</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter Bar */}
      <Card>
        <CardContent className="p-4 sm:p-5">
          <search>
            <form
              onSubmit={handleSearch}
              className="grid items-end gap-3 md:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_auto]"
            >
              <div className="space-y-1.5">
                <Label htmlFor={qId}>Search contacts</Label>
                <div className="relative">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-muted"
                  />
                  <Input
                    id={qId}
                    type="search"
                    placeholder="Name, company, phone, tag…"
                    value={qInput}
                    onChange={(event) => setQInput(event.target.value)}
                    className="bg-page pl-10"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={cityId}>City</Label>
                <div className="relative">
                  <MapPin
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-muted"
                  />
                  <Input
                    id={cityId}
                    type="text"
                    placeholder="e.g. Surat"
                    value={cityInput}
                    onChange={(event) => setCityInput(event.target.value)}
                    className="bg-page pl-10"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={linkedId}>Listing status</Label>
                <select
                  id={linkedId}
                  value={linkedFilter}
                  onChange={(event) => {
                    setLinkedFilter(
                      event.target.value as "all" | "linked" | "unlinked",
                    );
                    setPage(1);
                  }}
                  className="flex h-10 w-full rounded-field border border-input bg-page px-3.5 py-2 text-sm text-ink shadow-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
                >
                  <option value="all">All contacts</option>
                  <option value="unlinked">Not listed yet</option>
                  <option value="linked">Linked to listing</option>
                </select>
              </div>

              <div className="flex gap-2">
                <Button type="submit" className="h-10 px-5">
                  <Search aria-hidden="true" />
                  Filter
                </Button>
                {(hasFilters || qInput || cityInput) && (
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-10"
                    onClick={handleClear}
                  >
                    <X aria-hidden="true" />
                    Clear
                  </Button>
                )}
              </div>
            </form>
          </search>
        </CardContent>
      </Card>

      {actionError && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Action failed</AlertTitle>
          <AlertDescription>{actionError}</AlertDescription>
        </Alert>
      )}

      {/* Table / Empty / Loading */}
      {contactsQuery.isPending ? (
        <Card className="p-5">
          <div className="space-y-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="size-9 rounded-xl" />
                <Skeleton className="h-4 flex-1" />
                <Skeleton className="hidden h-4 w-32 sm:block" />
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
            ))}
          </div>
        </Card>
      ) : contactsQuery.error ? (
        <Card>
          <CardContent className="space-y-4 p-6">
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertTitle>Could not load contacts</AlertTitle>
              <AlertDescription>
                {getApiErrorMessage(
                  contactsQuery.error,
                  "Please try loading your phonebook again.",
                )}
              </AlertDescription>
            </Alert>
            <Button
              variant="outline"
              onClick={() => void contactsQuery.refetch()}
            >
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : items.length === 0 ? (
        <Card className="border-dashed shadow-none">
          <CardContent className="grid place-items-center p-10 text-center">
            <span className="grid size-12 place-items-center rounded-2xl bg-primary-soft text-link">
              <BookUser aria-hidden="true" className="size-5" />
            </span>
            <h2 className="mt-4 text-xl text-ink">
              {hasFilters ? "No matching contacts" : "Your phonebook is empty"}
            </h2>
            <p className="mt-1.5 max-w-md text-sm text-ink-muted">
              {hasFilters
                ? "Try clearing a filter to see more contacts."
                : "Add a contact manually or import a .vcf / .csv phonebook file."}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              {hasFilters ? (
                <Button variant="outline" onClick={handleClear}>
                  Clear filters
                </Button>
              ) : (
                <>
                  <Button variant="outline" onClick={() => setImportOpen(true)}>
                    <Upload aria-hidden="true" />
                    Import .vcf / .csv
                  </Button>
                  <Button
                    onClick={() => {
                      setEditingContact(null);
                      setSheetOpen(true);
                    }}
                  >
                    <Plus aria-hidden="true" />
                    Add contact
                  </Button>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-3 text-sm text-ink-muted">
            <p role="status">
              Showing{" "}
              <span className="font-semibold text-ink">{items.length}</span> of{" "}
              <span className="font-semibold text-ink">{total}</span> contact
              {total === 1 ? "" : "s"}
            </p>
          </div>

          <Table>
            <TableHeader>
              <TableRow className="bg-surface-alt/40 hover:bg-surface-alt/40">
                <TableHead scope="col" className="px-5">
                  Contact
                </TableHead>
                <TableHead scope="col">Phone &amp; email</TableHead>
                <TableHead scope="col">Location &amp; tags</TableHead>
                <TableHead scope="col">Status</TableHead>
                <TableHead scope="col" className="px-5 text-right">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((contact) => (
                <TableRow key={contact.contactId}>
                  <TableCell className="whitespace-normal px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <Avatar className="size-9 rounded-xl">
                        <AvatarFallback className="text-xs">
                          {initialsOf(contact.fullName, "C")}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="font-semibold text-ink">
                          {contact.fullName}
                        </p>
                        {(contact.companyName || contact.designation) && (
                          <p className="truncate text-xs text-ink-muted">
                            {[contact.designation, contact.companyName]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        )}
                      </div>
                    </div>
                  </TableCell>

                  <TableCell className="py-3.5 text-sm">
                    <div className="space-y-1">
                      {contact.primaryPhone ? (
                        <a
                          href={`tel:${contact.primaryPhone}`}
                          className="inline-flex items-center gap-1.5 font-medium text-ink hover:text-link"
                        >
                          <Phone
                            aria-hidden="true"
                            className="size-3.5 text-ink-muted"
                          />
                          {contact.primaryPhone}
                        </a>
                      ) : (
                        <span className="text-xs text-ink-muted">No phone</span>
                      )}
                      {contact.emails[0] && (
                        <p className="flex items-center gap-1.5 text-xs text-ink-muted">
                          <Mail aria-hidden="true" className="size-3" />
                          <span>{contact.emails[0]}</span>
                        </p>
                      )}
                    </div>
                  </TableCell>

                  <TableCell className="whitespace-normal py-3.5">
                    {contact.city && (
                      <p className="flex items-center gap-1 text-xs text-ink-muted">
                        <MapPin aria-hidden="true" className="size-3" />
                        {contact.city}
                      </p>
                    )}
                    {contact.tags.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {contact.tags.slice(0, 3).map((tag) => (
                          <Badge
                            key={tag}
                            variant="outline"
                            className="px-2 py-0 text-[11px]"
                          >
                            {tag}
                          </Badge>
                        ))}
                        {contact.tags.length > 3 && (
                          <Badge
                            variant="secondary"
                            className="px-2 py-0 text-[11px]"
                          >
                            +{contact.tags.length - 3}
                          </Badge>
                        )}
                      </div>
                    )}
                  </TableCell>

                  <TableCell className="py-3.5">
                    {contact.linkedBusinessId ? (
                      <Badge variant="success">Listed</Badge>
                    ) : (
                      <Badge variant="secondary">Private contact</Badge>
                    )}
                  </TableCell>

                  <TableCell className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      {isAdmin && !contact.linkedBusinessId && (
                        <Link
                          to={`/businesses/new?mode=on-behalf&contactId=${encodeURIComponent(contact.contactId)}`}
                          className={cn(
                            buttonVariants({ variant: "soft", size: "sm" }),
                            "rounded-full border border-primary/30",
                          )}
                        >
                          <Building2 aria-hidden="true" />
                          Promote to listing
                        </Link>
                      )}
                      <Button
                        variant="outline"
                        size="icon-sm"
                        onClick={() => {
                          setEditingContact(contact);
                          setSheetOpen(true);
                        }}
                        aria-label={`Edit ${contact.fullName}`}
                        title="Edit contact"
                        className="rounded-full"
                      >
                        <Pencil aria-hidden="true" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon-sm"
                        onClick={() => void handleDelete(contact)}
                        disabled={deleteMutation.isPending}
                        aria-label={`Delete ${contact.fullName}`}
                        title="Delete contact"
                        className="rounded-full text-ink-muted hover:text-danger"
                      >
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {totalPages > 1 && (
            <nav
              aria-label="Contacts pagination"
              className="flex items-center justify-between border-t border-line px-5 py-3 text-sm"
            >
              <span className="text-ink-muted">
                Page <strong className="text-ink">{page}</strong> of{" "}
                <strong className="text-ink">{totalPages}</strong>
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </nav>
          )}
        </Card>
      )}

      <ContactFormSheet
        open={sheetOpen}
        contact={editingContact}
        onOpenChange={setSheetOpen}
        onSaveCreate={async (input) => {
          await createMutation.mutateAsync(input);
        }}
        onSaveUpdate={async (contactId, input) => {
          await updateMutation.mutateAsync({ contactId, input });
        }}
      />

      <ContactImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        onImport={(input) => importMutation.mutateAsync(input)}
      />
    </div>
  );
}
