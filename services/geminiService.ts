import { GoogleGenAI, Type, Schema } from "@google/genai";
import { EmailAnalysis, RiskLevel } from "../types";

const processEnvApiKey = process.env.API_KEY;

// Fallback if environment variable is missing (handled gracefully in UI)
const getAiClient = () => {
  if (!processEnvApiKey) {
    throw new Error("API Key not found");
  }
  return new GoogleGenAI({ apiKey: processEnvApiKey });
};

// Define the schema for the model's response
const analysisSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING, description: "A concise summary of the email content." },
    riskScore: { type: Type.NUMBER, description: "A forensic risk score from 0 to 100." },
    riskLevel: { type: Type.STRING, enum: ["LOW", "MEDIUM", "HIGH"], description: "The calculated risk level." },
    topics: { type: Type.ARRAY, items: { type: Type.STRING }, description: "List of identified topics (e.g., Phishing, Finance, HR)." },
    entities: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          type: { type: Type.STRING, description: "Specific type (e.g., IP Address, Name, URL)" },
          value: { type: Type.STRING },
          category: { type: Type.STRING, enum: ["PERSON", "ORG", "LOCATION", "DIGITAL", "OTHER"] }
        },
        required: ["type", "value", "category"]
      },
      description: "Forensically relevant entities extracted from the text."
    },
    obfuscationDetected: { type: Type.BOOLEAN, description: "True if base64, hex, or suspicious encoding is found." },
    flags: { type: Type.ARRAY, items: { type: Type.STRING }, description: "List of specific warning flags (e.g., 'Urgency', 'External Link')." },
    reasoning: { type: Type.STRING, description: "Detailed forensic reasoning for the risk score." }
  },
  required: ["summary", "riskScore", "riskLevel", "topics", "entities", "obfuscationDetected", "flags", "reasoning"]
};

export const analyzeEmailContent = async (rawEmail: string): Promise<Omit<EmailAnalysis, 'id' | 'timestamp' | 'subject' | 'sender' | 'recipient' | 'rawContent' | 'body'>> => {
  try {
    const ai = getAiClient();
    
    const prompt = `
      You are an expert digital forensics AI. Analyze the following email for security risks, hidden patterns, and entities.
      
      Perform the following tasks:
      1. Summarize the email.
      2. Extract named entities (People, Organizations, Locations, Digital artifacts like IPs/URLs).
      3. Identify topics (e.g., Financial, Urgency, Phishing, Corporate).
      4. Detect any obfuscation (Base64, Rot13, hidden chars).
      5. Assign a risk score (0-100) and level based on the content's malicious potential.
      6. Provide reasoning for your assessment.

      Email Content:
      ${rawEmail}
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: analysisSchema,
        temperature: 0.1, // Low temperature for consistent, analytical output
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");

    return JSON.parse(text);

  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    // Return a fallback/error object if analysis fails
    return {
      summary: "Analysis failed. Please check API configuration or try again.",
      riskScore: 0,
      riskLevel: "LOW" as const, // Cast to literal type
      topics: [],
      entities: [],
      obfuscationDetected: false,
      flags: ["Analysis Error"],
      reasoning: "The AI service could not process this request."
    };
  }
};