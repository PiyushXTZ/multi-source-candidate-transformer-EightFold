import { RawRecord, TrustMatrix, ProvenanceEntry } from "../types.js";
import { trustWeight } from "./trustMatrix.js";

export interface ResolvedField<T> {
  value: T | null;
  source: RawRecord["source"] | null;
  weight: number;
  agreeingCount: number;
  conflict: boolean;
  provenance: ProvenanceEntry | null;
}

export function resolveScalarField<K extends string>(
  records: RawRecord[],
  field: K,
  matrix: TrustMatrix,
  method = "trust_matrix"
): ResolvedField<string | number> {
  const candidates = records
    .map(r => ({ value: (r as any)[field], source: r.source }))
    .filter(c => c.value !== null && c.value !== undefined && c.value !== "");

  if (candidates.length === 0) {
    return { value: null, source: null, weight: 0, agreeingCount: 0, conflict: false, provenance: null };
  }

  const distinctValues = new Set(candidates.map(c => String(c.value).trim().toLowerCase()));
  const conflict = distinctValues.size > 1;

  let best = candidates[0];
  let bestWeight = trustWeight(matrix, field, best.source);
  for (const c of candidates.slice(1)) {
    const w = trustWeight(matrix, field, c.source);
    if (w > bestWeight) {
      best = c;
      bestWeight = w;
    }
  }

  const agreeingCount = candidates.filter(
    c => String(c.value).trim().toLowerCase() === String(best.value).trim().toLowerCase()
  ).length;

  return {
    value: best.value,
    source: best.source,
    weight: bestWeight,
    agreeingCount,
    conflict,
    provenance: { field, source: best.source, method }
  };
}

export function unionArrayField(records: RawRecord[], field: "skills"): string[] {
  const set = new Set<string>();
  for (const r of records) {
    const arr = (r as any)[field];
    if (Array.isArray(arr)) {
      arr.forEach((v: string) => {
        if (v && v.trim()) set.add(v.trim());
      });
    }
  }
  return Array.from(set);
}

export function unionEmails(records: RawRecord[]): string[] {
  const set = new Set<string>();
  for (const r of records) {
    if (r.email) set.add(r.email.toLowerCase().trim());
  }
  return Array.from(set);
}

export function unionPhones(records: RawRecord[]): string[] {
  const set = new Set<string>();
  for (const r of records) {
    if (r.phone) set.add(r.phone.trim());
  }
  return Array.from(set);
}
