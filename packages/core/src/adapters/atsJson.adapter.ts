import { RawRecord } from "../types.js";

function clean(val: unknown): string | null {
  if (typeof val !== "string") return null;
  const t = val.trim();
  return t.length === 0 ? null : t;
}

function cleanNum(val: unknown): number | null {
  if (typeof val === "number" && !Number.isNaN(val)) return val;
  if (typeof val === "string" && val.trim().length > 0) {
    const n = Number(val);
    if (!Number.isNaN(n)) return n;
  }
  return null;
}

export function atsJsonAdapter(blob: unknown): RawRecord[] {
  let arr: any[] = [];
  try {
    if (Array.isArray(blob)) {
      arr = blob;
    } else if (blob && typeof blob === "object" && Array.isArray((blob as any).candidates)) {
      arr = (blob as any).candidates;
    } else {
      return [];
    }
  } catch {
    return [];
  }

  return arr.map((item, idx) => {
    try {
      const fullName = clean(item.candidate_name) ?? clean(item.full_name);
      const emails: string[] = Array.isArray(item.contact_emails) ? item.contact_emails : [];
      const primaryEmail = clean(emails[0]) ?? clean(item.email);

      return {
        source: "ats_json" as const,
        source_id: `ats_${item.candidate_ref ?? idx}`,
        name: fullName,
        email: primaryEmail?.toLowerCase() ?? null,
        phone: clean(item.contact_phone) ?? clean(item.phone),
        company: clean(item.employer),
        title: clean(item.job_title) ?? clean(item.position),
        location: clean(item.city_state),
        links: {
          linkedin: clean(item.linkedin ?? item.linkedin_url ?? item.links?.linkedin),
          github: clean(item.github ?? item.github_url ?? item.links?.github),
          portfolio: clean(item.portfolio ?? item.website ?? item.blog ?? item.links?.portfolio)
        },
        headline: null,
        skills: Array.isArray(item.tagged_skills)
          ? item.tagged_skills.filter((s: unknown) => typeof s === "string")
          : [],
        years_experience: cleanNum(item.yrs_exp),
        experience: [],
        education: [],
        raw_payload: item
      };
    } catch {
      return {
        source: "ats_json" as const,
        source_id: `ats_${idx}_malformed`,
        name: null,
        email: null,
        phone: null,
        company: null,
        title: null,
        location: null,
        links: {
          linkedin: clean(item.linkedin ?? item.linkedin_url ?? item.links?.linkedin),
          github: clean(item.github ?? item.github_url ?? item.links?.github),
          portfolio: clean(item.portfolio ?? item.website ?? item.blog ?? item.links?.portfolio)
        },
        headline: null,
        skills: [],
        years_experience: null,
        experience: [],
        education: [],
        raw_payload: item
      };
    }
  });
}
