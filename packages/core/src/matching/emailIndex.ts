import { RawRecord } from "../types.js";
import { UnionFind } from "./unionFind.js";

export function applyEmailMatching(records: RawRecord[], uf: UnionFind): Set<string> {
  const emailMap = new Map<string, string[]>();
  const matchedIds = new Set<string>();

  for (const r of records) {
    uf.add(r.source_id);
    if (r.email) {
      const key = r.email.toLowerCase().trim();
      if (!emailMap.has(key)) emailMap.set(key, []);
      emailMap.get(key)!.push(r.source_id);
    }
  }

  for (const ids of emailMap.values()) {
    if (ids.length > 1) {
      for (let i = 1; i < ids.length; i++) {
        uf.union(ids[0], ids[i]);
      }
    }
    if (ids.length >= 1) {
      ids.forEach(id => matchedIds.add(id));
    }
  }

  return matchedIds;
}
