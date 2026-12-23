import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { IContact } from "../models/contact.model";
import {
  MAX_IMPORT_CONTACTS,
  parseCsvText,
  parsePhonebookImport,
  parseVCardText,
} from "./contact-import.service";
import {
  ListContactsQuerySchema,
  buildContactUpdateOps,
  classifyImportDuplicates,
  sanitizeContact,
} from "./contact.service";

describe("Phase 1 Step 2: contacts CRUD & phonebook import", () => {
  it("parses multi-card vCard (.vcf) files with folded lines, escapes, and skips empty cards", () => {
    const vcf = [
      "\uFEFFBEGIN:VCARD",
      "VERSION:3.0",
      "FN:Aarav Shah",
      "ORG:Narmada Timber\\, LLP;Sales",
      "TITLE:Managing Partner",
      "TEL;TYPE=CELL:+91 98000 00001",
      "TEL;TYPE=WORK:0261-2345678",
      "EMAIL:AARAV@Example.com",
      "URL:https://narmada.example",
      "ADR;TYPE=WORK:;;Plot 12;Surat;Gujarat;395002;India",
      "NOTE:Met at JSGIF\\n Expo",
      "CATEGORIES:Timber,Supplier,Timber",
      "END:VCARD",
      "BEGIN:VCARD",
      "VERSION:3.0",
      "N:Mehta;Rohan;;;",
      "TEL;TYPE=CELL:9800000002",
      "END:VCARD",
      "BEGIN:VCARD",
      "VERSION:3.0",
      "NOTE:Empty card without name or phone",
      "END:VCARD",
    ].join("\r\n");

    const result = parseVCardText(vcf);
    assert.equal(result.records.length, 2);
    assert.equal(result.skipped.length, 1);
    assert.equal(result.skipped[0]?.row, 3);

    const first = result.records[0]!;
    assert.equal(first.fullName, "Aarav Shah");
    assert.equal(first.companyName, "Narmada Timber, LLP");
    assert.equal(first.designation, "Managing Partner");
    assert.equal(first.primaryPhone, "+919800000001");
    assert.equal(first.phones[0]?.type, "mobile");
    assert.equal(first.phones[1]?.type, "landline");
    assert.deepEqual(first.emails, ["aarav@example.com"]);
    assert.equal(first.city, "Surat");
    assert.equal(first.notes, "Met at JSGIF\n Expo");
    assert.deepEqual(first.tags, ["Timber", "Supplier"]);

    assert.equal(result.records[1]?.fullName, "Rohan Mehta");
    assert.equal(result.records[1]?.primaryPhone, "+919800000002");
  });

  it("parses RFC-4180 CSV phonebook exports with header aliases and quoted fields", () => {
    const csv = [
      "\uFEFFFirst Name,Last Name,Mobile,Organization,City,Tags,E-Mail",
      'Kiran,Patel,"98000-00003","Patel, Sons",Pune,"Expo,VIP",KIRAN@EXAMPLE.COM',
      " , , , , , , ",
      " , ,not-a-phone,Unknown Co,Mumbai,,",
      "Meera,Joshi,+91 98000 00004,Joshi Textiles,Ahmedabad,,",
    ].join("\n");

    const result = parseCsvText(csv);
    assert.equal(result.records.length, 2);
    assert.equal(result.skipped.length, 1);
    assert.equal(result.skipped[0]?.row, 4);

    assert.equal(result.records[0]?.fullName, "Kiran Patel");
    assert.equal(result.records[0]?.primaryPhone, "+919800000003");
    assert.equal(result.records[0]?.companyName, "Patel, Sons");
    assert.deepEqual(result.records[0]?.tags, ["Expo", "VIP"]);
    assert.deepEqual(result.records[0]?.emails, ["kiran@example.com"]);
    assert.equal(result.records[1]?.city, "Ahmedabad");
  });

  it("enforces MAX_IMPORT_CONTACTS batch cap", () => {
    const rows = ["name,phone"];
    for (let i = 0; i <= MAX_IMPORT_CONTACTS; i += 1) {
      rows.push(`User ${i},+919800${String(i).padStart(6, "0")}`);
    }
    assert.throws(
      () => parsePhonebookImport("csv", rows.join("\n")),
      /Import up to 500 contacts/,
    );
  });

  it("flags duplicate_existing and duplicate_in_file by normalized phone", () => {
    const classified = classifyImportDuplicates(
      [
        {
          fullName: "Existing User",
          primaryPhone: "98000-00001",
          phones: [],
          emails: [],
          tags: [],
        },
        {
          fullName: "Fresh User",
          primaryPhone: "+919800000002",
          phones: [],
          emails: [],
          tags: [],
        },
        {
          fullName: "Repeat In File",
          primaryPhone: "09800000002",
          phones: [],
          emails: [],
          tags: [],
        },
        {
          fullName: "No Phone User",
          phones: [],
          emails: [],
          tags: [],
        },
      ],
      ["+91 98000 00001"],
    );

    assert.deepEqual(
      classified.map((c) => c.status),
      ["duplicate_existing", "new", "duplicate_in_file", "new"],
    );
  });

  it("moves cleared optional strings to $unset in buildContactUpdateOps", () => {
    const ops = buildContactUpdateOps(
      {
        fullName: "Updated Name",
        companyName: "",
        primaryPhone: "",
        notes: "",
        tags: ["VIP", "VIP", "JSG"],
      },
      [],
    );

    assert.deepEqual(ops.$set, {
      fullName: "Updated Name",
      tags: ["VIP", "JSG"],
    });
    assert.deepEqual(ops.$unset, {
      primaryPhone: 1,
      companyName: 1,
      notes: 1,
    });

    assert.deepEqual(buildContactUpdateOps({}, []), {});
  });

  it("strips embedding and preserves owner-scoped DTO fields in sanitizeContact", () => {
    const contact = {
      contactId: "cnt_1",
      communityId: "comm_jsgif_01",
      ownerUid: "usr_owner",
      isExternalBusiness: true,
      fullName: "Aarav Shah",
      phones: [{ number: "+919800000001", type: "mobile" }],
      emails: ["aarav@example.com"],
      tags: ["VIP"],
      recentInteractions: [],
      visibility: "private",
      customFields: {},
      embedding: [0.1, 0.2],
    } as unknown as IContact;

    const dto = sanitizeContact(contact);
    assert.equal(dto.contactId, "cnt_1");
    assert.equal("embedding" in dto, false);

    const parsedQuery = ListContactsQuerySchema.parse({});
    assert.equal(parsedQuery.page, 1);
    assert.equal(parsedQuery.limit, 20);
  });
});
