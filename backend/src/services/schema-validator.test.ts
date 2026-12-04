import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  compileCustomFieldsValidator,
  stripNullishFields,
} from "./schema-validator.service";

describe("schema-validator.service", () => {
  it("validates JSGIF custom fields strictly per community schema", () => {
    const validator = compileCustomFieldsValidator([
      {
        key: "gstNumber",
        label: "GSTIN",
        type: "text",
        pattern: "^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]{3}$",
      },
      {
        key: "bloodGroup",
        label: "Blood Group",
        type: "select",
        options: ["A+", "B+", "O+"],
      },
      { key: "interests", label: "Interests", type: "tags" },
    ]);

    const valid = validator.parse({
      gstNumber: "24AABCU9603R1ZM",
      bloodGroup: "O+",
      interests: ["Teak", "Packaging"],
    });
    assert.equal(valid.gstNumber, "24AABCU9603R1ZM");

    assert.throws(() => validator.parse({ gstNumber: "INVALID" }), /GSTIN format is invalid/);
    assert.throws(
      () => validator.parse({ unknownInjectedKey: "hack" }),
      /Unrecognized key/
    );
  });

  it("strips null, undefined, and empty-string fields before DB write", () => {
    const cleaned = stripNullishFields({
      firstName: "Aarav",
      email: null,
      alternatePhone: "",
      designation: undefined,
      isVerified: false,
    });
    assert.deepEqual(cleaned, { firstName: "Aarav", isVerified: false });
  });
});
