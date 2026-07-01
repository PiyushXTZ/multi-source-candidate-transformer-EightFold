import { describe, it, expect } from "vitest";
import { buildCanonicalRecord } from "../src/merge/index.js";
import { canonicalizeSkill } from "../src/merge/skillOntology.js";
import { defaultTrustMatrix } from "../src/merge/trustMatrix.js";
import { RawRecord } from "../src/types.js";

describe("Merging & Conflict Resolution Tests", () => {
  it("canonicalizeSkill handles direct matches, aliases, and fuzzy fallback", () => {
    expect(canonicalizeSkill("TS").name).toBe("TypeScript");
    expect(canonicalizeSkill("typescript").name).toBe("TypeScript");
    expect(canonicalizeSkill("ReactJS").name).toBe("React");
    expect(canonicalizeSkill("Python3", 0.75).name).toBe("Python");
    expect(canonicalizeSkill("custom-weird-skill").name).toBe("custom-weird-skill");
  });

  it("buildCanonicalRecord resolves fields using highest trust weight", () => {
    const records: RawRecord[] = [
      {
        source: "csv",
        source_id: "csv_1",
        name: "Piyush Raj",
        email: "piyush@example.com",
        phone: null,
        company: "Google LLC",
        title: "Software Engineer",
        location: "SF",
        links: { linkedin: null, github: null, portfolio: null },
        headline: null,
        skills: ["JS", "React"],
        years_experience: 3,
        experience: [],
        education: []
      },
      {
        source: "ats_json",
        source_id: "ats_1",
        name: "Piyush Nishad Raj",
        email: "piyush@example.com",
        phone: "1234567890",
        company: "Google",
        title: "Senior Engineer",
        location: "San Francisco, CA",
        links: { linkedin: null, github: null, portfolio: null },
        headline: "Software Engineer",
        skills: ["Node.js"],
        years_experience: 5,
        experience: [],
        education: []
      }
    ];

    const merged = buildCanonicalRecord(records, defaultTrustMatrix, true);

    // ATS has higher trust for name, title, years_experience, location
    expect(merged.full_name).toBe("Piyush Nishad Raj"); // ats_json (90) > csv (80)
    expect(merged.years_experience).toBe(5); // ats_json (90) > csv (70)
    expect(merged.location.city).toBe("San Francisco, CA"); // ats_json (70) > csv (60)
    expect(merged.phones).toContain("1234567890");

    // Check aggregated skills
    const skillNames = merged.skills.map(s => s.name);
    expect(skillNames).toContain("JavaScript");
    expect(skillNames).toContain("React");
    expect(skillNames).toContain("Node.js");

    // Check provenance
    const titleProv = merged.provenance.find(p => p.field === "title");
    expect(titleProv?.source).toBe("ats_json");

    // Check explainability is present
    expect(merged.field_explain?.title).toContain("highest trust weight");
  });
});
