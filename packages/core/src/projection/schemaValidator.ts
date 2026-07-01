import { ProjectionConfig } from "../types.js";

function getNestedValue(obj: any, path: string): unknown {
  const parts = path.split(".");
  let cur = obj;
  for (const p of parts) {
    if (cur === null || cur === undefined) return undefined;
    cur = cur[p];
  }
  return cur;
}

export function validateProjectedRecord(
  projected: Record<string, unknown>,
  config: ProjectionConfig
): { success: boolean; errors: string[] } {
  const errors: string[] = [];

  for (const field of config.fields) {
    const value = getNestedValue(projected, field.path);

    if (value === undefined || value === null) {
      if (field.required) {
        errors.push(`Field "${field.path}" is required but is missing or null`);
      }
      continue;
    }

    const typeStr = Array.isArray(value) ? "array" : typeof value;

    if (field.type === "string" && typeof value !== "string") {
      errors.push(`Field "${field.path}" must be a string, got ${typeStr}`);
    } else if (field.type === "number" && typeof value !== "number") {
      errors.push(`Field "${field.path}" must be a number, got ${typeStr}`);
    } else if (field.type === "boolean" && typeof value !== "boolean") {
      errors.push(`Field "${field.path}" must be a boolean, got ${typeStr}`);
    } else if (field.type === "array" && !Array.isArray(value)) {
      errors.push(`Field "${field.path}" must be an array, got ${typeStr}`);
    } else if (field.type === "object" && (typeof value !== "object" || Array.isArray(value))) {
      errors.push(`Field "${field.path}" must be an object, got ${typeStr}`);
    }
  }

  return {
    success: errors.length === 0,
    errors
  };
}
