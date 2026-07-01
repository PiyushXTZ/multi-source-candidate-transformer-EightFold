import { describe, it, expect } from "vitest";
import { UnionFind } from "../src/matching/unionFind.js";
import { applyEmailMatching } from "../src/matching/emailIndex.js";
import { applyBucketSimilarity } from "../src/matching/bucketSimilarity.js";
import { runMatching } from "../src/matching/index.js";
import { RawRecord } from "../src/types.js";

describe("Matching & Identity Resolution Tests", () => {
  it("UnionFind correctly clusters elements", () => {
    const uf = new UnionFind();
    uf.add("a");
    uf.add("b");
    uf.add("c");

    uf.union("a", "b");
    expect(uf.find("a")).toBe(uf.find("b"));
    expect(uf.find("a")).not.toBe(uf.find("c"));

    uf.union("b", "c");
    expect(uf.find("a")).toBe(uf.find("c"));
  });

  it("applyEmailMatching resolves exact email matches", () => {
    const records: RawRecord[] = [
      {
        source: "csv",
        source_id: "csv_1",
        name: "Piyush Raj",
        email: "piyush@example.com",
        phone: null,
        company: null,
        title: null,
        location: null,
        links: { linkedin: null, github: null, portfolio: null },
        headline: null,
        skills: [],
        years_experience: null,
        experience: [],
        education: []
      },
      {
        source: "ats_json",
        source_id: "ats_1",
        name: "Piyush N. Raj",
        email: "PIYUSH@example.com",
        phone: null,
        company: null,
        title: null,
        location: null,
        links: { linkedin: null, github: null, portfolio: null },
        headline: null,
        skills: [],
        years_experience: null,
        experience: [],
        education: []
      }
    ];

    const uf = new UnionFind();
    const matched = applyEmailMatching(records, uf);

    expect(matched.has("csv_1")).toBe(true);
    expect(matched.has("ats_1")).toBe(true);
    expect(uf.find("csv_1")).toBe(uf.find("ats_1"));
  });

  it("applyBucketSimilarity fuzzy resolves similar names", () => {
    const records: RawRecord[] = [
      {
        source: "csv",
        source_id: "csv_1",
        name: "Piyush Raj",
        email: null,
        phone: null,
        company: null,
        title: null,
        location: null,
        links: { linkedin: null, github: null, portfolio: null },
        headline: null,
        skills: [],
        years_experience: null,
        experience: [],
        education: []
      },
      {
        source: "ats_json",
        source_id: "ats_1",
        name: "Piyush R Raj",
        email: null,
        phone: null,
        company: null,
        title: null,
        location: null,
        links: { linkedin: null, github: null, portfolio: null },
        headline: null,
        skills: [],
        years_experience: null,
        experience: [],
        education: []
      }
    ];

    const uf = new UnionFind();
    applyBucketSimilarity(records, uf, 0.8);
    expect(uf.find("csv_1")).toBe(uf.find("ats_1"));
  });

  it("runMatching returns structured clusters and possible duplicates", () => {
    const records: RawRecord[] = [
      {
        source: "csv",
        source_id: "csv_1",
        name: "Piyush Raj",
        email: "piyush@example.com",
        phone: null,
        company: null,
        title: null,
        location: null,
        links: { linkedin: null, github: null, portfolio: null },
        headline: null,
        skills: [],
        years_experience: null,
        experience: [],
        education: []
      },
      {
        source: "ats_json",
        source_id: "ats_1",
        name: "Piyush N. Raj",
        email: "piyush@example.com",
        phone: null,
        company: null,
        title: null,
        location: null,
        links: { linkedin: null, github: null, portfolio: null },
        headline: null,
        skills: [],
        years_experience: null,
        experience: [],
        education: []
      },
      {
        source: "github",
        source_id: "github_1",
        name: "Piyush Ray",
        email: null,
        phone: null,
        company: null,
        title: null,
        location: null,
        links: { linkedin: null, github: null, portfolio: null },
        headline: null,
        skills: [],
        years_experience: null,
        experience: [],
        education: []
      }
    ];

    const result = runMatching(records);
    expect(result.clusters.size).toBe(2); // One unified Piyush Raj/Piyush N. Raj, one standalone Piyush Ray
    expect(result.possibleDuplicates.length).toBe(1); // Piyush Raj vs Piyush Ray
  });
});
