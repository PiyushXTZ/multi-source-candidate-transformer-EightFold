import { distance } from "fastest-levenshtein";
import { RawRecord } from "../types.js";
import { UnionFind } from "./unionFind.js";

function lastNameKey(name: string | null): string | null {
  if (!name) return null;
  const parts = name.trim().toLowerCase().split(/\s+/);
  if (parts.length === 0) return null;
  return parts[parts.length - 1];
}

function similarity(a: string, b: string): number {
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  const d = distance(a.toLowerCase(), b.toLowerCase());
  return 1 - d / maxLen;
}

export function applyBucketSimilarity(
  records: RawRecord[],
  uf: UnionFind,
  threshold = 0.85
): void {
  const candidates = records.filter(r => r.name);
  const buckets = new Map<string, RawRecord[]>();

  for (const r of candidates) {
    const key = lastNameKey(r.name);
    if (!key) continue;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key)!.push(r);
  }

  for (const bucket of buckets.values()) {
    for (let i = 0; i < bucket.length; i++) {
      for (let j = i + 1; j < bucket.length; j++) {
        const a = bucket[i];
        const b = bucket[j];

        if (a.email && b.email && a.email.toLowerCase().trim() !== b.email.toLowerCase().trim()) {
          continue;
        }

        const sim = similarity(a.name!, b.name!);
        if (sim >= threshold) {
          uf.union(a.source_id, b.source_id);
        }
      }
    }
  }
}
