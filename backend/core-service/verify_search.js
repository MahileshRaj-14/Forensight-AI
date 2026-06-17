
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// MOCK: Since we can't easily spin up the full express server in this script without dependencies,
// we will verify the Supabase query logic directly if possible, OR 
// we can try to hit the running server if the user has it up.
// Given I cannot ensure the server is running, I'll simulate the search query logic 
// using the supabase client directly, which reflects what the controller does.

// You need to fill these if they aren't in .env, but usually they are.
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.log("Skipping test: Missing Supabase credentials in .env");
    process.exit(0);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function testSearch(keyword) {
    console.log(`\n--- Testing Search for: "${keyword}" ---`);

    const searchTerm = `%${keyword}%`;
    // The logic from emailController.ts
    const { data, error } = await supabase
        .from('analysis_results')
        .select(`
        *,
        emails!inner (
            sender,
            receiver,
            subject,
            body
        )
    `)
        .or(`subject.ilike.${searchTerm},body.ilike.${searchTerm}`, { foreignTable: 'emails' })
        .limit(5);

    if (error) {
        console.error("Error:", error);
        return;
    }

    console.log(`Found ${data.length} results.`);
    data.forEach(d => {
        console.log(`- [${d.risk_level}] ${d.emails.subject.substring(0, 50)}...`);
    });
}

async function run() {
    await testSearch("Cocaine"); // High risk
    await testSearch("Meeting"); // Generic
    await testSearch("bomb"); // From PDF (High Risk)
    await testSearch("invoice"); // From PDF (Medium Risk)
    await testSearch("agreement"); // From PDF (Low Risk)
}

run();
