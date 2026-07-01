async function test() {
  try {
    const res = await fetch('http://localhost:4088/api/sample-data');
    const data = await res.json();
    console.log('1. Sample Data Endpoint: SUCCESS. Keys fetched:', Object.keys(data));

    const body = {
      csvContent: data.csv,
      atsJsonContent: JSON.parse(data.ats),
      githubUsernames: ['PiyushXTZ'],
      projectionConfig: {
        fields: [
          { path: 'id', from: 'candidate_id', type: 'string', required: true },
          { path: 'name', from: 'full_name', type: 'string', required: true },
          { path: 'email', from: 'emails[0]', type: 'string' },
          { path: 'phone_number', from: 'phones[0]', type: 'string', normalize: 'E164' },
          { path: 'current_employer', from: 'company', type: 'string' },
          { path: 'job_role', from: 'title', type: 'string' },
          { path: 'skills', from: 'skills', type: 'array' }
        ],
        include_confidence: true,
        include_provenance: true,
        include_explain: true,
        on_missing: 'null'
      }
    };

    const processRes = await fetch('http://localhost:4088/api/process', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const processData = await processRes.json();

    console.log('2. Process Pipeline Endpoint: SUCCESS.');
    console.log('Golden Records count:', processData.golden_records.length);
    console.log('Duplicate Candidates count:', processData.possible_duplicates.length);
    console.log('Sample Golden Record (Default Output Schema):', JSON.stringify(processData.golden_records[0], null, 2));
    console.log('Sample Projected Candidate:', processData.projected[0]);
  } catch (e) {
    console.error('API Verification FAILED:', e);
  }
}

test();
