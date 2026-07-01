import { RawRecord, CanonicalRecord, TrustMatrix, ProvenanceEntry } from "../types.js";
import { resolveScalarField, unionArrayField, unionEmails, unionPhones } from "./fieldResolver.js";
import { fieldConfidence, overallConfidence } from "./confidence.js";
import { explainField } from "./explain.js";
import { canonicalizeSkill } from "./skillOntology.js";
import { defaultTrustMatrix } from "./trustMatrix.js";

export { defaultTrustMatrix } from "./trustMatrix.js";

function genId(records: RawRecord[]): string {
  const withEmail = records.find(r => r.email);
  if (withEmail?.email) return `cand_${withEmail.email.replace(/[^a-z0-9]/gi, "_")}`;
  return `cand_${records[0].source_id}`;
}

export function buildCanonicalRecord(
  records: RawRecord[],
  matrix: TrustMatrix = defaultTrustMatrix,
  includeExplain = true
): CanonicalRecord {
  const scalarFields = ["name", "company", "title", "location", "headline", "years_experience"] as const;

  const provenance: ProvenanceEntry[] = [];
  const fieldConfidenceMap: Record<string, number> = {};
  const fieldExplainMap: Record<string, string> = {};

  const resolvedName = resolveScalarField(records, "name", matrix);
  const resolvedCompany = resolveScalarField(records, "company", matrix);
  const resolvedTitle = resolveScalarField(records, "title", matrix);
  const resolvedLocation = resolveScalarField(records, "location", matrix);
  const resolvedHeadline = resolveScalarField(records, "headline", matrix);
  const resolvedYears = resolveScalarField(records, "years_experience", matrix);

  const resolvedMap = {
    name: resolvedName,
    company: resolvedCompany,
    title: resolvedTitle,
    location: resolvedLocation,
    headline: resolvedHeadline,
    years_experience: resolvedYears
  };

  for (const field of scalarFields) {
    const resolved = resolvedMap[field];
    fieldConfidenceMap[field] = fieldConfidence(resolved);
    if (resolved.provenance) provenance.push(resolved.provenance);
    if (includeExplain) fieldExplainMap[field] = explainField(field, resolved);
  }

  const rawSkills = unionArrayField(records, "skills");
  const skillSourceMap = new Map<string, Set<RawRecord["source"]>>();
  for (const r of records) {
    for (const s of r.skills) {
      const canon = canonicalizeSkill(s).name;
      if (!skillSourceMap.has(canon)) skillSourceMap.set(canon, new Set());
      skillSourceMap.get(canon)!.add(r.source);
    }
  }

  const skills = Array.from(skillSourceMap.entries()).map(([name, sources]) => {
    const rawConf = Math.min(0.4 + sources.size * 0.2, 1);
    return {
      name,
      confidence: Math.round(rawConf * 100) / 100,
      sources: Array.from(sources)
    };
  });

  fieldConfidenceMap["skills"] = skills.length > 0
    ? Math.round((skills.reduce((a, s) => a + s.confidence, 0) / skills.length) * 100) / 100
    : 0;

  const emails = unionEmails(records);
  const phones = unionPhones(records);
  fieldConfidenceMap["emails"] = emails.length > 0 ? 1 : 0;
  fieldConfidenceMap["phones"] = phones.length > 0 ? 0.8 : 0;

  const linkedin = records.map(r => r.links.linkedin).find(l => !!l) ?? null;
  const github = records.map(r => r.links.github).find(g => !!g) ?? null;
  const portfolio = records.map(r => r.links.portfolio).find(p => !!p) ?? null;

  const links = {
    linkedin,
    github,
    portfolio,
    other: [] as string[]
  };

  const candidate_id = genId(records);

  const experience = [];
  if (resolvedCompany.value || resolvedTitle.value) {
    experience.push({
      company: (resolvedCompany.value as string) ?? null,
      title: (resolvedTitle.value as string) ?? null,
      start: null,
      end: null,
      summary: null
    });
  }

  return {
    candidate_id,
    full_name: (resolvedName.value as string) ?? null,
    emails,
    phones,
    location: {
      city: (resolvedLocation.value as string) ?? null,
      region: null,
      country: null
    },
    links,
    headline: (resolvedHeadline.value as string) ?? null,
    years_experience: (resolvedYears.value as number) ?? null,
    skills,
    experience,
    education: [],
    provenance,
    field_confidence: fieldConfidenceMap,
    field_explain: includeExplain ? fieldExplainMap : undefined,
    overall_confidence: overallConfidence(fieldConfidenceMap),
    source_record_ids: records.map(r => r.source_id)
  };
}
