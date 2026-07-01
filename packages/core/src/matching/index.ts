import { RawRecord, PossibleDuplicate } from "../types.js";
import { UnionFind } from "./unionFind.js";
import { applyEmailMatching } from "./emailIndex.js";
import { applyBucketSimilarity } from "./bucketSimilarity.js";
import { findPossibleDuplicates } from "./duplicatePass.js";

export { UnionFind } from "./unionFind.js";

export interface MatchingResult {
  clusters: Map<string, RawRecord[]>;
  possibleDuplicates: PossibleDuplicate[];
}

export function runMatching(records: RawRecord[]): MatchingResult {
  const uf = new UnionFind();

  const emailMatchedIds = applyEmailMatching(records, uf);
  applyBucketSimilarity(records, uf);

  const groups = uf.groups();
  const clusters = new Map<string, RawRecord[]>();
  const byId = new Map(records.map(r => [r.source_id, r]));

  for (const [root, ids] of groups.entries()) {
    const recs = ids.map(id => byId.get(id)).filter((r): r is RawRecord => !!r);
    if (recs.length > 0) clusters.set(root, recs);
  }

  const possibleDuplicates = findPossibleDuplicates(clusters);

  return { clusters, possibleDuplicates };
}
