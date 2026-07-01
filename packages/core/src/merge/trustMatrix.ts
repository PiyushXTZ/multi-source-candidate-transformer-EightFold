import { TrustMatrix } from "../types.js";

export const defaultTrustMatrix: TrustMatrix = {
  name: { ats_json: 90, csv: 80, github: 50, recruiter_notes: 40 },
  email: { ats_json: 95, csv: 90, github: 40, recruiter_notes: 30 },
  phone: { ats_json: 90, csv: 85, github: 10, recruiter_notes: 30 },
  company: { ats_json: 90, csv: 70, github: 50, recruiter_notes: 40 },
  title: { ats_json: 95, csv: 70, github: 30, recruiter_notes: 50 },
  location: { ats_json: 70, csv: 60, github: 50, recruiter_notes: 40 },
  headline: { ats_json: 30, csv: 20, github: 80, recruiter_notes: 60 },
  years_experience: { ats_json: 90, csv: 70, github: 10, recruiter_notes: 40 }
};

export function trustWeight(matrix: TrustMatrix, field: string, source: string): number {
  const fieldRules = matrix[field];
  if (!fieldRules) return 0;
  return (fieldRules as any)[source] ?? 0;
}
