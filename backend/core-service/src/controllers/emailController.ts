import { Request, Response } from 'express';
import { createClient } from '@supabase/supabase-js';
import { processCsvStream } from '../utils/csvProcessor';
import { createHighRiskAlert } from '../services/alertService';

const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_KEY || '';
const aiServiceUrl = process.env.AI_SERVICE_URL || 'http://localhost:8000';

const supabase = createClient(supabaseUrl, supabaseKey);

export const analyzeEmail = async (req: Request, res: Response) => {
    try {
        const { sender, receiver, subject, body, raw_content, sent_at } = req.body;

        if (!body) {
            return res.status(400).json({ error: 'Email body is required' });
        }

        // 1. Save to Supabase 'emails' table
        const { data: emailData, error: emailError } = await supabase
            .from('emails')
            .insert([{
                sender,
                receiver,
                subject,
                body,
                raw_content: raw_content || body,
                sent_at: sent_at || new Date().toISOString(),
                source: 'manual'
            }])
            .select()
            .single();

        if (emailError) {
            console.error('Error saving email:', emailError);
            return res.status(500).json({ error: 'Failed to save email' });
        }

        // 2. Call AI Service/
        let aiResponse;
        try {
            const response = await fetch(`${aiServiceUrl}/analyze`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ content: body, metadata: { sender, subject } })
            });

            if (!response.ok) {
                throw new Error(`AI Service responded with ${response.status}`);
            }
            aiResponse = await response.json();
        } catch (aiError) {
            console.error('Error calling AI Service:', aiError);
            // Fallback or partial error handling
            aiResponse = { error: 'AI analysis failed', risk_score: 0, risk_level: 'Unknown' };
        }

        // 3. Save analysis results
        if (!aiResponse.error) {
            const { data: analysisData, error: analysisError } = await supabase
                .from('analysis_results')
                .insert([
                    {
                        email_id: emailData.id,
                        risk_score: aiResponse.risk_score,
                        risk_level: aiResponse.risk_level,
                        entities: aiResponse.entities,
                        topics: aiResponse.llm_analysis ? { llm_summary: aiResponse.llm_analysis } : {}, // Storing LLM result in topics/summary field
                        summary: typeof aiResponse.llm_analysis === 'string' ? aiResponse.llm_analysis : JSON.stringify(aiResponse.llm_analysis),
                        keyword_scores: aiResponse.keyword_scores || {}
                    }
                ]);

            if (analysisError) {
                console.error('Error saving analysis:', analysisError);
            }

            // Auto-alert on HIGH risk
            const level = (aiResponse.risk_level || '').toLowerCase();
            if (level === 'high') {
                await createHighRiskAlert(
                    emailData.id,
                    subject || '',
                    sender || '',
                    aiResponse.risk_score
                );
            }
        }

        res.json({ email: emailData, analysis: aiResponse });

    } catch (error) {
        console.error('Server error:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

export const getHistory = async (req: Request, res: Response) => {
    try {
        const { search } = req.query;

        let query = supabase
            .from('analysis_results')
            .select(`
                *,
                emails (
                    sender,
                    receiver,
                    subject,
                    body,
                    raw_content,
                    created_at
                )
            `)
            .order('created_at', { ascending: false });

        if (search && typeof search === 'string') {
            const searchTerm = `%${search}%`;
            // Use ilike filter via the emails relationship
            query = query.or(`emails.subject.ilike.${searchTerm},emails.body.ilike.${searchTerm}`);
        }

        const { data, error } = await query;

        if (error) {
            console.error('Error fetching history — Supabase:', error.message, error.details, error.hint);
            return res.status(500).json({ error: 'Failed to fetch history', detail: error.message });
        }

        // Deduplicate: keep only the latest analysis result per email
        const seen = new Set<string>();
        const deduplicated = (data || []).filter((row: any) => {
            if (seen.has(row.email_id)) return false;
            seen.add(row.email_id);
            return true;
        });

        res.json(deduplicated);
    } catch (error) {
        console.error('Server error:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

// Bulk email analysis endpoint
export const analyzeBulkEmails = async (req: Request, res: Response) => {
    try {
        const { emails } = req.body;

        if (!emails || !Array.isArray(emails) || emails.length === 0) {
            return res.status(400).json({ error: 'Emails array is required' });
        }

        const results = [];
        const errors = [];

        for (let i = 0; i < emails.length; i++) {
            const emailData = emails[i];
            const { sender, receiver, subject, body, raw_content, sent_at } = emailData;

            if (!body) {
                errors.push({ index: i, error: 'Email body is required', email: emailData });
                continue;
            }

            try {
                // 1. Save to Supabase 'emails' table
                const { data: savedEmail, error: emailError } = await supabase
                    .from('emails')
                    .insert([
                        {
                            sender,
                            receiver,
                            subject,
                            body,
                            raw_content: raw_content || body,
                            sent_at: sent_at || new Date().toISOString()
                        }
                    ])
                    .select()
                    .single();

                if (emailError) {
                    console.error(`Error saving email ${i}:`, emailError);
                    errors.push({ index: i, error: 'Failed to save email', details: emailError });
                    continue;
                }

                // 2. Call AI Service
                let aiResponse;
                try {
                    const response = await fetch(`${aiServiceUrl}/analyze`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ content: body, metadata: { sender, subject } })
                    });

                    if (!response.ok) {
                        throw new Error(`AI Service responded with ${response.status}`);
                    }
                    aiResponse = await response.json();
                } catch (aiError) {
                    console.error(`Error calling AI Service for email ${i}:`, aiError);
                    aiResponse = { error: 'AI analysis failed', risk_score: 0, risk_level: 'Unknown' };
                }

                // 3. Save analysis results
                if (!aiResponse.error) {
                    const { error: analysisError } = await supabase
                        .from('analysis_results')
                        .insert([
                            {
                                email_id: savedEmail.id,
                                risk_score: aiResponse.risk_score,
                                risk_level: aiResponse.risk_level,
                                entities: aiResponse.entities,
                                topics: aiResponse.llm_analysis ? { llm_summary: aiResponse.llm_analysis } : {},
                                summary: typeof aiResponse.llm_analysis === 'string' ? aiResponse.llm_analysis : JSON.stringify(aiResponse.llm_analysis),
                                keyword_scores: aiResponse.keyword_scores || {}
                            }
                        ]);

                    if (analysisError) {
                        console.error(`Error saving analysis for email ${i}:`, analysisError);
                    }
                }

                results.push({
                    index: i,
                    email: savedEmail,
                    analysis: aiResponse
                });

            } catch (error) {
                console.error(`Error processing email ${i}:`, error);
                errors.push({ index: i, error: 'Processing failed', details: error });
            }
        }

        res.json({
            success: true,
            processed: results.length,
            failed: errors.length,
            results,
            errors
        });

    } catch (error) {
        console.error('Bulk analysis error:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
};


// CSV upload endpoint
export const uploadCsv = async (req: Request, res: Response) => {
    try {
        if (!(req as any).file) {
            return res.status(400).json({ error: 'CSV file is required (form-data field: file)' });
        }

        const emails = await processCsvStream((req as any).file.buffer);

        if (emails.length === 0) {
            return res.status(400).json({ error: 'No valid emails found in CSV' });
        }

        const results = [];
        const errors = [];

        for (let i = 0; i < emails.length; i++) {
            const emailData = emails[i];
            const { sender, receiver, subject, body, raw_content, sent_at } = emailData;

            if (!body) {
                errors.push({ index: i, error: 'Email body is required', email: emailData });
                continue;
            }

            try {
                // 1. Save to Supabase 'emails' table
                const { data: savedEmail, error: emailError } = await supabase
                    .from('emails')
                    .insert([
                        {
                            sender,
                            receiver,
                            subject,
                            body,
                            raw_content: raw_content || body,
                            sent_at: sent_at || new Date().toISOString()
                        }
                    ])
                    .select()
                    .single();

                if (emailError) {
                    console.error(`Error saving email (index ${i}):`, emailError);
                    errors.push({ index: i, error: 'Failed to save email', details: emailError });
                    continue;
                }

                // 2. Call AI Service
                let aiResponse;
                try {
                    const response = await fetch(`${aiServiceUrl}/analyze`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ content: body, metadata: { sender, subject } })
                    });

                    if (!response.ok) {
                        throw new Error(`AI Service responded with ${response.status}`);
                    }
                    aiResponse = await response.json();
                } catch (aiError) {
                    console.error(`Error calling AI Service for email ${i}:`, aiError);
                    aiResponse = { error: 'AI analysis failed', risk_score: 0, risk_level: 'Unknown' };
                }

                // 3. Save analysis results
                if (!aiResponse.error) {
                    const { error: analysisError } = await supabase
                        .from('analysis_results')
                        .insert([
                            {
                                email_id: savedEmail.id,
                                risk_score: aiResponse.risk_score,
                                risk_level: aiResponse.risk_level,
                                entities: aiResponse.entities,
                                topics: aiResponse.llm_analysis ? { llm_summary: aiResponse.llm_analysis } : {},
                                summary: typeof aiResponse.llm_analysis === 'string' ? aiResponse.llm_analysis : JSON.stringify(aiResponse.llm_analysis),
                                keyword_scores: aiResponse.keyword_scores || {}
                            }
                        ]);

                    if (analysisError) {
                        console.error(`Error saving analysis for email ${i}:`, analysisError);
                    }
                }

                results.push({
                    index: i,
                    email: savedEmail,
                    analysis: aiResponse
                });

            } catch (error) {
                console.error(`Error processing email ${i}:`, error);
                errors.push({ index: i, error: 'Processing failed', details: error });
            }
        }

        res.json({
            success: true,
            processed: results.length,
            failed: errors.length,
            results,
            errors
        });

    } catch (error) {
        console.error('CSV upload error:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
};
