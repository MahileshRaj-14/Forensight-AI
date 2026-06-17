import { EmailAnalysis, RiskLevel, EmailEntity } from '../types';
import { generateId } from '../utils/parser';

const API_URL = '/api/emails';

// Wraps fetch with a clearer error when the backend is not reachable
async function safeFetch(url: string, options?: RequestInit): Promise<Response> {
    try {
        return await fetch(url, options);
    } catch (err) {
        // ERR_NETWORK_CHANGED or backend not running both surface as TypeError: Failed to fetch
        const msg = err instanceof TypeError
            ? `Backend unreachable at ${url}. Is the core-service running on port 4000?`
            : String(err);
        throw new Error(msg);
    }
}

interface BackendEntity {
    text: string;
    label: string;
}

interface BackendResponse {
    email: any;
    analysis: {
        risk_score: number;
        risk_level: string;
        risk_factors: string[];
        entities: BackendEntity[];
        llm_analysis: string; // JSON string from LLM
    };
}

const mapRiskLevel = (level: string): RiskLevel => {
    if (!level) return RiskLevel.LOW;
    switch (level.toUpperCase()) {
        case 'HIGH': return RiskLevel.HIGH;
        case 'MEDIUM': return RiskLevel.MEDIUM;
        case 'LOW': return RiskLevel.LOW;
        default: return RiskLevel.LOW;
    }
};

const mapCategory = (label: string): 'PERSON' | 'ORG' | 'LOCATION' | 'DIGITAL' | 'OTHER' => {
    const map: Record<string, string> = {
        'PERSON': 'PERSON',
        'ORG': 'ORG',
        'GPE': 'LOCATION',
        'LOC': 'LOCATION',
        'DATE': 'OTHER',
        'TIME': 'OTHER',
        'MONEY': 'OTHER',
        'PRODUCT': 'OTHER',
        'EVENT': 'OTHER',
        'WORK_OF_ART': 'OTHER',
        'LAW': 'OTHER',
        'LANGUAGE': 'OTHER',
        'FAC': 'LOCATION',
        'NORP': 'ORG',
        'CARDINAL': 'OTHER',
        'ORDINAL': 'OTHER',
        'QUANTITY': 'OTHER',
        'PERCENT': 'OTHER'
    };
    return (map[label] || 'OTHER') as any;
};

const parseLlmAnalysis = (llmAnalysis: string | any) => {
    let llmParsed = { summary: '', topic: '', suspicious_intent: '' };
    try {
        if (typeof llmAnalysis === 'string') {
            const cleanJson = llmAnalysis.replace(/```json/g, '').replace(/```/g, '').trim();
            llmParsed = JSON.parse(cleanJson);
        } else {
            llmParsed = llmAnalysis || {};
        }
    } catch (e) {
        // console.warn("Failed to parse LLM JSON", e);
        llmParsed.summary = typeof llmAnalysis === 'string' ? llmAnalysis : "Analysis available";
    }
    return llmParsed;
}

export const analyzeEmailWithBackend = async (
    emailData: { sender: string; recipient: string; subject: string; body: string; raw: string }
): Promise<EmailAnalysis> => {
    try {
        const response = await safeFetch(`${API_URL}/analyze`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                sender: emailData.sender,
                receiver: emailData.recipient,
                subject: emailData.subject,
                body: emailData.body,
                raw_content: emailData.body, // Store the email body content
                sent_at: new Date().toISOString()
            }),
        });

        if (!response.ok) {
            throw new Error(`Backend API Error: ${response.statusText}`);
        }

        const data: BackendResponse = await response.json();
        const { analysis } = data;
        const llmParsed = parseLlmAnalysis(analysis.llm_analysis);

        const entities: EmailEntity[] = (analysis.entities || []).map(e => ({
            type: e.label,
            value: e.text,
            category: mapCategory(e.label)
        }));

        return {
            id: data.email.id || generateId(),
            timestamp: data.email.created_at || new Date().toISOString(),
            subject: data.email.subject,
            sender: data.email.sender,
            recipient: data.email.receiver,
            body: data.email.body,
            rawContent: emailData.raw,

            summary: llmParsed.summary || "No summary available",
            riskScore: analysis.risk_score || 0,
            riskLevel: mapRiskLevel(analysis.risk_level),
            topics: llmParsed.topic ? [llmParsed.topic] : [],
            entities: entities,
            obfuscationDetected: false,
            flags: analysis.risk_factors || [],
            reasoning: llmParsed.suspicious_intent || "AI analysis completed.",
        };

    } catch (error) {
        console.error("Backend Analysis Failed:", error);
        throw error;
    }
};

export const fetchHistory = async (search?: string): Promise<EmailAnalysis[]> => {
    try {
        const url = search
            ? `${API_URL}/history?search=${encodeURIComponent(search)}`
            : `${API_URL}/history`;

        const response = await safeFetch(url);
        if (!response.ok) throw new Error("Failed to fetch history");

        const data = await response.json();

        return data.map((item: any) => {
            // item is from analysis_results joined with emails
            const llmParsed = parseLlmAnalysis(item.summary); // stored in summary column or topics

            // Map entities
            const entities: EmailEntity[] = (item.entities || []).map((e: any) => ({
                type: e.label || e.type,
                value: e.text || e.value,
                category: mapCategory(e.label || e.type)
            }));

            return {
                id: item.id,
                timestamp: item.created_at,
                subject: item.emails?.subject || "Unknown Subject",
                sender: item.emails?.sender || "Unknown Sender",
                recipient: item.emails?.receiver || "Unknown Recipient",
                body: item.emails?.body || "",
                rawContent: item.emails?.raw_content || "",

                summary: llmParsed.summary || "Summary not available",
                riskScore: item.risk_score || 0,
                riskLevel: mapRiskLevel(item.risk_level),
                topics: llmParsed.topic ? [llmParsed.topic] : [],
                entities: entities,
                obfuscationDetected: false,
                flags: [], // flags might not be stored in analysis_results directly in same format
                reasoning: llmParsed.suspicious_intent || "AI analysis.",
            };
        });

    } catch (error) {
        console.error("Fetch History Failed:", error);
        return [];
    }
}

// Bulk email analysis
export async function analyzeBulkEmailsWithBackend(emailsData: Array<{
    sender: string;
    recipient: string;
    subject: string;
    body: string;
    raw: string;
}>): Promise<{
    success: boolean;
    processed: number;
    failed: number;
    results: any[];
    errors: any[];
}> {
    try {
        const response = await safeFetch(`${API_URL}/analyze/bulk`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                emails: emailsData.map(email => ({
                    sender: email.sender,
                    receiver: email.recipient,
                    subject: email.subject,
                    body: email.body,
                    raw_content: email.body, // Store the email body content
                    sent_at: new Date().toISOString()
                }))
            }),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Bulk Backend Analysis Failed:', error);
        throw error;
    }
}

export const uploadCsvFile = async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await safeFetch(`${API_URL}/upload-csv`, {
        method: 'POST',
        headers: {
            // 'Content-Type': 'multipart/form-data' is handled automatically by browser when body is FormData
        },
        body: formData,
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`CSV Upload Failed: ${response.status} ${response.statusText} - ${errorText}`);
    }

    return response.json();
};

