import { ResolvedField } from "./fieldResolver.js";

export function fieldConfidence(resolved: ResolvedField<unknown>): number {
  if (resolved.value === null) return 0;

  const weightScore = Math.min(resolved.weight / 100, 1);
  const agreementBonus = Math.min((resolved.agreeingCount - 1) * 0.1, 0.3);
  const conflictPenalty = resolved.conflict ? 0.15 : 0;

  const score = weightScore + agreementBonus - conflictPenalty;
  return Math.max(0, Math.min(1, Math.round(score * 100) / 100));
}

export function overallConfidence(fieldScores: Record<string, number>): number {
  const values = Object.values(fieldScores);
  if (values.length === 0) return 0;
  const sum = values.reduce((a, b) => a + b, 0);
  return Math.round((sum / values.length) * 100) / 100;
}
