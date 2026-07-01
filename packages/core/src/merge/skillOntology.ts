import { distance } from "fastest-levenshtein";

const canonicalSkills = [
  "JavaScript", "TypeScript", "Python", "Java", "C++", "C", "C#", "Go",
  "Rust", "Ruby", "PHP", "Swift", "Kotlin", "SQL", "HTML", "CSS",
  "React", "Vue", "Angular", "Node.js", "Express", "Django", "Flask",
  "Spring", "Docker", "Kubernetes", "AWS", "GCP", "Azure", "GraphQL",
  "MongoDB", "PostgreSQL", "MySQL", "Redis", "Git", "Shell"
];

const aliasMap: Record<string, string> = {
  js: "JavaScript",
  ts: "TypeScript",
  py: "Python",
  golang: "Go",
  nodejs: "Node.js",
  postgres: "PostgreSQL",
  k8s: "Kubernetes",
  reactjs: "React",
  vuejs: "Vue"
};

function normalize(raw: string): string {
  return raw.trim().toLowerCase().replace(/[.\s]/g, "");
}

export function canonicalizeSkill(raw: string, fuzzyThreshold = 0.8): { name: string; matched: boolean } {
  const norm = normalize(raw);

  if (aliasMap[norm]) {
    return { name: aliasMap[norm], matched: true };
  }

  for (const skill of canonicalSkills) {
    if (normalize(skill) === norm) {
      return { name: skill, matched: true };
    }
  }

  let best: { skill: string; score: number } | null = null;
  for (const skill of canonicalSkills) {
    const a = normalize(skill);
    const maxLen = Math.max(a.length, norm.length);
    if (maxLen === 0) continue;
    const score = 1 - distance(a, norm) / maxLen;
    if (!best || score > best.score) {
      best = { skill, score };
    }
  }

  if (best && best.score >= fuzzyThreshold) {
    return { name: best.skill, matched: true };
  }

  return { name: raw.trim(), matched: false };
}
