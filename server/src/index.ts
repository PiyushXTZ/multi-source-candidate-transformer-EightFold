import express from "express";
import cors from "cors";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import {
  csvAdapter,
  atsJsonAdapter,
  githubAdapter,
  runPipeline,
  RawRecord,
  ProjectionConfig
} from "@eightfold/core";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 4088;

app.use(cors());
app.use(express.json({ limit: "50mb" }));

// Helper to find sample data path relative to current working dir or workspace root
function getSamplePath(filename: string): string {
  const possiblePaths = [
    path.join(process.cwd(), "sample-data", filename),
    path.join(process.cwd(), "../sample-data", filename),
    path.join(__dirname, "../../../sample-data", filename)
  ];
  for (const p of possiblePaths) {
    if (fs.existsSync(p)) return p;
  }
  return path.join(process.cwd(), filename);
}

app.get("/api/sample-data", (req, res) => {
  try {
    const csvPath = getSamplePath("recruiter.csv");
    const jsonPath = getSamplePath("ats-export.json");
    const ghPath = getSamplePath("github-usernames.txt");

    const csvContent = fs.existsSync(csvPath) ? fs.readFileSync(csvPath, "utf-8") : "";
    const jsonContent = fs.existsSync(jsonPath) ? fs.readFileSync(jsonPath, "utf-8") : "{}";
    const ghContent = fs.existsSync(ghPath) ? fs.readFileSync(ghPath, "utf-8") : "";

    res.json({
      csv: csvContent,
      ats: jsonContent,
      github: ghContent
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/process", async (req, res) => {
  try {
    const { csvContent, atsJsonContent, githubUsernames, projectionConfig, trustMatrix } = req.body;

    let rawRecords: RawRecord[] = [];

    // Parse CSV
    if (csvContent && typeof csvContent === "string") {
      rawRecords = rawRecords.concat(csvAdapter(csvContent));
    }

    // Parse ATS JSON
    if (atsJsonContent) {
      const parsedJson = typeof atsJsonContent === "string" ? JSON.parse(atsJsonContent) : atsJsonContent;
      rawRecords = rawRecords.concat(atsJsonAdapter(parsedJson));
    }

    // Fetch and Parse GitHub Profiles
    if (Array.isArray(githubUsernames) && githubUsernames.length > 0) {
      const ghRecords = await githubAdapter(githubUsernames);
      rawRecords = rawRecords.concat(ghRecords);
    }

    // Run Pipeline
    const result = runPipeline(rawRecords, projectionConfig as ProjectionConfig, trustMatrix);

    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

const FIRST_NAMES = ["Piyush", "Alice", "Bob", "Charlie", "Dan", "Emily", "Frank", "Grace", "Henry", "Ivy", "John", "Kate", "Liam", "Mia", "Noah", "Olivia", "Peter", "Quinn", "Ryan", "Sophia"];
const LAST_NAMES = ["Raj", "Smith", "Johnson", "Brown", "Abramov", "Miller", "Davis", "Garcia", "Rodriguez", "Wilson", "Martinez", "Anderson", "Taylor", "Thomas", "Moore", "Jackson", "Martin", "Lee", "Perez", "Thompson"];
const CITIES = ["San Francisco", "New York", "London", "Bengaluru", "Paris", "Berlin", "Tokyo", "Singapore"];
const COMPANIES = ["Google", "Meta", "Apple", "Netflix", "Amazon", "Alphabet", "Microsoft", "Stripe"];
const TITLES = ["Software Engineer", "Technical PM", "Staff Engineer", "Engineering Manager", "Data Scientist"];
const SKILLS = ["TypeScript", "Node.js", "React", "Python", "Go", "Kubernetes", "Docker", "AWS", "Java", "SQL"];

function randomElement(arr: any[]) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateMockRecords(count: number): RawRecord[] {
  const records: RawRecord[] = [];
  for (let i = 0; i < count; i++) {
    const firstName = randomElement(FIRST_NAMES);
    const lastName = randomElement(LAST_NAMES);
    const fullName = `${firstName} ${lastName}`;
    const email = `candidate_${i}@example.com`;
    const company = randomElement(COMPANIES);
    const title = randomElement(TITLES);
    const city = randomElement(CITIES);
    
    const candidateSkills: string[] = [];
    const skillCount = 2 + Math.floor(Math.random() * 3);
    for (let s = 0; s < skillCount; s++) {
      const skill = randomElement(SKILLS);
      if (!candidateSkills.includes(skill)) candidateSkills.push(skill);
    }

    records.push({
      source: "csv",
      source_id: `csv_${i}`,
      name: fullName,
      email: email,
      phone: `+1555${String(i).padStart(6, "0")}`,
      company: company,
      title: title,
      location: city,
      links: { linkedin: null, github: null, portfolio: null },
      headline: `${title} at ${company}`,
      skills: candidateSkills,
      years_experience: 1 + Math.floor(Math.random() * 10),
      experience: [],
      education: [],
      raw_payload: {}
    });

    if (Math.random() < 0.05) {
      records.push({
        source: "ats_json",
        source_id: `ats_${i}_dup`,
        name: fullName,
        email: email,
        phone: null,
        company: company,
        title: title,
        location: city,
        links: { linkedin: null, github: null, portfolio: null },
        headline: null,
        skills: candidateSkills,
        years_experience: null,
        experience: [],
        education: [],
        raw_payload: {}
      });
    }
  }
  return records;
}

app.post("/api/benchmark", (req, res) => {
  try {
    const count = Number(req.body.count) || 1000;
    
    const memBefore = process.memoryUsage().heapUsed;
    const cpuBefore = process.cpuUsage();
    const start = performance.now();
    
    const records = generateMockRecords(count);
    const result = runPipeline(records);
    
    const end = performance.now();
    const cpuAfter = process.cpuUsage(cpuBefore);
    const memAfter = process.memoryUsage().heapUsed;
    
    const executionTimeMs = Number((end - start).toFixed(2));
    const memoryIncreaseMb = Number(((memAfter - memBefore) / 1024 / 1024).toFixed(2));
    const cpuTimeMs = Number(((cpuAfter.user + cpuAfter.system) / 1000).toFixed(2));
    const throughput = Math.round(records.length / ((end - start) / 1000));
    
    res.json({
      success: true,
      metrics: {
        inputCount: records.length,
        resolvedCount: result.golden_records.length,
        duplicatesCount: result.possible_duplicates.length,
        executionTimeMs,
        memoryIncreaseMb,
        cpuTimeMs,
        throughput
      }
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
