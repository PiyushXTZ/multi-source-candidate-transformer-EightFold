import { RawRecord } from "../types.js";

function parseCsv(text: string): Record<string, string>[] {
  const lines = text.trim().split(/\r?\n/);
  if (lines.length === 0 || !lines[0]) return [];
  const headers = lines[0].split(",").map(h => h.trim());
  return lines.slice(1).filter(l => l.trim().length > 0).map(line => {
    const cells = line.split(",").map(c => c.trim());
    const row: Record<string, string> = {};
    headers.forEach((h, i) => { row[h] = cells[i] ?? ""; });
    return row;
  });
}

function clean(val: string | undefined): string | null {
  if (val === undefined) return null;
  const t = val.trim();
  return t.length === 0 ? null : t;
}

export function csvAdapter(text: string): RawRecord[] {
  let rows: Record<string, string>[] = [];
  try {
    rows = parseCsv(text);
  } catch {
    return [];
  }

  return rows.map((row, idx) => {
    try {
      return {
        source: "csv" as const,
        source_id: `csv_${idx}`,
        name: clean(row.name),
        email: clean(row.email)?.toLowerCase() ?? null,
        phone: clean(row.phone),
        company: clean(row.current_company ?? row.company),
        title: clean(row.title),
        location: clean(row.location),
        links: {
          linkedin: clean(row.linkedin ?? row.linkedin_url),
          github: clean(row.github ?? row.github_url),
          portfolio: clean(row.portfolio ?? row.website ?? row.blog)
        },
        headline: null,
        skills: [],
        years_experience: null,
        experience: [],
        education: [],
        raw_payload: row
      };
    } catch {
      return {
        source: "csv" as const,
        source_id: `csv_${idx}_malformed`,
        name: null,
        email: null,
        phone: null,
        company: null,
        title: null,
        location: null,
        links: {
          linkedin: clean(row.linkedin ?? row.linkedin_url),
          github: clean(row.github ?? row.github_url),
          portfolio: clean(row.portfolio ?? row.website ?? row.blog)
        },
        headline: null,
        skills: [],
        years_experience: null,
        experience: [],
        education: [],
        raw_payload: row
      };
    }
  });
}
