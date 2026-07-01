import React, { useState, useEffect } from "react";

interface PipelineResult {
  golden_records: any[];
  possible_duplicates: any[];
  projected?: any[];
}

export default function App() {
  // Input fields
  const [csvContent, setCsvContent] = useState("");
  const [atsContent, setAtsContent] = useState("");
  const [githubUsernames, setGithubUsernames] = useState("");
  const [activeInputTab, setActiveInputTab] = useState<"csv" | "ats" | "github" | "trust">("csv");

  // Configuration JSONs
  const [trustMatrixJson, setTrustMatrixJson] = useState(JSON.stringify({
    name: { ats_json: 90, csv: 80, github: 50 },
    email: { ats_json: 95, csv: 90, github: 40 },
    phone: { ats_json: 90, csv: 85, github: 10 },
    company: { ats_json: 90, csv: 70, github: 50 },
    title: { ats_json: 95, csv: 70, github: 30 },
    location: { ats_json: 70, csv: 60, github: 50 },
    headline: { ats_json: 30, csv: 20, github: 80 },
    years_experience: { ats_json: 90, csv: 70, github: 10 }
  }, null, 2));

  const [projectionConfigJson, setProjectionConfigJson] = useState(JSON.stringify({
    fields: [
      { path: "id", from: "candidate_id", type: "string", required: true },
      { path: "name", from: "full_name", type: "string", required: true },
      { path: "email", from: "emails[0]", type: "string" },
      { path: "phone_number", from: "phones[0]", type: "string", normalize: "E164" },
      { path: "current_employer", from: "company", type: "string" },
      { path: "job_role", from: "title", type: "string" },
      { path: "location_city", from: "location.city", type: "string" },
      { path: "experience_years", from: "years_experience", type: "number" },
      { path: "skills_list", from: "skills", type: "array" }
    ],
    include_confidence: true,
    include_provenance: true,
    include_explain: true,
    on_missing: "null"
  }, null, 2));

  // Result state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<PipelineResult | null>(null);
  const [activeOutputTab, setActiveOutputTab] = useState<"projected" | "golden" | "duplicates" | "visual" | "performance">("projected");
  const [benchmarkCount, setBenchmarkCount] = useState(1000);
  const [benchmarkMetrics, setBenchmarkMetrics] = useState<any>(null);
  const [isBenchmarking, setIsBenchmarking] = useState(false);

  // Fetch sample data on mount
  useEffect(() => {
    fetch("/api/sample-data")
      .then(res => {
        if (!res.ok) throw new Error("Failed to load sample data");
        return res.json();
      })
      .then(data => {
        if (data.csv) setCsvContent(data.csv);
        if (data.ats) setAtsContent(typeof data.ats === "string" ? data.ats : JSON.stringify(data.ats, null, 2));
        if (data.github) setGithubUsernames(data.github.replace(/\r?\n/g, ", "));
      })
      .catch(err => {
        console.error(err);
      });
  }, []);

  const handleRunPipeline = async () => {
    setLoading(true);
    setError(null);
    try {
      let parsedAts = null;
      if (atsContent.trim()) {
        try {
          parsedAts = JSON.parse(atsContent);
        } catch {
          throw new Error("Invalid ATS JSON formatting.");
        }
      }

      let parsedTrust = null;
      if (trustMatrixJson.trim()) {
        try {
          parsedTrust = JSON.parse(trustMatrixJson);
        } catch {
          throw new Error("Invalid Trust Matrix JSON formatting.");
        }
      }

      let parsedProj = null;
      if (projectionConfigJson.trim()) {
        try {
          parsedProj = JSON.parse(projectionConfigJson);
        } catch {
          throw new Error("Invalid Projection Config JSON formatting.");
        }
      }

      const usernames = githubUsernames
        .split(",")
        .map(u => u.trim())
        .filter(u => u.length > 0);

      const res = await fetch("/api/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          csvContent,
          atsJsonContent: parsedAts,
          githubUsernames: usernames,
          projectionConfig: parsedProj,
          trustMatrix: parsedTrust
        })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to process candidate data");
      }

      const data = await res.json();
      setResults(data);
      if (data.projected && data.projected.length > 0) {
        setActiveOutputTab("projected");
      } else {
        setActiveOutputTab("golden");
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRunBenchmark = async () => {
    setIsBenchmarking(true);
    setBenchmarkMetrics(null);
    try {
      const res = await fetch("/api/benchmark", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ count: benchmarkCount })
      });
      const data = await res.json();
      if (data.success) {
        setBenchmarkMetrics(data.metrics);
      } else {
        alert("Benchmark failed: " + data.error);
      }
    } catch (e: any) {
      alert("Error contacting benchmark server: " + e.message);
    } finally {
      setIsBenchmarking(false);
    }
  };

  return (
    <div className="app-container">
      <header>
        <div className="logo">
          <h1>Multi-Source Candidate Data Transformer</h1>
          <p>Orchestrate data normalizers, disjoint-set clustering (Union-Find), trust-weighted field conflict resolvers, and runtime schema projections.</p>
        </div>
        <button className="run-btn" onClick={handleRunPipeline} disabled={loading}>
          {loading ? "Processing Pipeline..." : "Execute Pipeline"}
        </button>
      </header>

      {error && (
        <div className="panel" style={{ borderColor: "var(--accent-rose)", background: "hsla(346, 77%, 49%, 0.05)" }}>
          <span className="badge badge-danger" style={{ marginBottom: "0.5rem" }}>Error</span>
          <p style={{ color: "var(--accent-rose)", fontWeight: 500 }}>{error}</p>
        </div>
      )}

      <div className="workspace-grid">
        {/* Left column: inputs & settings */}
        <div className="inputs-container">
          <div className="panel">
            <h2 className="panel-title">Data Sources</h2>
            <div className="tabs-header">
              <button
                className={`tab-btn ${activeInputTab === "csv" ? "active" : ""}`}
                onClick={() => setActiveInputTab("csv")}
              >
                Recruiter CSV
              </button>
              <button
                className={`tab-btn ${activeInputTab === "ats" ? "active" : ""}`}
                onClick={() => setActiveInputTab("ats")}
              >
                ATS JSON
              </button>
              <button
                className={`tab-btn ${activeInputTab === "github" ? "active" : ""}`}
                onClick={() => setActiveInputTab("github")}
              >
                GitHub Logins
              </button>
              <button
                className={`tab-btn ${activeInputTab === "trust" ? "active" : ""}`}
                onClick={() => setActiveInputTab("trust")}
              >
                Trust Matrix
              </button>
            </div>

            {activeInputTab === "csv" && (
              <div className="textarea-group">
                <label>Raw CSV candidate data</label>
                <textarea
                  value={csvContent}
                  onChange={e => setCsvContent(e.target.value)}
                  placeholder="name,email,phone,company,title,location..."
                />
              </div>
            )}

            {activeInputTab === "ats" && (
              <div className="textarea-group">
                <label>Raw ATS JSON candidates array</label>
                <textarea
                  value={atsContent}
                  onChange={e => setAtsContent(e.target.value)}
                  placeholder='{ "candidates": [...] }'
                />
              </div>
            )}

            {activeInputTab === "github" && (
              <div className="textarea-group">
                <label>GitHub user logins (separated by comma)</label>
                <input
                  type="text"
                  className="text-field"
                  value={githubUsernames}
                  onChange={e => setGithubUsernames(e.target.value)}
                  placeholder="e.g. PiyushXTZ, gaearon"
                />
                <span style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: "0.5rem" }}>
                  Fetched repositories will extract public code language flags as candidate skills.
                </span>
              </div>
            )}

            {activeInputTab === "trust" && (
              <div className="textarea-group">
                <label>Source trust weight scores (per field)</label>
                <textarea
                  value={trustMatrixJson}
                  onChange={e => setTrustMatrixJson(e.target.value)}
                />
              </div>
            )}
          </div>

          <div className="panel">
            <h2 className="panel-title">Output Projection Config</h2>
            <div className="textarea-group">
              <label>Runtime field mappings & metadata options</label>
              <textarea
                value={projectionConfigJson}
                onChange={e => setProjectionConfigJson(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Right column: outputs */}
        <div className="panel" style={{ minHeight: "600px" }}>
          <h2 className="panel-title">Pipeline Results</h2>
          
          <div className="tabs-header">
            <button
              className={`tab-btn ${activeOutputTab === "projected" ? "active" : ""}`}
              onClick={() => setActiveOutputTab("projected")}
              disabled={!results}
            >
              Configurable Output
            </button>
            <button
              className={`tab-btn ${activeOutputTab === "golden" ? "active" : ""}`}
              onClick={() => setActiveOutputTab("golden")}
              disabled={!results}
            >
              Canonical Records
            </button>
            <button
              className={`tab-btn ${activeOutputTab === "duplicates" ? "active" : ""}`}
              onClick={() => setActiveOutputTab("duplicates")}
              disabled={!results}
            >
              Duplicates flagged
            </button>
            <button
              className={`tab-btn ${activeOutputTab === "visual" ? "active" : ""}`}
              onClick={() => setActiveOutputTab("visual")}
              disabled={!results}
            >
              Visual Profiles
            </button>
            <button
              className={`tab-btn ${activeOutputTab === "performance" ? "active" : ""}`}
              onClick={() => setActiveOutputTab("performance")}
            >
              Performance Monitor
            </button>
          </div>

          {!results && activeOutputTab !== "performance" && (
            <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "400px", color: "var(--text-secondary)", flexDirection: "column", gap: "1rem" }}>
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ opacity: 0.5 }}>
                <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/>
                <line x1="4" y1="22" x2="4" y2="15"/>
              </svg>
              <p>Configure input sources on the left and execute the pipeline to inspect results.</p>
            </div>
          )}

          {activeOutputTab === "performance" && (
            <div style={{ padding: "1.5rem 0", display: "flex", flexDirection: "column", gap: "1.5rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "1rem", background: "rgba(255,255,255,0.02)", padding: "1rem", borderRadius: "8px", border: "1px solid var(--border-color)", flexWrap: "wrap" }}>
                <span style={{ fontSize: "0.9rem", fontWeight: 500 }}>Select stress-test load count (number of candidates):</span>
                <select 
                  value={benchmarkCount} 
                  onChange={e => setBenchmarkCount(Number(e.target.value))}
                  style={{ background: "var(--input-bg)", color: "var(--text-primary)", border: "1px solid var(--border-color)", padding: "0.4rem 0.8rem", borderRadius: "6px", fontSize: "0.85rem", cursor: "pointer" }}
                  disabled={isBenchmarking}
                >
                  <option value="100">100 Candidates</option>
                  <option value="1000">1,000 Candidates</option>
                  <option value="5000">5,000 Candidates</option>
                  <option value="10000">10,000 Candidates</option>
                  <option value="20000">20,000 Candidates</option>
                </select>
                <button 
                  onClick={handleRunBenchmark}
                  disabled={isBenchmarking}
                  style={{ 
                    background: "linear-gradient(135deg, var(--accent-cyan), var(--accent-purple))", 
                    color: "white", 
                    border: "none", 
                    padding: "0.5rem 1.2rem", 
                    borderRadius: "6px", 
                    fontSize: "0.85rem", 
                    fontWeight: 600, 
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.5rem"
                  }}
                >
                  {isBenchmarking ? "Running Benchmark..." : "Run Scalability Benchmark"}
                </button>
              </div>

              {isBenchmarking && (
                <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "300px", color: "var(--text-secondary)", flexDirection: "column", gap: "1rem" }}>
                  <div className="loading-spinner" style={{ width: "40px", height: "40px", border: "4px solid rgba(255,255,255,0.1)", borderTopColor: "var(--accent-cyan)", borderRadius: "50%", animation: "spin 1s linear infinite" }}></div>
                  <p>Generating mock candidates and running the pipeline on the server...</p>
                </div>
              )}

              {benchmarkMetrics && !isBenchmarking && (
                <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem" }}>
                    
                    <div style={{ background: "rgba(255,255,255,0.01)", border: "1px solid var(--border-color)", padding: "1rem", borderRadius: "8px", textAlign: "center" }}>
                      <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "1px" }}>Execution Time</div>
                      <div style={{ fontSize: "2rem", fontWeight: 700, margin: "0.5rem 0", color: "var(--accent-cyan)" }}>{benchmarkMetrics.executionTimeMs} ms</div>
                      <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>{(benchmarkMetrics.executionTimeMs / 1000).toFixed(2)} seconds total</div>
                    </div>

                    <div style={{ background: "rgba(255,255,255,0.01)", border: "1px solid var(--border-color)", padding: "1rem", borderRadius: "8px", textAlign: "center" }}>
                      <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "1px" }}>Throughput</div>
                      <div style={{ fontSize: "2rem", fontWeight: 700, margin: "0.5rem 0", color: "#4caf50" }}>{benchmarkMetrics.throughput.toLocaleString()}</div>
                      <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>Candidates processed / sec</div>
                    </div>

                    <div style={{ background: "rgba(255,255,255,0.01)", border: "1px solid var(--border-color)", padding: "1rem", borderRadius: "8px", textAlign: "center" }}>
                      <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "1px" }}>Memory Increase</div>
                      <div style={{ fontSize: "2rem", fontWeight: 700, margin: "0.5rem 0", color: "var(--accent-purple)" }}>{benchmarkMetrics.memoryIncreaseMb} MB</div>
                      <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>Node heap memory delta</div>
                    </div>

                    <div style={{ background: "rgba(255,255,255,0.01)", border: "1px solid var(--border-color)", padding: "1rem", borderRadius: "8px", textAlign: "center" }}>
                      <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "1px" }}>CPU Time Used</div>
                      <div style={{ fontSize: "2rem", fontWeight: 700, margin: "0.5rem 0", color: "hsla(38, 92%, 50%, 1)" }}>{benchmarkMetrics.cpuTimeMs} ms</div>
                      <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>User + System thread CPU</div>
                    </div>

                  </div>

                  <div style={{ background: "rgba(0,0,0,0.15)", border: "1px solid var(--border-color)", borderRadius: "8px", padding: "1rem" }}>
                    <h3 style={{ fontSize: "1rem", fontWeight: 600, marginBottom: "0.75rem" }}>Dataset & Pipeline Details</h3>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "1rem", fontSize: "0.85rem" }}>
                      <div><span style={{ color: "var(--text-secondary)" }}>Total Ingested Records: </span><strong>{benchmarkMetrics.inputCount.toLocaleString()}</strong></div>
                      <div><span style={{ color: "var(--text-secondary)" }}>Canonical Golden Records: </span><strong>{benchmarkMetrics.resolvedCount.toLocaleString()}</strong></div>
                      <div><span style={{ color: "var(--text-secondary)" }}>Duplicates Detected: </span><strong>{benchmarkMetrics.duplicatesCount.toLocaleString()}</strong></div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {results && activeOutputTab === "projected" && (
            <pre className="output-code">
              {JSON.stringify(results.projected, null, 2)}
            </pre>
          )}

          {results && activeOutputTab === "golden" && (
            <pre className="output-code">
              {JSON.stringify(results.golden_records, null, 2)}
            </pre>
          )}

          {results && activeOutputTab === "duplicates" && (
            <div>
              {results.possible_duplicates.length === 0 ? (
                <div style={{ color: "var(--text-secondary)", padding: "2rem", textAlign: "center" }}>
                  No potential duplicate candidates flagged. All matched records were auto-merged securely.
                </div>
              ) : (
                <div className="card-list">
                  {results.possible_duplicates.map((dup, i) => (
                    <div key={i} className="candidate-card" style={{ borderColor: "hsla(38, 92%, 50%, 0.4)" }}>
                      <div className="card-row">
                        <span className="badge badge-warning">Duplicate Detected</span>
                        <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>Match level: low</span>
                      </div>
                      <p style={{ fontSize: "0.95rem", fontWeight: 500 }}>{dup.reason}</p>
                      <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                        Grouped candidates: {dup.candidate_ids.join(" , ")}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {results && activeOutputTab === "visual" && (
            <div className="card-list" style={{ maxHeight: "600px", overflowY: "auto" }}>
              {(results.projected || results.golden_records).map((rec: any, idx: number) => {
                const isProjected = results.projected !== undefined;
                
                const nameKey = isProjected 
                  ? (["name", "full_name", "candidate_name", "fullName"].find(k => k in rec) || Object.keys(rec)[0])
                  : "full_name";
                  
                const idKey = isProjected
                  ? (["id", "candidate_id", "candidateId"].find(k => k in rec) || "")
                  : "candidate_id";
                  
                const displayName = rec[nameKey] || "Name Unknown";
                const displayId = idKey ? rec[idKey] : (isProjected ? `Profile #${idx + 1}` : rec.candidate_id);
                
                const dataFields = isProjected
                  ? Object.entries(rec).filter(([key]) => !key.startsWith("_") && key !== nameKey && key !== idKey)
                  : [];
                
                if (!isProjected) {
                  return (
                    <div key={idx} className="candidate-card">
                      <div className="card-row">
                        <h3 style={{ fontSize: "1.1rem", fontWeight: 600 }}>{rec.full_name || "Name Unknown"}</h3>
                        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
                          <span className="badge badge-success">Confidence</span>
                          <span style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--accent-cyan)" }}>
                            {(rec.overall_confidence * 100).toFixed(0)}%
                          </span>
                        </div>
                      </div>

                      <p style={{ fontSize: "0.95rem", color: "var(--text-secondary)", fontStyle: rec.headline ? "italic" : "normal", marginBottom: "0.75rem" }}>
                        {rec.headline || "No professional headline"}
                      </p>

                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem", marginBottom: "1rem" }}>
                        <div>
                          <h4 style={{ fontSize: "0.85rem", color: "var(--text-secondary)", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.25rem", marginBottom: "0.5rem" }}>Contact & Info</h4>
                          <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem", fontSize: "0.85rem" }}>
                            <div><span style={{ color: "var(--text-secondary)" }}>Emails: </span>{rec.emails.join(", ") || "N/A"}</div>
                            <div><span style={{ color: "var(--text-secondary)" }}>Phones: </span>{rec.phones.join(", ") || "N/A"}</div>
                            <div><span style={{ color: "var(--text-secondary)" }}>Location: </span>{rec.location.city ? `${rec.location.city}${rec.location.region ? `, ${rec.location.region}` : ""}${rec.location.country ? `, ${rec.location.country}` : ""}` : "N/A"}</div>
                            <div><span style={{ color: "var(--text-secondary)" }}>Experience: </span>{rec.years_experience !== null ? `${rec.years_experience} years` : "N/A"}</div>
                            <div>
                              <span style={{ color: "var(--text-secondary)" }}>Links: </span>
                              {rec.links?.linkedin && <a href={rec.links.linkedin} target="_blank" rel="noreferrer" style={{ color: "var(--accent-cyan)", marginRight: "0.5rem" }}>LinkedIn</a>}
                              {rec.links?.github && <a href={rec.links.github} target="_blank" rel="noreferrer" style={{ color: "var(--accent-cyan)", marginRight: "0.5rem" }}>GitHub</a>}
                              {rec.links?.portfolio && <a href={rec.links.portfolio} target="_blank" rel="noreferrer" style={{ color: "var(--accent-cyan)", marginRight: "0.5rem" }}>Portfolio</a>}
                              {rec.links?.other && rec.links.other.map((link: string, i: number) => (
                                <a key={i} href={link} target="_blank" rel="noreferrer" style={{ color: "var(--accent-cyan)", marginRight: "0.5rem" }}>Link {i+1}</a>
                              ))}
                              {!rec.links?.linkedin && !rec.links?.github && !rec.links?.portfolio && (!rec.links?.other || rec.links.other.length === 0) && "None"}
                            </div>
                          </div>
                        </div>

                        <div>
                          <h4 style={{ fontSize: "0.85rem", color: "var(--text-secondary)", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.25rem", marginBottom: "0.5rem" }}>Skills</h4>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
                            {rec.skills.map((s: any, i: number) => (
                              <span key={i} className="badge badge-info" style={{ fontSize: "0.7rem" }}>
                                {s.name} ({(s.confidence * 100).toFixed(0)}%)
                              </span>
                            ))}
                            {rec.skills.length === 0 && <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>None detected</span>}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem", marginBottom: "1rem" }}>
                        <div>
                          <h4 style={{ fontSize: "0.85rem", color: "var(--text-secondary)", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.25rem", marginBottom: "0.5rem" }}>Experience History</h4>
                          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                            {rec.experience.map((exp: any, i: number) => (
                              <div key={i} style={{ fontSize: "0.8rem", background: "rgba(255,255,255,0.01)", border: "1px solid var(--border-color)", borderRadius: "6px", padding: "0.5rem" }}>
                                <div style={{ fontWeight: 600 }}>{exp.title} at {exp.company}</div>
                                <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>{exp.start || "N/A"} - {exp.end || "Present"}</div>
                                {exp.summary && <div style={{ fontSize: "0.75rem", marginTop: "0.25rem" }}>{exp.summary}</div>}
                              </div>
                            ))}
                            {rec.experience.length === 0 && <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>No experience listed</span>}
                          </div>
                        </div>

                        <div>
                          <h4 style={{ fontSize: "0.85rem", color: "var(--text-secondary)", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.25rem", marginBottom: "0.5rem" }}>Education</h4>
                          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                            {rec.education.map((edu: any, i: number) => (
                              <div key={i} style={{ fontSize: "0.8rem", background: "rgba(255,255,255,0.01)", border: "1px solid var(--border-color)", borderRadius: "6px", padding: "0.5rem" }}>
                                <div style={{ fontWeight: 600 }}>{edu.degree || "Degree"} in {edu.field || "N/A"}</div>
                                <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>{edu.institution} {edu.end_year ? `(Graduated ${edu.end_year})` : ""}</div>
                              </div>
                            ))}
                            {rec.education.length === 0 && <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>No education listed</span>}
                          </div>
                        </div>
                      </div>

                      <div style={{ background: "rgba(0,0,0,0.2)", borderRadius: "8px", padding: "0.75rem", border: "1px solid var(--border-color)", fontSize: "0.8rem", display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                        <div style={{ fontWeight: 600, color: "var(--text-secondary)", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.25rem", marginBottom: "0.25rem" }}>Provenance & Traceability</div>
                        {rec.provenance.map((p: any, i: number) => (
                          <div key={i} style={{ display: "flex", justifyContent: "space-between" }}>
                            <span>Field <strong style={{ color: "var(--accent-cyan)" }}>{p.field}</strong> sourced from <strong style={{ color: "var(--accent-purple)" }}>{p.source}</strong></span>
                            <span style={{ color: "var(--text-secondary)", fontSize: "0.75rem" }}>({p.method})</span>
                          </div>
                        ))}
                        {rec.provenance.length === 0 && <span style={{ color: "var(--text-secondary)" }}>No provenance entries</span>}
                      </div>

                      <div style={{ borderTop: "1px solid var(--border-color)", paddingTop: "0.5rem", marginTop: "0.75rem", fontSize: "0.75rem", color: "var(--text-secondary)", display: "flex", justifyContent: "space-between" }}>
                        <span>Sources: {rec.source_record_ids.join(", ")}</span>
                        <span>ID: {rec.candidate_id}</span>
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={idx} className="candidate-card">
                    <div className="card-row">
                      <h3 style={{ fontSize: "1.1rem", fontWeight: 600 }}>{displayName}</h3>
                      {rec._confidence?.overall !== undefined && (
                        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
                          <span className="badge badge-success">Confidence</span>
                          <span style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--accent-cyan)" }}>
                            {(rec._confidence.overall * 100).toFixed(0)}%
                          </span>
                        </div>
                      )}
                    </div>
                    
                    <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem", margin: "0.75rem 0", fontSize: "0.85rem" }}>
                      {dataFields.map(([key, val]: [string, any]) => {
                        const formattedKey = key
                          .replace(/_/g, " ")
                          .replace(/\b\w/g, c => c.toUpperCase());
                          
                        let formattedVal = "";
                        if (val === null || val === undefined) {
                          formattedVal = "N/A";
                        } else if (Array.isArray(val)) {
                          if (val.length === 0) {
                            formattedVal = "None";
                          } else if (typeof val[0] === "object") {
                            return (
                              <div key={key} style={{ marginTop: "0.5rem" }}>
                                <div style={{ color: "var(--text-secondary)", marginBottom: "0.25rem", fontWeight: 500 }}>{formattedKey}:</div>
                                <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                                  {val.map((item: any, i: number) => {
                                    const desc = item.name 
                                      ? `${item.name}${item.confidence !== undefined ? ` (${Math.round(item.confidence * 100)}%)` : ""}`
                                      : item.company 
                                        ? `${item.title || "Role"} at ${item.company}${item.start ? ` (${item.start} - ${item.end || "Present"})` : ""}`
                                        : item.degree
                                          ? `${item.degree} in ${item.field || "N/A"} from ${item.institution || "N/A"}`
                                          : JSON.stringify(item);
                                    return (
                                      <div key={i} style={{ padding: "0.4rem", background: "rgba(255,255,255,0.02)", border: "1px solid var(--border-color)", borderRadius: "6px", fontSize: "0.75rem" }}>
                                        {desc}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          } else {
                            formattedVal = val.join(", ");
                          }
                        } else if (typeof val === "object") {
                          formattedVal = JSON.stringify(val);
                        } else {
                          formattedVal = String(val);
                        }
                        
                        return (
                          <div key={key}>
                            <span style={{ color: "var(--text-secondary)" }}>{formattedKey}: </span>
                            {formattedVal}
                          </div>
                        );
                      })}
                    </div>
                    
                    {rec._provenance && (
                      <div style={{ background: "rgba(0,0,0,0.2)", borderRadius: "8px", padding: "0.75rem", border: "1px solid var(--border-color)", fontSize: "0.8rem", marginTop: "0.75rem", display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                        <div style={{ fontWeight: 600, color: "var(--text-secondary)", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.25rem", marginBottom: "0.25rem" }}>Provenance & Traceability</div>
                        {rec._provenance.map((p: any, i: number) => (
                          <div key={i} style={{ display: "flex", justifyContent: "space-between" }}>
                            <span>Field <strong style={{ color: "var(--accent-cyan)" }}>{p.field}</strong> sourced from <strong style={{ color: "var(--accent-purple)" }}>{p.source}</strong></span>
                            <span style={{ color: "var(--text-secondary)", fontSize: "0.75rem" }}>({p.method})</span>
                          </div>
                        ))}
                      </div>
                    )}
                    
                    <div style={{ borderTop: "1px solid var(--border-color)", paddingTop: "0.5rem", marginTop: "0.75rem", fontSize: "0.75rem", color: "var(--text-secondary)", display: "flex", justifyContent: "space-between" }}>
                      <span>Profile Identifier: {displayId}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
