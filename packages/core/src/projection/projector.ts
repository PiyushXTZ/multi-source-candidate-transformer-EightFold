import { CanonicalRecord, ProjectionConfig } from "../types.js";
import { applyNormalization } from "./normalizers.js";

export function getValueByPath(obj: any, path: string): unknown {
  if (path.includes("[]")) {
    const [arrayPath, ...restParts] = path.split("[]");
    const arr = getValueByPath(obj, arrayPath.endsWith(".") ? arrayPath.slice(0, -1) : arrayPath);
    if (!Array.isArray(arr)) return undefined;
    const subPath = restParts.join("[]").replace(/^\./, "");
    if (!subPath) {
      return arr;
    }
    return arr.map(item => getValueByPath(item, subPath));
  }

  if (path === "company") {
    if (obj.company !== undefined) return obj.company;
    return obj.experience?.[0]?.company;
  }
  if (path === "title") {
    if (obj.title !== undefined) return obj.title;
    return obj.experience?.[0]?.title;
  }

  const parts = path.split(".");
  let cur: any = obj;
  for (const part of parts) {
    if (cur === null || cur === undefined) return undefined;
    const match = part.match(/^([^\[]+)(?:\[(\d+)\])?$/);
    if (!match) return undefined;
    const key = match[1];
    const index = match[2];
    cur = cur[key];
    if (index !== undefined) {
      if (!Array.isArray(cur)) return undefined;
      cur = cur[Number(index)];
    }
  }
  return cur;
}

export function setValueByPath(obj: any, path: string, value: unknown): void {
  const parts = path.split(".");
  let cur = obj;
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    const match = part.match(/^([^\[]+)(?:\[(\d+)\])?$/);
    if (!match) return;
    const key = match[1];
    const index = match[2];

    if (i === parts.length - 1) {
      if (index !== undefined) {
        if (!Array.isArray(cur[key])) cur[key] = [];
        cur[key][Number(index)] = value;
      } else {
        cur[key] = value;
      }
    } else {
      if (index !== undefined) {
        if (!Array.isArray(cur[key])) cur[key] = [];
        const idx = Number(index);
        if (!cur[key][idx] || typeof cur[key][idx] !== "object") {
          cur[key][idx] = {};
        }
        cur = cur[key][idx];
      } else {
        if (!cur[key] || typeof cur[key] !== "object") {
          cur[key] = {};
        }
        cur = cur[key];
      }
    }
  }
}

export function projectRecord(record: CanonicalRecord, config: ProjectionConfig): Record<string, unknown> {
  const out: Record<string, any> = {};

  for (const field of config.fields) {
    const sourcePath = field.from || field.path;
    let value = getValueByPath(record, sourcePath);

    if (value !== undefined && value !== null) {
      value = applyNormalization(value, field.normalize);
    }

    if (value === undefined || value === null) {
      if (field.required) {
        if (config.on_missing === "error") {
          throw new Error(`Required field "${field.path}" is missing or null`);
        } else if (config.on_missing === "omit") {
          continue;
        } else {
          setValueByPath(out, field.path, null);
        }
      } else {
        if (config.on_missing === "omit") {
          continue;
        } else {
          setValueByPath(out, field.path, null);
        }
      }
    } else {
      let castedValue = value;
      if (field.type === "string") {
        castedValue = String(value);
      } else if (field.type === "number") {
        castedValue = Number(value);
      } else if (field.type === "boolean") {
        castedValue = Boolean(value);
      }
      setValueByPath(out, field.path, castedValue);
    }
  }

  if (config.include_confidence) {
    out._confidence = {
      overall: record.overall_confidence,
      fields: record.field_confidence
    };
  }

  if (config.include_provenance) {
    out._provenance = record.provenance;
  }

  if (config.include_explain && record.field_explain) {
    out._explain = record.field_explain;
  }

  return out;
}
