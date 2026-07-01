import { z } from "zod";

export const SourceType = z.enum(["csv", "ats_json", "github", "recruiter_notes"]);
export type SourceType = z.infer<typeof SourceType>;

export const RawRecordSchema = z.object({
  source: SourceType,
  source_id: z.string(),
  name: z.string().nullable(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  company: z.string().nullable(),
  title: z.string().nullable(),
  location: z.string().nullable(),
  links: z.object({
    linkedin: z.string().nullable(),
    github: z.string().nullable(),
    portfolio: z.string().nullable()
  }),
  headline: z.string().nullable(),
  skills: z.array(z.string()),
  years_experience: z.number().nullable(),
  experience: z.array(z.object({
    company: z.string().nullable(),
    title: z.string().nullable(),
    start: z.string().nullable(),
    end: z.string().nullable(),
    summary: z.string().nullable()
  })),
  education: z.array(z.object({
    institution: z.string().nullable(),
    degree: z.string().nullable(),
    field: z.string().nullable(),
    end_year: z.number().nullable()
  })),
  raw_payload: z.unknown().optional()
});
export type RawRecord = z.infer<typeof RawRecordSchema>;

export const ProvenanceEntrySchema = z.object({
  field: z.string(),
  source: SourceType,
  method: z.string()
});
export type ProvenanceEntry = z.infer<typeof ProvenanceEntrySchema>;

export const SkillSchema = z.object({
  name: z.string(),
  confidence: z.number(),
  sources: z.array(SourceType)
});

export const CanonicalRecordSchema = z.object({
  candidate_id: z.string(),
  full_name: z.string().nullable(),
  emails: z.array(z.string()),
  phones: z.array(z.string()),
  location: z.object({
    city: z.string().nullable(),
    region: z.string().nullable(),
    country: z.string().nullable()
  }),
  links: z.object({
    linkedin: z.string().nullable(),
    github: z.string().nullable(),
    portfolio: z.string().nullable(),
    other: z.array(z.string())
  }),
  headline: z.string().nullable(),
  years_experience: z.number().nullable(),
  skills: z.array(SkillSchema),
  experience: z.array(z.object({
    company: z.string().nullable(),
    title: z.string().nullable(),
    start: z.string().nullable(),
    end: z.string().nullable(),
    summary: z.string().nullable()
  })),
  education: z.array(z.object({
    institution: z.string().nullable(),
    degree: z.string().nullable(),
    field: z.string().nullable(),
    end_year: z.number().nullable()
  })),
  provenance: z.array(ProvenanceEntrySchema),
  field_confidence: z.record(z.string(), z.number()),
  field_explain: z.record(z.string(), z.string()).optional(),
  overall_confidence: z.number(),
  source_record_ids: z.array(z.string())
});
export type CanonicalRecord = z.infer<typeof CanonicalRecordSchema>;

export const PossibleDuplicateSchema = z.object({
  candidate_ids: z.array(z.string()),
  match_confidence: z.literal("low — needs review"),
  reason: z.string()
});
export type PossibleDuplicate = z.infer<typeof PossibleDuplicateSchema>;

export const ProjectionFieldSchema = z.object({
  path: z.string(),
  from: z.string().optional(),
  type: z.string(),
  required: z.boolean().optional(),
  normalize: z.string().optional()
});

export const ProjectionConfigSchema = z.object({
  fields: z.array(ProjectionFieldSchema),
  include_confidence: z.boolean().default(false),
  include_provenance: z.boolean().default(false),
  include_explain: z.boolean().default(false),
  on_missing: z.enum(["null", "omit", "error"]).default("null")
});
export type ProjectionConfig = z.infer<typeof ProjectionConfigSchema>;

export const TrustMatrixSchema = z.record(z.string(), z.record(SourceType, z.number()));
export type TrustMatrix = z.infer<typeof TrustMatrixSchema>;

export const PipelineResultSchema = z.object({
  golden_records: z.array(CanonicalRecordSchema),
  possible_duplicates: z.array(PossibleDuplicateSchema),
  projected: z.array(z.record(z.string(), z.unknown())).optional()
});
export type PipelineResult = z.infer<typeof PipelineResultSchema>;
