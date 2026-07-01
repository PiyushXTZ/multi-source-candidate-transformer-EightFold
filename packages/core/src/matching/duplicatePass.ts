import { distance } from "fastest-levenshtein";
import { RawRecord, PossibleDuplicate } from "../types.js";

function similarity(a: string, b: string): number {
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  const d = distance(a.toLowerCase(), b.toLowerCase());
  return 1 - d / maxLen;
}

function stringsOverlap(s1: string | null, s2: string | null): boolean {
  if (!s1 || !s2) return false;
  const a = s1.trim().toLowerCase();
  const b = s2.trim().toLowerCase();
  if (a.includes(b) || b.includes(a)) return true;
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return true;
  const d = distance(a, b);
  return (1 - d / maxLen) >= 0.6;
}

function locationsOverlap(l1: string | null, l2: string | null): boolean {
  if (!l1 || !l2) return false;
  const a = l1.trim().toLowerCase();
  const b = l2.trim().toLowerCase();
  if (a.includes(b) || b.includes(a)) return true;
  if ((a === "ny" || a === "new york") && (b === "ny" || b === "new york")) return true;
  if ((a === "sf" || a === "san francisco") && (b === "sf" || b === "san francisco")) return true;
  return false;
}

function lastNameKey(name: string | null): string | null {
  if (!name) return null;
  const parts = name.trim().toLowerCase().split(/\s+/);
  if (parts.length === 0) return null;
  const last = parts[parts.length - 1];
  return last.length > 0 ? last[0] : null;
}

export function findPossibleDuplicates(
  clusters: Map<string, RawRecord[]>,
  looseThreshold = 0.55,
  strictThreshold = 0.85
): PossibleDuplicate[] {
  const reps: { clusterId: string; record: RawRecord }[] = [];

  for (const [clusterId, recs] of clusters.entries()) {
    const withName = recs.find(r => r.name);
    if (withName) reps.push({ clusterId, record: withName });
  }

  const duplicates: PossibleDuplicate[] = [];
  const buckets = new Map<string, { clusterId: string; record: RawRecord }[]>();

  for (const rep of reps) {
    const key = lastNameKey(rep.record.name);
    if (!key) continue;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key)!.push(rep);
  }

  for (const bucket of buckets.values()) {
    for (let i = 0; i < bucket.length; i++) {
      for (let j = i + 1; j < bucket.length; j++) {
        const a = bucket[i];
        const b = bucket[j];
        if (a.clusterId === b.clusterId) continue;

        const aLen = a.record.name!.length;
        const bLen = b.record.name!.length;
        const maxLen = Math.max(aLen, bLen);
        if (Math.abs(aLen - bLen) > maxLen * (1 - looseThreshold)) {
          continue;
        }

        const sim = similarity(a.record.name!, b.record.name!);
        
        if (sim >= looseThreshold) {
          const companyOverlap = stringsOverlap(a.record.company, b.record.company);
          const locationOverlap = locationsOverlap(a.record.location, b.record.location);

          if (sim >= looseThreshold && (sim >= 0.8 || companyOverlap || locationOverlap)) {
            duplicates.push({
              candidate_ids: [a.clusterId, b.clusterId],
              match_confidence: "low — needs review",
              reason: `Name similarity ${sim.toFixed(2)} between "${a.record.name}" and "${b.record.name}" with supporting signal (company/location overlap)`
            });
          }
        }
      }
    }
  }

  return duplicates;
}
