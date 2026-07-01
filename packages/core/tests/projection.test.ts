import { describe, it, expect } from "vitest";
import { projectRecord, validateProjectedRecord, normalizePhoneE164 } from "../src/projection/index.js";
import { normalizeDateYYYYMM, normalizeCountryISO2 } from "../src/projection/normalizers.js";
import { CanonicalRecord, ProjectionConfig } from "../src/types.js";

describe("Schema Projection Tests", () => {
  it("normalizers format phone, date, and country correctly", () => {
    expect(normalizePhoneE164("123-456-7890")).toBe("+11234567890");
    expect(normalizePhoneE164("+44 7911 123456")).toBe("+447911123456");
    expect(normalizeDateYYYYMM("2026-06-30T19:37:04.000Z")).toBe("2026-06");
    expect(normalizeDateYYYYMM("July 2, 2026")).toBe("2026-07");
    expect(normalizeCountryISO2("United States")).toBe("US");
    expect(normalizeCountryISO2("India")).toBe("IN");
  });

  it("projectRecord maps paths and normalizes values", () => {
    const canonical: CanonicalRecord = {
      candidate_id: "cand_1",
      full_name: "Piyush Nishad Raj",
      emails: ["piyush@example.com"],
      phones: ["1234567890"],
      location: { city: "SF", region: null, country: null },
      links: { linkedin: null, github: "https://github.com/PiyushXTZ", portfolio: null, other: [] },
      headline: "Developer",
      years_experience: 4,
      skills: [
        { name: "TypeScript", confidence: 0.8, sources: ["csv"] }
      ],
      experience: [],
      education: [],
      provenance: [],
      field_confidence: { name: 0.9 },
      overall_confidence: 0.9,
      source_record_ids: []
    };

    const config: ProjectionConfig = {
      fields: [
        { path: "name", from: "full_name", type: "string", required: true },
        { path: "contact.email", from: "emails[0]", type: "string" },
        { path: "contact.phone", from: "phones[0]", type: "string", normalize: "E164" },
        { path: "github", from: "links.github", type: "string" },
        { path: "skills", from: "skills", type: "array" },
        { path: "skillsList", from: "skills[].name", type: "array" }
      ],
      include_confidence: true,
      include_provenance: false,
      include_explain: false,
      on_missing: "null"
    };

    const projected = projectRecord(canonical, config);

    expect(projected.name).toBe("Piyush Nishad Raj");
    expect((projected.contact as any).email).toBe("piyush@example.com");
    expect((projected.contact as any).phone).toBe("+11234567890");
    expect(projected.github).toBe("https://github.com/PiyushXTZ");
    expect(Array.isArray(projected.skills)).toBe(true);
    expect((projected.skillsList as string[])[0]).toBe("TypeScript");
    expect(projected._confidence).toBeDefined();
  });

  it("validateProjectedRecord highlights type and presence violations", () => {
    const config: ProjectionConfig = {
      fields: [
        { path: "name", type: "string", required: true },
        { path: "age", type: "number", required: true }
      ],
      include_confidence: false,
      include_provenance: false,
      include_explain: false,
      on_missing: "null"
    };

    const invalid = {
      name: "Piyush",
      age: "not-a-number"
    };

    const val = validateProjectedRecord(invalid, config);
    expect(val.success).toBe(false);
    expect(val.errors.length).toBe(1);
    expect(val.errors[0]).toContain("must be a number");
  });
});
