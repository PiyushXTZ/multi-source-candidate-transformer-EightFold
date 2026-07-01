import { ResolvedField } from "./fieldResolver.js";

export function explainField(field: string, resolved: ResolvedField<unknown>): string {
  if (resolved.value === null) {
    return `No source provided a value for "${field}"`;
  }

  if (!resolved.conflict) {
    return `Chose ${resolved.source} value for "${field}" — only source providing this field`;
  }

  return `Chose ${resolved.source} value for "${field}" — highest trust weight (${resolved.weight}) among conflicting sources`;
}
