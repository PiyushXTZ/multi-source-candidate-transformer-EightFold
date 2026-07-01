import { runPipeline } from "./packages/core/dist/pipeline.js";
import { performance } from "perf_hooks";

const FIRST_NAMES = ["Piyush", "Alice", "Bob", "Charlie", "Dan", "Emily", "Frank", "Grace", "Henry", "Ivy", "John", "Kate", "Liam", "Mia", "Noah", "Olivia", "Peter", "Quinn", "Ryan", "Sophia"];
const LAST_NAMES = ["Raj", "Smith", "Johnson", "Brown", "Abramov", "Miller", "Davis", "Garcia", "Rodriguez", "Wilson", "Martinez", "Anderson", "Taylor", "Thomas", "Moore", "Jackson", "Martin", "Lee", "Perez", "Thompson"];
const CITIES = ["San Francisco", "New York", "London", "Bengaluru", "Paris", "Berlin", "Tokyo", "Sydney", "Toronto", "Singapore"];
const COMPANIES = ["Google", "Meta", "Apple", "Netflix", "Amazon", "Alphabet", "Microsoft", "Uber", "Airbnb", "Stripe"];
const TITLES = ["Software Engineer", "Technical PM", "Staff Engineer", "Engineering Manager", "Data Scientist", "Frontend Developer", "Backend Engineer", "DevOps Engineer"];
const SKILLS = ["TypeScript", "Node.js", "React", "Python", "Go", "Kubernetes", "Docker", "AWS", "Java", "C++", "SQL", "Redis", "JavaScript", "Spring", "Django", "GraphQL"];

function randomElement(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateMockRecords(count) {
  const records = [];
  
  for (let i = 0; i < count; i++) {
    const firstName = randomElement(FIRST_NAMES);
    const lastName = randomElement(LAST_NAMES);
    const fullName = `${firstName} ${lastName}`;
    const email = `candidate_${i}@example.com`;
    const company = randomElement(COMPANIES);
    const title = randomElement(TITLES);
    const city = randomElement(CITIES);
    
    const candidateSkills = [];
    const skillCount = 2 + Math.floor(Math.random() * 4);
    for (let s = 0; s < skillCount; s++) {
      const skill = randomElement(SKILLS);
      if (!candidateSkills.includes(skill)) {
        candidateSkills.push(skill);
      }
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
      headline: `${title} passionate about building scalable apps.`,
      skills: candidateSkills,
      years_experience: 1 + Math.floor(Math.random() * 15),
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
        location: `${city}, State`,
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

async function runTest() {
  const count = 10000;
  console.log(`Generating ${count} mock candidate records...`);
  const records = generateMockRecords(count);
  console.log(`Total generated records to process: ${records.length} (includes duplicate records for match testing)\n`);

  console.log("Starting pipeline execution...");
  const start = performance.now();
  
  const result = runPipeline(records);
  
  const end = performance.now();
  const duration = end - start;

  console.log("\n================ PIPELINE METRICS ================");
  console.log(`Input Raw Records Count   : ${records.length}`);
  console.log(`Resolved Golden Records   : ${result.golden_records.length}`);
  console.log(`Duplicates Flagged        : ${result.possible_duplicates.length}`);
  console.log(`Execution Time            : ${duration.toFixed(2)} ms`);
  console.log(`Avg processing per record : ${(duration / records.length).toFixed(3)} ms`);
  console.log("==================================================\n");

  if (duration < 1000) {
    console.log("SUCCESS: Pipeline processed 10,000+ candidates in under 1 second! (Excellent scalability)");
  } else {
    console.log("WARNING: Pipeline execution took longer than 1 second.");
  }
}

runTest();
