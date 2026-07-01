# Multi-Source Candidate Data Transformer

A scalable TypeScript monorepo pipeline that ingests candidate profiles from multiple disparate sources (CSVs, ATS JSON exports, and GitHub REST APIs), clusters matching identities transitively, resolves conflicts using source-trust matrices, and projects output payloads into runtime configurable schemas.

---

## ✨ Key Features

* **Multi-Source Ingestion**: Unified adapters for CSV, JSON, and GitHub REST APIs (extracts technical skills from public repositories, topics, descriptions, and user bios).
* **Deterministic & Fuzzy Matching**: Dual-pass resolution linking profiles via exact email hash indexes and fuzzy Levenshtein name similarity checks with email conflict guards.
* **Trust-Weighted Consolidation**: Resolves property conflicts dynamically via source-priority matrices, calculates field and overall confidence scores, and outputs natural-language explanations (`_explain` logs).
* **Configurable Projection Layer**: Dynamically reshapes canonical profiles at runtime (supports nested dots, array flattening like `skills[].name`, missing field policies, and formats like E.164 and ISO-3166).
* **Headless Telemetry Benchmarks**: Built-in dashboard stress-testing suite (processing up to 20,000+ candidates) that monitors Node execution time, memory heap deltas, and CPU thread metrics on-the-fly.

---

## 🏗️ System Architecture & Pipeline Flow

The transformation pipeline executes in 6 stateless phases:

```mermaid
graph TD
    A[Recruiter CSV] -->|csvAdapter| D[RawRecord Array]
    B[ATS JSON] -->|atsJsonAdapter| D
    C[GitHub REST API] -->|githubAdapter| D
    
    D --> E[Identity Resolution Engine]
    E -->|1. Email Match Index| F[Union-Find Groups]
    E -->|2. Last-Name Bucket Levenshtein| F
    
    F --> G[Merge Engine]
    G -->|TrustMatrix Weights| H[Canonical Golden Records]
    G -->|Confidence & Provenance Sourcing| H
    
    H --> I[Configurable Projection Layer]
    I -->|Paths, Arrays, Normalizations| J[Projected Candidates]
    I -->|Schema Validator| J
```

```text
[Ingest] ➔ [Match & Cluster] ➔ [Merge & Standardize] ➔ [Score Confidence] ➔ [Project Output] ➔ [Validate]
```

1. **Ingest**: Standardizes inputs (CSV rows, ATS JSON blobs, and GitHub API results) into intermediate `RawRecord` schemas.
2. **Match & Cluster**: 
   * **Pass 1 (Email)**: Clusters records by exact email using a hash index ($O(N)$).
   * **Pass 2 (Fuzzy Name)**: Groups candidates into name-prefix buckets. Runs pairwise Levenshtein similarity comparisons *only* inside buckets.
   * **Transitive Union**: Links clusters in near-constant time $O(\alpha(N))$ using a **Union-Find Disjoint-Set** algorithm.
3. **Merge & Standardize**: Resolves conflicts via a source-weighted `TrustMatrix`, maps skills to canonical forms via a fuzzy alias dictionary, and merges history items.
4. **Score Confidence**: Computes field-level and profile reliability scores and generates natural-language explanation audit trails (`_explain`).
5. **Project Output**: Decouples the Golden Record from the output shape using dot-notation paths (e.g. `location.city`) and bracket array selectors (e.g. `skills[].name` to flatten lists) at runtime.
6. **Validate**: Assesses projected payloads against required constraints and throws errors or omits keys based on missing-value policies (`null`, `omit`, `error`).

---

## 🔬 Core Algorithms & Rules

### Fuzzy Matching & Email Conflict Guard
To fuzzy-merge email-less profiles (like public GitHub cards) while avoiding false-positive merges, name comparisons are checked against email constraints:
$$\text{Merge Allowed} \iff \text{Email}_A = \text{Email}_B \lor \text{Email}_A = \text{null} \lor \text{Email}_B = \text{null}$$
If both records have different emails, they are blocked from merging.

### Early-Exit Length Check Optimization
To speed up Levenshtein checks, names are compared by character lengths first. If:
$$||Name_A| - |Name_B|| > \max(|Name_A|, |Name_B|) \times (1 - Threshold)$$
the expensive string comparison is skipped, allowing **10,000+ candidates** to be processed in **under 1.8 seconds**.

### Confidence Score Formula
For resolved fields, confidence is calculated using trust weights, agreement bonuses, and conflict penalties:
$$Confidence_{Field} = \max\left(0, \min\left(1, \frac{TrustScore}{100} + 0.1 \times (AgreeingSources - 1) - 0.15 \times ConflictFlag\right)\right)$$
Profile confidence is the mean field score: $Confidence_{Profile} = \frac{1}{|Fields|} \sum_{f} Confidence_{f}$.

---

## 🛠️ Quick Start

### Installation
Run the following at the root folder to pull workspace dependencies:
```bash
npm install
```

### Build & Run Core Tests
Compile TypeScript modules and run the Vitest test suite:
```bash
npm run build:core
npm run test
```

### Start Local Servers
In separate terminals, start the backend API server (port `4088`) and the web dev server (port `3000`):
```bash
# Terminal A (Express REST API)
npm run dev:server

# Terminal B (Vite React UI Dashboard)
npm run dev:web
```

Navigate to `http://localhost:3000` to interact with the visual dashboard, test default/custom projection schema configurations, inspect duplicate reviews, and run scalability stress-test benchmarks.
