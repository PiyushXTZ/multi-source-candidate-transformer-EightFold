import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useEffect } from "react";
export default function App() {
    // Input fields
    const [csvContent, setCsvContent] = useState("");
    const [atsContent, setAtsContent] = useState("");
    const [githubUsernames, setGithubUsernames] = useState("");
    const [activeInputTab, setActiveInputTab] = useState("csv");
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
    const [error, setError] = useState(null);
    const [results, setResults] = useState(null);
    const [activeOutputTab, setActiveOutputTab] = useState("projected");
    const [benchmarkCount, setBenchmarkCount] = useState(1000);
    const [benchmarkMetrics, setBenchmarkMetrics] = useState(null);
    const [isBenchmarking, setIsBenchmarking] = useState(false);
    // Fetch sample data on mount
    useEffect(() => {
        fetch("/api/sample-data")
            .then(res => {
            if (!res.ok)
                throw new Error("Failed to load sample data");
            return res.json();
        })
            .then(data => {
            if (data.csv)
                setCsvContent(data.csv);
            if (data.ats)
                setAtsContent(typeof data.ats === "string" ? data.ats : JSON.stringify(data.ats, null, 2));
            if (data.github)
                setGithubUsernames(data.github.replace(/\r?\n/g, ", "));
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
                }
                catch {
                    throw new Error("Invalid ATS JSON formatting.");
                }
            }
            let parsedTrust = null;
            if (trustMatrixJson.trim()) {
                try {
                    parsedTrust = JSON.parse(trustMatrixJson);
                }
                catch {
                    throw new Error("Invalid Trust Matrix JSON formatting.");
                }
            }
            let parsedProj = null;
            if (projectionConfigJson.trim()) {
                try {
                    parsedProj = JSON.parse(projectionConfigJson);
                }
                catch {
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
            }
            else {
                setActiveOutputTab("golden");
            }
        }
        catch (err) {
            setError(err.message);
        }
        finally {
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
            }
            else {
                alert("Benchmark failed: " + data.error);
            }
        }
        catch (e) {
            alert("Error contacting benchmark server: " + e.message);
        }
        finally {
            setIsBenchmarking(false);
        }
    };
    return (_jsxs("div", { className: "app-container", children: [_jsxs("header", { children: [_jsxs("div", { className: "logo", children: [_jsx("h1", { children: "Multi-Source Candidate Data Transformer" }), _jsx("p", { children: "Orchestrate data normalizers, disjoint-set clustering (Union-Find), trust-weighted field conflict resolvers, and runtime schema projections." })] }), _jsx("button", { className: "run-btn", onClick: handleRunPipeline, disabled: loading, children: loading ? "Processing Pipeline..." : "Execute Pipeline" })] }), error && (_jsxs("div", { className: "panel", style: { borderColor: "var(--accent-rose)", background: "hsla(346, 77%, 49%, 0.05)" }, children: [_jsx("span", { className: "badge badge-danger", style: { marginBottom: "0.5rem" }, children: "Error" }), _jsx("p", { style: { color: "var(--accent-rose)", fontWeight: 500 }, children: error })] })), _jsxs("div", { className: "workspace-grid", children: [_jsxs("div", { className: "inputs-container", children: [_jsxs("div", { className: "panel", children: [_jsx("h2", { className: "panel-title", children: "Data Sources" }), _jsxs("div", { className: "tabs-header", children: [_jsx("button", { className: `tab-btn ${activeInputTab === "csv" ? "active" : ""}`, onClick: () => setActiveInputTab("csv"), children: "Recruiter CSV" }), _jsx("button", { className: `tab-btn ${activeInputTab === "ats" ? "active" : ""}`, onClick: () => setActiveInputTab("ats"), children: "ATS JSON" }), _jsx("button", { className: `tab-btn ${activeInputTab === "github" ? "active" : ""}`, onClick: () => setActiveInputTab("github"), children: "GitHub Logins" }), _jsx("button", { className: `tab-btn ${activeInputTab === "trust" ? "active" : ""}`, onClick: () => setActiveInputTab("trust"), children: "Trust Matrix" })] }), activeInputTab === "csv" && (_jsxs("div", { className: "textarea-group", children: [_jsx("label", { children: "Raw CSV candidate data" }), _jsx("textarea", { value: csvContent, onChange: e => setCsvContent(e.target.value), placeholder: "name,email,phone,company,title,location..." })] })), activeInputTab === "ats" && (_jsxs("div", { className: "textarea-group", children: [_jsx("label", { children: "Raw ATS JSON candidates array" }), _jsx("textarea", { value: atsContent, onChange: e => setAtsContent(e.target.value), placeholder: '{ "candidates": [...] }' })] })), activeInputTab === "github" && (_jsxs("div", { className: "textarea-group", children: [_jsx("label", { children: "GitHub user logins (separated by comma)" }), _jsx("input", { type: "text", className: "text-field", value: githubUsernames, onChange: e => setGithubUsernames(e.target.value), placeholder: "e.g. PiyushXTZ, gaearon" }), _jsx("span", { style: { fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: "0.5rem" }, children: "Fetched repositories will extract public code language flags as candidate skills." })] })), activeInputTab === "trust" && (_jsxs("div", { className: "textarea-group", children: [_jsx("label", { children: "Source trust weight scores (per field)" }), _jsx("textarea", { value: trustMatrixJson, onChange: e => setTrustMatrixJson(e.target.value) })] }))] }), _jsxs("div", { className: "panel", children: [_jsx("h2", { className: "panel-title", children: "Output Projection Config" }), _jsxs("div", { className: "textarea-group", children: [_jsx("label", { children: "Runtime field mappings & metadata options" }), _jsx("textarea", { value: projectionConfigJson, onChange: e => setProjectionConfigJson(e.target.value) })] })] })] }), _jsxs("div", { className: "panel", style: { minHeight: "600px" }, children: [_jsx("h2", { className: "panel-title", children: "Pipeline Results" }), _jsxs("div", { className: "tabs-header", children: [_jsx("button", { className: `tab-btn ${activeOutputTab === "projected" ? "active" : ""}`, onClick: () => setActiveOutputTab("projected"), disabled: !results, children: "Configurable Output" }), _jsx("button", { className: `tab-btn ${activeOutputTab === "golden" ? "active" : ""}`, onClick: () => setActiveOutputTab("golden"), disabled: !results, children: "Canonical Records" }), _jsx("button", { className: `tab-btn ${activeOutputTab === "duplicates" ? "active" : ""}`, onClick: () => setActiveOutputTab("duplicates"), disabled: !results, children: "Duplicates flagged" }), _jsx("button", { className: `tab-btn ${activeOutputTab === "visual" ? "active" : ""}`, onClick: () => setActiveOutputTab("visual"), disabled: !results, children: "Visual Profiles" }), _jsx("button", { className: `tab-btn ${activeOutputTab === "performance" ? "active" : ""}`, onClick: () => setActiveOutputTab("performance"), children: "Performance Monitor" })] }), !results && activeOutputTab !== "performance" && (_jsxs("div", { style: { display: "flex", justifyContent: "center", alignItems: "center", height: "400px", color: "var(--text-secondary)", flexDirection: "column", gap: "1rem" }, children: [_jsxs("svg", { width: "48", height: "48", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.5", style: { opacity: 0.5 }, children: [_jsx("path", { d: "M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" }), _jsx("line", { x1: "4", y1: "22", x2: "4", y2: "15" })] }), _jsx("p", { children: "Configure input sources on the left and execute the pipeline to inspect results." })] })), activeOutputTab === "performance" && (_jsxs("div", { style: { padding: "1.5rem 0", display: "flex", flexDirection: "column", gap: "1.5rem" }, children: [_jsxs("div", { style: { display: "flex", alignItems: "center", gap: "1rem", background: "rgba(255,255,255,0.02)", padding: "1rem", borderRadius: "8px", border: "1px solid var(--border-color)", flexWrap: "wrap" }, children: [_jsx("span", { style: { fontSize: "0.9rem", fontWeight: 500 }, children: "Select stress-test load count (number of candidates):" }), _jsxs("select", { value: benchmarkCount, onChange: e => setBenchmarkCount(Number(e.target.value)), style: { background: "var(--input-bg)", color: "var(--text-primary)", border: "1px solid var(--border-color)", padding: "0.4rem 0.8rem", borderRadius: "6px", fontSize: "0.85rem", cursor: "pointer" }, disabled: isBenchmarking, children: [_jsx("option", { value: "100", children: "100 Candidates" }), _jsx("option", { value: "1000", children: "1,000 Candidates" }), _jsx("option", { value: "5000", children: "5,000 Candidates" }), _jsx("option", { value: "10000", children: "10,000 Candidates" }), _jsx("option", { value: "20000", children: "20,000 Candidates" })] }), _jsx("button", { onClick: handleRunBenchmark, disabled: isBenchmarking, style: {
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
                                                }, children: isBenchmarking ? "Running Benchmark..." : "Run Scalability Benchmark" })] }), isBenchmarking && (_jsxs("div", { style: { display: "flex", justifyContent: "center", alignItems: "center", height: "300px", color: "var(--text-secondary)", flexDirection: "column", gap: "1rem" }, children: [_jsx("div", { className: "loading-spinner", style: { width: "40px", height: "40px", border: "4px solid rgba(255,255,255,0.1)", borderTopColor: "var(--accent-cyan)", borderRadius: "50%", animation: "spin 1s linear infinite" } }), _jsx("p", { children: "Generating mock candidates and running the pipeline on the server..." })] })), benchmarkMetrics && !isBenchmarking && (_jsxs("div", { style: { display: "flex", flexDirection: "column", gap: "1.5rem" }, children: [_jsxs("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem" }, children: [_jsxs("div", { style: { background: "rgba(255,255,255,0.01)", border: "1px solid var(--border-color)", padding: "1rem", borderRadius: "8px", textAlign: "center" }, children: [_jsx("div", { style: { fontSize: "0.8rem", color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "1px" }, children: "Execution Time" }), _jsxs("div", { style: { fontSize: "2rem", fontWeight: 700, margin: "0.5rem 0", color: "var(--accent-cyan)" }, children: [benchmarkMetrics.executionTimeMs, " ms"] }), _jsxs("div", { style: { fontSize: "0.75rem", color: "var(--text-secondary)" }, children: [(benchmarkMetrics.executionTimeMs / 1000).toFixed(2), " seconds total"] })] }), _jsxs("div", { style: { background: "rgba(255,255,255,0.01)", border: "1px solid var(--border-color)", padding: "1rem", borderRadius: "8px", textAlign: "center" }, children: [_jsx("div", { style: { fontSize: "0.8rem", color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "1px" }, children: "Throughput" }), _jsx("div", { style: { fontSize: "2rem", fontWeight: 700, margin: "0.5rem 0", color: "#4caf50" }, children: benchmarkMetrics.throughput.toLocaleString() }), _jsx("div", { style: { fontSize: "0.75rem", color: "var(--text-secondary)" }, children: "Candidates processed / sec" })] }), _jsxs("div", { style: { background: "rgba(255,255,255,0.01)", border: "1px solid var(--border-color)", padding: "1rem", borderRadius: "8px", textAlign: "center" }, children: [_jsx("div", { style: { fontSize: "0.8rem", color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "1px" }, children: "Memory Increase" }), _jsxs("div", { style: { fontSize: "2rem", fontWeight: 700, margin: "0.5rem 0", color: "var(--accent-purple)" }, children: [benchmarkMetrics.memoryIncreaseMb, " MB"] }), _jsx("div", { style: { fontSize: "0.75rem", color: "var(--text-secondary)" }, children: "Node heap memory delta" })] }), _jsxs("div", { style: { background: "rgba(255,255,255,0.01)", border: "1px solid var(--border-color)", padding: "1rem", borderRadius: "8px", textAlign: "center" }, children: [_jsx("div", { style: { fontSize: "0.8rem", color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "1px" }, children: "CPU Time Used" }), _jsxs("div", { style: { fontSize: "2rem", fontWeight: 700, margin: "0.5rem 0", color: "hsla(38, 92%, 50%, 1)" }, children: [benchmarkMetrics.cpuTimeMs, " ms"] }), _jsx("div", { style: { fontSize: "0.75rem", color: "var(--text-secondary)" }, children: "User + System thread CPU" })] })] }), _jsxs("div", { style: { background: "rgba(0,0,0,0.15)", border: "1px solid var(--border-color)", borderRadius: "8px", padding: "1rem" }, children: [_jsx("h3", { style: { fontSize: "1rem", fontWeight: 600, marginBottom: "0.75rem" }, children: "Dataset & Pipeline Details" }), _jsxs("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "1rem", fontSize: "0.85rem" }, children: [_jsxs("div", { children: [_jsx("span", { style: { color: "var(--text-secondary)" }, children: "Total Ingested Records: " }), _jsx("strong", { children: benchmarkMetrics.inputCount.toLocaleString() })] }), _jsxs("div", { children: [_jsx("span", { style: { color: "var(--text-secondary)" }, children: "Canonical Golden Records: " }), _jsx("strong", { children: benchmarkMetrics.resolvedCount.toLocaleString() })] }), _jsxs("div", { children: [_jsx("span", { style: { color: "var(--text-secondary)" }, children: "Duplicates Detected: " }), _jsx("strong", { children: benchmarkMetrics.duplicatesCount.toLocaleString() })] })] })] })] }))] })), results && activeOutputTab === "projected" && (_jsx("pre", { className: "output-code", children: JSON.stringify(results.projected, null, 2) })), results && activeOutputTab === "golden" && (_jsx("pre", { className: "output-code", children: JSON.stringify(results.golden_records, null, 2) })), results && activeOutputTab === "duplicates" && (_jsx("div", { children: results.possible_duplicates.length === 0 ? (_jsx("div", { style: { color: "var(--text-secondary)", padding: "2rem", textAlign: "center" }, children: "No potential duplicate candidates flagged. All matched records were auto-merged securely." })) : (_jsx("div", { className: "card-list", children: results.possible_duplicates.map((dup, i) => (_jsxs("div", { className: "candidate-card", style: { borderColor: "hsla(38, 92%, 50%, 0.4)" }, children: [_jsxs("div", { className: "card-row", children: [_jsx("span", { className: "badge badge-warning", children: "Duplicate Detected" }), _jsx("span", { style: { fontSize: "0.85rem", color: "var(--text-secondary)" }, children: "Match level: low" })] }), _jsx("p", { style: { fontSize: "0.95rem", fontWeight: 500 }, children: dup.reason }), _jsxs("p", { style: { fontSize: "0.85rem", color: "var(--text-secondary)" }, children: ["Grouped candidates: ", dup.candidate_ids.join(" , ")] })] }, i))) })) })), results && activeOutputTab === "visual" && (_jsx("div", { className: "card-list", style: { maxHeight: "600px", overflowY: "auto" }, children: (results.projected || results.golden_records).map((rec, idx) => {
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
                                        return (_jsxs("div", { className: "candidate-card", children: [_jsxs("div", { className: "card-row", children: [_jsx("h3", { style: { fontSize: "1.1rem", fontWeight: 600 }, children: rec.full_name || "Name Unknown" }), _jsxs("div", { style: { display: "flex", flexDirection: "column", alignItems: "flex-end" }, children: [_jsx("span", { className: "badge badge-success", children: "Confidence" }), _jsxs("span", { style: { fontSize: "0.8rem", fontWeight: 600, color: "var(--accent-cyan)" }, children: [(rec.overall_confidence * 100).toFixed(0), "%"] })] })] }), _jsx("p", { style: { fontSize: "0.95rem", color: "var(--text-secondary)", fontStyle: rec.headline ? "italic" : "normal", marginBottom: "0.75rem" }, children: rec.headline || "No professional headline" }), _jsxs("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem", marginBottom: "1rem" }, children: [_jsxs("div", { children: [_jsx("h4", { style: { fontSize: "0.85rem", color: "var(--text-secondary)", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.25rem", marginBottom: "0.5rem" }, children: "Contact & Info" }), _jsxs("div", { style: { display: "flex", flexDirection: "column", gap: "0.25rem", fontSize: "0.85rem" }, children: [_jsxs("div", { children: [_jsx("span", { style: { color: "var(--text-secondary)" }, children: "Emails: " }), rec.emails.join(", ") || "N/A"] }), _jsxs("div", { children: [_jsx("span", { style: { color: "var(--text-secondary)" }, children: "Phones: " }), rec.phones.join(", ") || "N/A"] }), _jsxs("div", { children: [_jsx("span", { style: { color: "var(--text-secondary)" }, children: "Location: " }), rec.location.city ? `${rec.location.city}${rec.location.region ? `, ${rec.location.region}` : ""}${rec.location.country ? `, ${rec.location.country}` : ""}` : "N/A"] }), _jsxs("div", { children: [_jsx("span", { style: { color: "var(--text-secondary)" }, children: "Experience: " }), rec.years_experience !== null ? `${rec.years_experience} years` : "N/A"] }), _jsxs("div", { children: [_jsx("span", { style: { color: "var(--text-secondary)" }, children: "Links: " }), rec.links?.linkedin && _jsx("a", { href: rec.links.linkedin, target: "_blank", rel: "noreferrer", style: { color: "var(--accent-cyan)", marginRight: "0.5rem" }, children: "LinkedIn" }), rec.links?.github && _jsx("a", { href: rec.links.github, target: "_blank", rel: "noreferrer", style: { color: "var(--accent-cyan)", marginRight: "0.5rem" }, children: "GitHub" }), rec.links?.portfolio && _jsx("a", { href: rec.links.portfolio, target: "_blank", rel: "noreferrer", style: { color: "var(--accent-cyan)", marginRight: "0.5rem" }, children: "Portfolio" }), rec.links?.other && rec.links.other.map((link, i) => (_jsxs("a", { href: link, target: "_blank", rel: "noreferrer", style: { color: "var(--accent-cyan)", marginRight: "0.5rem" }, children: ["Link ", i + 1] }, i))), !rec.links?.linkedin && !rec.links?.github && !rec.links?.portfolio && (!rec.links?.other || rec.links.other.length === 0) && "None"] })] })] }), _jsxs("div", { children: [_jsx("h4", { style: { fontSize: "0.85rem", color: "var(--text-secondary)", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.25rem", marginBottom: "0.5rem" }, children: "Skills" }), _jsxs("div", { style: { display: "flex", flexWrap: "wrap", gap: "0.4rem" }, children: [rec.skills.map((s, i) => (_jsxs("span", { className: "badge badge-info", style: { fontSize: "0.7rem" }, children: [s.name, " (", (s.confidence * 100).toFixed(0), "%)"] }, i))), rec.skills.length === 0 && _jsx("span", { style: { fontSize: "0.85rem", color: "var(--text-secondary)" }, children: "None detected" })] })] })] }), _jsxs("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem", marginBottom: "1rem" }, children: [_jsxs("div", { children: [_jsx("h4", { style: { fontSize: "0.85rem", color: "var(--text-secondary)", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.25rem", marginBottom: "0.5rem" }, children: "Experience History" }), _jsxs("div", { style: { display: "flex", flexDirection: "column", gap: "0.5rem" }, children: [rec.experience.map((exp, i) => (_jsxs("div", { style: { fontSize: "0.8rem", background: "rgba(255,255,255,0.01)", border: "1px solid var(--border-color)", borderRadius: "6px", padding: "0.5rem" }, children: [_jsxs("div", { style: { fontWeight: 600 }, children: [exp.title, " at ", exp.company] }), _jsxs("div", { style: { fontSize: "0.75rem", color: "var(--text-secondary)" }, children: [exp.start || "N/A", " - ", exp.end || "Present"] }), exp.summary && _jsx("div", { style: { fontSize: "0.75rem", marginTop: "0.25rem" }, children: exp.summary })] }, i))), rec.experience.length === 0 && _jsx("span", { style: { fontSize: "0.85rem", color: "var(--text-secondary)" }, children: "No experience listed" })] })] }), _jsxs("div", { children: [_jsx("h4", { style: { fontSize: "0.85rem", color: "var(--text-secondary)", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.25rem", marginBottom: "0.5rem" }, children: "Education" }), _jsxs("div", { style: { display: "flex", flexDirection: "column", gap: "0.5rem" }, children: [rec.education.map((edu, i) => (_jsxs("div", { style: { fontSize: "0.8rem", background: "rgba(255,255,255,0.01)", border: "1px solid var(--border-color)", borderRadius: "6px", padding: "0.5rem" }, children: [_jsxs("div", { style: { fontWeight: 600 }, children: [edu.degree || "Degree", " in ", edu.field || "N/A"] }), _jsxs("div", { style: { fontSize: "0.75rem", color: "var(--text-secondary)" }, children: [edu.institution, " ", edu.end_year ? `(Graduated ${edu.end_year})` : ""] })] }, i))), rec.education.length === 0 && _jsx("span", { style: { fontSize: "0.85rem", color: "var(--text-secondary)" }, children: "No education listed" })] })] })] }), _jsxs("div", { style: { background: "rgba(0,0,0,0.2)", borderRadius: "8px", padding: "0.75rem", border: "1px solid var(--border-color)", fontSize: "0.8rem", display: "flex", flexDirection: "column", gap: "0.25rem" }, children: [_jsx("div", { style: { fontWeight: 600, color: "var(--text-secondary)", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.25rem", marginBottom: "0.25rem" }, children: "Provenance & Traceability" }), rec.provenance.map((p, i) => (_jsxs("div", { style: { display: "flex", justifyContent: "space-between" }, children: [_jsxs("span", { children: ["Field ", _jsx("strong", { style: { color: "var(--accent-cyan)" }, children: p.field }), " sourced from ", _jsx("strong", { style: { color: "var(--accent-purple)" }, children: p.source })] }), _jsxs("span", { style: { color: "var(--text-secondary)", fontSize: "0.75rem" }, children: ["(", p.method, ")"] })] }, i))), rec.provenance.length === 0 && _jsx("span", { style: { color: "var(--text-secondary)" }, children: "No provenance entries" })] }), _jsxs("div", { style: { borderTop: "1px solid var(--border-color)", paddingTop: "0.5rem", marginTop: "0.75rem", fontSize: "0.75rem", color: "var(--text-secondary)", display: "flex", justifyContent: "space-between" }, children: [_jsxs("span", { children: ["Sources: ", rec.source_record_ids.join(", ")] }), _jsxs("span", { children: ["ID: ", rec.candidate_id] })] })] }, idx));
                                    }
                                    return (_jsxs("div", { className: "candidate-card", children: [_jsxs("div", { className: "card-row", children: [_jsx("h3", { style: { fontSize: "1.1rem", fontWeight: 600 }, children: displayName }), rec._confidence?.overall !== undefined && (_jsxs("div", { style: { display: "flex", flexDirection: "column", alignItems: "flex-end" }, children: [_jsx("span", { className: "badge badge-success", children: "Confidence" }), _jsxs("span", { style: { fontSize: "0.8rem", fontWeight: 600, color: "var(--accent-cyan)" }, children: [(rec._confidence.overall * 100).toFixed(0), "%"] })] }))] }), _jsx("div", { style: { display: "flex", flexDirection: "column", gap: "0.35rem", margin: "0.75rem 0", fontSize: "0.85rem" }, children: dataFields.map(([key, val]) => {
                                                    const formattedKey = key
                                                        .replace(/_/g, " ")
                                                        .replace(/\b\w/g, c => c.toUpperCase());
                                                    let formattedVal = "";
                                                    if (val === null || val === undefined) {
                                                        formattedVal = "N/A";
                                                    }
                                                    else if (Array.isArray(val)) {
                                                        if (val.length === 0) {
                                                            formattedVal = "None";
                                                        }
                                                        else if (typeof val[0] === "object") {
                                                            return (_jsxs("div", { style: { marginTop: "0.5rem" }, children: [_jsxs("div", { style: { color: "var(--text-secondary)", marginBottom: "0.25rem", fontWeight: 500 }, children: [formattedKey, ":"] }), _jsx("div", { style: { display: "flex", flexDirection: "column", gap: "0.4rem" }, children: val.map((item, i) => {
                                                                            const desc = item.name
                                                                                ? `${item.name}${item.confidence !== undefined ? ` (${Math.round(item.confidence * 100)}%)` : ""}`
                                                                                : item.company
                                                                                    ? `${item.title || "Role"} at ${item.company}${item.start ? ` (${item.start} - ${item.end || "Present"})` : ""}`
                                                                                    : item.degree
                                                                                        ? `${item.degree} in ${item.field || "N/A"} from ${item.institution || "N/A"}`
                                                                                        : JSON.stringify(item);
                                                                            return (_jsx("div", { style: { padding: "0.4rem", background: "rgba(255,255,255,0.02)", border: "1px solid var(--border-color)", borderRadius: "6px", fontSize: "0.75rem" }, children: desc }, i));
                                                                        }) })] }, key));
                                                        }
                                                        else {
                                                            formattedVal = val.join(", ");
                                                        }
                                                    }
                                                    else if (typeof val === "object") {
                                                        formattedVal = JSON.stringify(val);
                                                    }
                                                    else {
                                                        formattedVal = String(val);
                                                    }
                                                    return (_jsxs("div", { children: [_jsxs("span", { style: { color: "var(--text-secondary)" }, children: [formattedKey, ": "] }), formattedVal] }, key));
                                                }) }), rec._provenance && (_jsxs("div", { style: { background: "rgba(0,0,0,0.2)", borderRadius: "8px", padding: "0.75rem", border: "1px solid var(--border-color)", fontSize: "0.8rem", marginTop: "0.75rem", display: "flex", flexDirection: "column", gap: "0.25rem" }, children: [_jsx("div", { style: { fontWeight: 600, color: "var(--text-secondary)", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.25rem", marginBottom: "0.25rem" }, children: "Provenance & Traceability" }), rec._provenance.map((p, i) => (_jsxs("div", { style: { display: "flex", justifyContent: "space-between" }, children: [_jsxs("span", { children: ["Field ", _jsx("strong", { style: { color: "var(--accent-cyan)" }, children: p.field }), " sourced from ", _jsx("strong", { style: { color: "var(--accent-purple)" }, children: p.source })] }), _jsxs("span", { style: { color: "var(--text-secondary)", fontSize: "0.75rem" }, children: ["(", p.method, ")"] })] }, i)))] })), _jsx("div", { style: { borderTop: "1px solid var(--border-color)", paddingTop: "0.5rem", marginTop: "0.75rem", fontSize: "0.75rem", color: "var(--text-secondary)", display: "flex", justifyContent: "space-between" }, children: _jsxs("span", { children: ["Profile Identifier: ", displayId] }) })] }, idx));
                                }) }))] })] })] }));
}
