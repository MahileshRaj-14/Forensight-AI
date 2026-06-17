
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.log("Skipping test: Missing Supabase credentials in .env");
    process.exit(0);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function insertTestEmail(subject, body) {
    const { data, error } = await supabase
        .from('emails')
        .insert([
            {
                sender: 'test@example.com',
                receiver: 'admin@forensight.ai',
                subject: subject,
                body: body,
                raw_content: body,
                sent_at: new Date().toISOString()
            }
        ])
        .select()
        .single();

    if (error) {
        console.error("Insert Error:", error);
        return null;
    }

    // Also create a dummy analysis result so the join works
    await supabase.from('analysis_results').insert([{
        email_id: data.id,
        risk_score: 10,
        risk_level: 'High',
        summary: 'Test summary'
    }]);

    return data;
}

async function testSearch(keyword) {
    console.log(`\n--- Testing Search for: "${keyword}" ---`);

    const searchTerm = `%${keyword}%`;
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
        .or(`subject.ilike.${searchTerm},body.ilike.${searchTerm}`, { foreignTable: 'emails' }); // Correct Supabase query syntax for join filtering is tricky.
    // Actually, .or() on a foreign table is complex in JS client.
    // The previous implementation in emailController.ts used:
    // query.or(`subject.ilike.${searchTerm},body.ilike.${searchTerm}`, { foreignTable: 'emails' });
    // Let's replicate EXACTLY that.

    if (error) {
        console.error("Search Error:", error);
        return;
    }

    console.log(`Found ${data.length} results.`);
    data.forEach(d => {
        console.log(`- [${d.risk_level}] ${d.emails.subject}`);
    });
}

async function run() {
    console.log("Inserting test data...");
    await insertTestEmail("Suspicious Activity", "I saw a package. It might be Cocaine.");
    await insertTestEmail("Urgent Invoice", "Please pay this invoice immediately.");

    // Give it a moment (optional, usually instant)
    await new Promise(r => setTimeout(r, 1000));

    await testSearch("Cocaine");
    await testSearch("invoice");
}

run();
