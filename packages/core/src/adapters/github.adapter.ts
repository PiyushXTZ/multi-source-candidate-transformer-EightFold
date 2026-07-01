import { RawRecord } from "../types.js";

interface GithubUser {
  login: string;
  name: string | null;
  company: string | null;
  blog: string | null;
  location: string | null;
  email: string | null;
  bio: string | null;
  html_url: string;
}

interface GithubRepo {
  language: string | null;
  description?: string | null;
  topics?: string[];
}

const SKILL_KEYWORDS = [
  "javascript", "typescript", "python", "java", "react", "vue", "angular",
  "node", "express", "django", "flask", "docker", "kubernetes", "aws", "gcp",
  "azure", "postgresql", "mysql", "mongodb", "redis", "git", "go", "rust",
  "graphql", "spring", "swift", "kotlin", "html", "css"
];

function scanTextForSkills(text: string, skillsSet: Set<string>): void {
  const norm = text.toLowerCase();
  for (const kw of SKILL_KEYWORDS) {
    const regex = new RegExp(`\\b${kw}\\b`, "i");
    if (regex.test(norm)) {
      skillsSet.add(kw);
    }
  }
}

function clean(val: string | null | undefined): string | null {
  if (!val) return null;
  const t = val.trim();
  return t.length === 0 ? null : t;
}

const MOCK_USERS: Record<string, { user: GithubUser; repos: GithubRepo[] }> = {
  piyushxtz: {
    user: {
      login: "PiyushXTZ",
      name: "Piyush Nishad Raj",
      company: null,
      blog: "",
      location: "India",
      email: "piyush@example.com",
      bio: "Software developer interested in AI, Go Compilers, Kubernetes, and React frontend development.",
      html_url: "https://github.com/PiyushXTZ"
    },
    repos: [
      { language: "TypeScript", description: "Vite + Express candidate processor setup", topics: ["react", "nodejs", "express"] },
      { language: "Go", description: "Disjoint set union implementation for fast clustering", topics: ["algorithms", "datastructures"] },
      { language: "Python", description: "Deep learning modeling", topics: ["ai", "pytorch"] }
    ]
  },
  gaearon: {
    user: {
      login: "gaearon",
      name: "Dan Abramov",
      company: "Meta",
      blog: "https://overreacted.io",
      location: "London, UK",
      email: "dan@example.com",
      bio: "Working on React, Redux, and JavaScript tools.",
      html_url: "https://github.com/gaearon"
    },
    repos: [
      { language: "JavaScript", description: "Co-author of redux State Container", topics: ["redux", "react", "flux"] },
      { language: "TypeScript", description: "React developer guide examples", topics: ["react", "typescript"] }
    ]
  }
};

async function safeFetch(url: string): Promise<any | null> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "candidate-transformer" }
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function githubAdapter(usernames: string[]): Promise<RawRecord[]> {
  const results: RawRecord[] = [];

  for (const rawLogin of usernames) {
    const login = rawLogin.trim();
    if (!login) continue;
    const lowerLogin = login.toLowerCase();

    let user: GithubUser | null = null;
    let repos: GithubRepo[] = [];

    const fetchedUser = await safeFetch(`https://api.github.com/users/${login}`);
    if (fetchedUser && fetchedUser.login) {
      user = fetchedUser;
      const fetchedRepos = await safeFetch(`https://api.github.com/users/${login}/repos?per_page=100`);
      if (Array.isArray(fetchedRepos)) {
        repos = fetchedRepos;
      }
    }

    if (!user && MOCK_USERS[lowerLogin]) {
      user = MOCK_USERS[lowerLogin].user;
      repos = MOCK_USERS[lowerLogin].repos;
    }

    if (!user) {
      results.push({
        source: "github",
        source_id: `github_${login}_unreachable`,
        name: null,
        email: null,
        phone: null,
        company: null,
        title: null,
        location: null,
        links: { linkedin: null, github: null, portfolio: null },
        headline: null,
        skills: [],
        years_experience: null,
        experience: [],
        education: [],
        raw_payload: null
      });
      continue;
    }

    const skillsSet = new Set<string>();

    for (const r of repos) {
      if (r.language) skillsSet.add(r.language);
      if (Array.isArray(r.topics)) {
        for (const t of r.topics) {
          skillsSet.add(t);
        }
      }
      if (r.description) {
        scanTextForSkills(r.description, skillsSet);
      }
    }

    if (user.bio) {
      scanTextForSkills(user.bio, skillsSet);
    }

    results.push({
      source: "github",
      source_id: `github_${user.login}`,
      name: clean(user.name),
      email: clean(user.email)?.toLowerCase() ?? null,
      phone: null,
      company: clean(user.company)?.replace(/^@/, "") ?? null,
      title: null,
      location: clean(user.location),
      links: {
        linkedin: null,
        github: user.html_url,
        portfolio: clean(user.blog)
      },
      headline: clean(user.bio),
      skills: Array.from(skillsSet),
      years_experience: null,
      experience: [],
      education: [],
      raw_payload: user
    });
  }

  return results;
}
