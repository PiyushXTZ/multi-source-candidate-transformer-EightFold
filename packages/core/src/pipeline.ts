import { RawRecord, CanonicalRecord, ProjectionConfig, PipelineResult, TrustMatrix } from "./types.js";
import { runMatching } from "./matching/index.js";
import { buildCanonicalRecord } from "./merge/index.js";
import { projectRecord, validateProjectedRecord } from "./projection/index.js";

export function runPipeline(
  records: RawRecord[],
  projectionConfig?: ProjectionConfig,
  trustMatrix?: TrustMatrix
): PipelineResult {
  const { clusters, possibleDuplicates } = runMatching(records);

  const goldenRecords: CanonicalRecord[] = [];
  for (const group of clusters.values()) {
    goldenRecords.push(buildCanonicalRecord(group, trustMatrix));
  }

  let projected: Record<string, unknown>[] | undefined = undefined;
  if (projectionConfig) {
    projected = goldenRecords.map(rec => {
      const proj = projectRecord(rec, projectionConfig);
      const validation = validateProjectedRecord(proj, projectionConfig);
      if (!validation.success) {
        proj._errors = validation.errors;
      }
      return proj;
    });
  }

  return {
    golden_records: goldenRecords,
    possible_duplicates: possibleDuplicates,
    projected
  };
}
