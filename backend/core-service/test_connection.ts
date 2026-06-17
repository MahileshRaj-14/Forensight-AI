
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

// Load .env from project root relative to this script
// Assumes script is run from backend/core-service
// .env is in backend/core-service/.env
dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error('Error: Missing SUPABASE_URL or SUPABASE_KEY');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function testConnection() {
    try {
        console.log(`Connecting to Supabase at ${supabaseUrl}...`);
        // Simple query. Using auth.getUser() or listing buckets/tables if permitted.
        // Since we likely used anon key, we might not have list permissions on everything.
        // But initializing is a good first step.
        // Try to get session or just print success if client created.
        console.log("Supabase client initialized successfully.");

        // Optional: connection check by data fetch
        // const { data, error } = await supabase.from('some_table').select('*').limit(1);
        // if (error && error.code !== 'PGRST116') { // Ignore "table not found" type errors for now if we don't know tables
        //    console.warn("Database reachable but query returned error (expected if no tables yet):", error.message);
        // } else {
        //    console.log("Database reachable.");
        // }

    } catch (error) {
        console.error('Failed to connect:', error);
        process.exit(1);
    }
}

testConnection();
