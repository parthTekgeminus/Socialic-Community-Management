import { useId, useState, type ChangeEvent } from "react";
import { AlertCircle, CheckCircle2, FileUp, Info, Upload } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { getApiErrorMessage } from "../services/apiClient";
import type {
  ContactImportFormat,
  ContactImportItemStatus,
  ImportContactsInput,
  ImportContactsResult,
} from "../services/contactsApi";
import { splitCommaList } from "../utils/businessForm";

const STATUS_BADGE: Record<
  ContactImportItemStatus,
  { label: string; variant: "success" | "secondary" | "soft" }
> = {
  new: { label: "Ready", variant: "success" },
  duplicate_existing: { label: "Already saved", variant: "secondary" },
  duplicate_in_file: { label: "Duplicate in file", variant: "soft" },
};

const MAX_FILE_BYTES = 1_500_000;

function detectFormatFromName(filename: string): ContactImportFormat | null {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".vcf") || lower.endsWith(".vcard")) return "vcf";
  if (lower.endsWith(".csv")) return "csv";
  return null;
}

function ImportWizardInner({
  onImport,
  onClose,
}: {
  onImport: (input: ImportContactsInput) => Promise<ImportContactsResult>;
  onClose: () => void;
}) {
  const pfx = useId();
  const [sourceTab, setSourceTab] = useState<"file" | "paste">("file");
  const [format, setFormat] = useState<ContactImportFormat>("vcf");
  const [fileName, setFileName] = useState<string>("");
  const [content, setContent] = useState<string>("");
  const [metAt, setMetAt] = useState<string>("");
  const [tagsText, setTagsText] = useState<string>("");
  const [preview, setPreview] = useState<ImportContactsResult | null>(null);
  const [completed, setCompleted] = useState<ImportContactsResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setPreview(null);
    setError(null);
    if (!file) return;

    if (file.size > MAX_FILE_BYTES) {
      setError("Please select a file smaller than 1.5 MB.");
      event.target.value = "";
      return;
    }

    const detected = detectFormatFromName(file.name);
    if (!detected) {
      setError("Unsupported file type. Upload a .vcf (vCard) or .csv file.");
      event.target.value = "";
      return;
    }

    const text = await file.text();
    setFormat(detected);
    setFileName(file.name);
    setContent(text);
  };

  const buildPayload = (dryRun: boolean): ImportContactsInput => ({
    format,
    content,
    metAt: metAt.trim() || undefined,
    tags: splitCommaList(tagsText).slice(0, 20),
    dryRun,
  });

  const handlePreview = async () => {
    if (!content.trim()) {
      setError("Upload a .vcf/.csv file or paste contact records first.");
      return;
    }

    setWorking(true);
    setError(null);
    try {
      const result = await onImport(buildPayload(true));
      setPreview(result);
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not preview this import file."));
    } finally {
      setWorking(false);
    }
  };

  const handleCommit = async () => {
    if (!preview) return;
    setWorking(true);
    setError(null);
    try {
      const result = await onImport(buildPayload(false));
      setCompleted(result);
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not import these contacts."));
    } finally {
      setWorking(false);
    }
  };

  if (completed) {
    return (
      <div className="space-y-4 py-2 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-success-soft text-success">
          <CheckCircle2 aria-hidden="true" className="size-6" />
        </span>
        <div>
          <h3 className="font-heading text-xl font-bold text-ink">
            Imported {completed.summary.imported} contact
            {completed.summary.imported === 1 ? "" : "s"}
          </h3>
          <p className="mt-1 text-sm text-ink-muted">
            {completed.summary.duplicateExisting > 0
              ? `${completed.summary.duplicateExisting} already saved · `
              : ""}
            {completed.summary.duplicateInFile > 0
              ? `${completed.summary.duplicateInFile} duplicate in file · `
              : ""}
            {completed.summary.skipped > 0
              ? `${completed.summary.skipped} skipped`
              : "All valid new records were saved."}
          </p>
        </div>
        <div className="flex justify-center">
          <Button onClick={onClose}>Done</Button>
        </div>
      </div>
    );
  }

  const readyCount = preview
    ? preview.items.filter((item) => item.status === "new").length
    : 0;

  return (
    <div className="space-y-5">
      {error && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Import issue</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {!preview ? (
        <>
          <Tabs
            value={sourceTab}
            onValueChange={(value) => {
              setSourceTab(value as "file" | "paste");
              setError(null);
            }}
          >
            <TabsList className="w-full">
              <TabsTrigger value="file" className="flex-1">
                Upload file
              </TabsTrigger>
              <TabsTrigger value="paste" className="flex-1">
                Paste text
              </TabsTrigger>
            </TabsList>

            <TabsContent value="file" className="mt-3">
              <label
                htmlFor={`${pfx}-file`}
                className="flex cursor-pointer flex-col items-center justify-center rounded-field border border-dashed border-line bg-page px-4 py-8 text-center transition hover:border-primary/50 hover:bg-surface-alt/50"
              >
                <FileUp aria-hidden="true" className="size-8 text-link" />
                <span className="mt-2 text-sm font-semibold text-ink">
                  {fileName || "Choose a .vcf or .csv file"}
                </span>
                <span className="mt-1 text-xs text-ink-muted">
                  Up to 500 contacts (max 1.5 MB). Duplicates are flagged before
                  saving.
                </span>
                <input
                  id={`${pfx}-file`}
                  type="file"
                  accept=".vcf,.vcard,.csv,text/vcard,text/csv"
                  className="sr-only"
                  onChange={(event) => void handleFileChange(event)}
                />
              </label>
            </TabsContent>

            <TabsContent value="paste" className="mt-3 space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor={`${pfx}-fmt`}>Format</Label>
                <select
                  id={`${pfx}-fmt`}
                  value={format}
                  onChange={(event) => {
                    setFormat(event.target.value as ContactImportFormat);
                    setPreview(null);
                  }}
                  className="flex h-10 w-full rounded-field border border-input bg-surface px-3.5 py-2 text-sm text-ink"
                >
                  <option value="vcf">vCard (.vcf)</option>
                  <option value="csv">CSV (.csv)</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`${pfx}-paste`}>Contact records</Label>
                <Textarea
                  id={`${pfx}-paste`}
                  rows={6}
                  value={content}
                  onChange={(event) => {
                    setContent(event.target.value);
                    setFileName("");
                    setPreview(null);
                  }}
                  placeholder={
                    format === "csv"
                      ? "full_name,primary_phone,company,city\nAarav Shah,+919800000001,Narmada Timber,Surat"
                      : "BEGIN:VCARD\nVERSION:3.0\nFN:Aarav Shah\nTEL:+919800000001\nEND:VCARD"
                  }
                  className="font-mono text-xs"
                />
              </div>
            </TabsContent>
          </Tabs>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={`${pfx}-met`}>Met at (optional)</Label>
              <Input
                id={`${pfx}-met`}
                placeholder="e.g. Surat Expo 2026"
                maxLength={120}
                value={metAt}
                onChange={(event) => setMetAt(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`${pfx}-tags`}>Apply tags (optional)</Label>
              <Input
                id={`${pfx}-tags`}
                placeholder="expo, supplier"
                value={tagsText}
                onChange={(event) => setTagsText(event.target.value)}
              />
              <p className="text-xs text-ink-muted">Comma-separated</p>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={() => void handlePreview()}
              disabled={working || !content.trim()}
            >
              {working ? (
                <Spinner label="Previewing" />
              ) : (
                <Upload aria-hidden="true" />
              )}
              Preview import
            </Button>
          </div>
        </>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-field border border-line bg-page p-3">
              <p className="text-xs font-medium text-ink-muted">Parsed</p>
              <p className="mt-1 font-heading text-xl font-bold text-ink">
                {preview.summary.parsed}
              </p>
            </div>
            <div className="rounded-field border border-success/30 bg-success-soft/50 p-3">
              <p className="text-xs font-medium text-success">New to save</p>
              <p className="mt-1 font-heading text-xl font-bold text-success">
                {readyCount}
              </p>
            </div>
            <div className="rounded-field border border-line bg-page p-3">
              <p className="text-xs font-medium text-ink-muted">Duplicates</p>
              <p className="mt-1 font-heading text-xl font-bold text-ink">
                {preview.summary.duplicateExisting +
                  preview.summary.duplicateInFile}
              </p>
            </div>
            <div className="rounded-field border border-line bg-page p-3">
              <p className="text-xs font-medium text-ink-muted">Skipped</p>
              <p className="mt-1 font-heading text-xl font-bold text-ink">
                {preview.summary.skipped}
              </p>
            </div>
          </div>

          {preview.items.length > 0 ? (
            <div className="max-h-64 overflow-y-auto rounded-field border border-line">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col">Name</TableHead>
                    <TableHead scope="col">Phone</TableHead>
                    <TableHead scope="col">Company</TableHead>
                    <TableHead scope="col">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {preview.items.slice(0, 100).map((item, idx) => {
                    const badge = STATUS_BADGE[item.status];
                    return (
                      <TableRow key={`${item.record.fullName}-${idx}`}>
                        <TableCell className="font-medium text-ink">
                          {item.record.fullName}
                        </TableCell>
                        <TableCell className="text-ink-muted">
                          {item.record.primaryPhone ?? "—"}
                        </TableCell>
                        <TableCell className="text-ink-muted">
                          {item.record.companyName ?? "—"}
                        </TableCell>
                        <TableCell>
                          <Badge variant={badge.variant}>{badge.label}</Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              {preview.items.length > 100 && (
                <p className="border-t border-line px-3 py-2 text-xs text-ink-muted">
                  Showing first 100 of {preview.items.length} parsed records.
                </p>
              )}
            </div>
          ) : (
            <Alert variant="info">
              <Info aria-hidden="true" />
              <AlertTitle>No valid contacts found</AlertTitle>
              <AlertDescription>
                Check your file format and make sure each row has a name or
                valid phone number.
              </AlertDescription>
            </Alert>
          )}

          {preview.skipped.length > 0 && (
            <Alert variant="info">
              <Info aria-hidden="true" />
              <AlertTitle>{preview.skipped.length} skipped row(s)</AlertTitle>
              <AlertDescription>
                {preview.skipped
                  .slice(0, 3)
                  .map((row) => `Row ${row.row}: ${row.reason}`)
                  .join(" · ")}
              </AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-between">
            <Button
              variant="outline"
              onClick={() => setPreview(null)}
              disabled={working}
            >
              Back
            </Button>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button variant="ghost" onClick={onClose} disabled={working}>
                Cancel
              </Button>
              <Button
                onClick={() => void handleCommit()}
                disabled={working || readyCount === 0}
              >
                {working && <Spinner label="Importing" />}
                Import {readyCount} new contact{readyCount === 1 ? "" : "s"}
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function ContactImportDialog({
  open,
  onOpenChange,
  onImport,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImport: (input: ImportContactsInput) => Promise<ImportContactsResult>;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] w-[min(46rem,calc(100%-2rem))] max-w-none overflow-y-auto rounded-card border border-line bg-surface p-6 sm:max-w-2xl">
        <DialogHeader className="pr-8">
          <DialogTitle className="font-heading text-xl font-bold text-ink">
            Import phonebook
          </DialogTitle>
          <DialogDescription className="text-sm text-ink-muted">
            Import contacts from a vCard (.vcf) or CSV file. Existing numbers
            are flagged before anything is saved.
          </DialogDescription>
        </DialogHeader>
        {open && (
          <ImportWizardInner
            onImport={onImport}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
