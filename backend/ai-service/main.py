from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import uvicorn
import os
from dotenv import load_dotenv
import ollama

# Import local modules
from utils import clean_text
from ner import extract_entities
from keyword_scorer import calculate_keyword_score

load_dotenv()

app = FastAPI(title="Forensight AI Analysis Service")

class EmailAnalysisRequest(BaseModel):
    content: str
    metadata: dict = {}

@app.get("/")
def read_root():
    return {"status": "AI Service Operational", "model": "llama3.1"}

@app.post("/analyze")
async def analyze_email(request: EmailAnalysisRequest):
    try:
        # Preprocessing
        cleaned_text = clean_text(request.content)
        
        # Entity Extraction
        entities = extract_entities(cleaned_text)
        
        # Keyword-based Risk Scoring
        keyword_analysis = calculate_keyword_score(cleaned_text, request.metadata)
        
        # Enhanced Llama 3.1 Prompt with Keyword Context
        prompt = f"""You are an email forensics AI analyzing potential threats.

EMAIL CONTENT:
"{cleaned_text}"

KEYWORD-BASED RISK ANALYSIS:
- Total Keyword Score: {keyword_analysis['total_score']}
- Preliminary Risk Level: {keyword_analysis['risk_level']}
- Score Breakdown: {keyword_analysis['breakdown']}

SCORING RULES (from keyword.md):
- High Risk (16+): Terrorism, CSAM, drug trafficking, cyber attacks
- Medium Risk (8-15): Financial fraud, harassment, data leakage
- Low Risk (0-7): Disputes, policy violations

YOUR TASK:
1. Summarize the email in 2 sentences
2. Identify the main topic (Financial, Security, Personal, Work, Criminal)
3. Validate the keyword-based risk assessment - does the context support it?
4. Explain any suspicious intent or red flags

Format output as JSON:
{{
    "summary": "...",
    "topic": "...",
    "suspicious_intent": "...",
    "context_validation": "Keyword score is accurate/too high/too low because..."
}}
"""
        
        try:
            response = ollama.chat(model='llama3.1', messages=[
                {
                    'role': 'user',
                    'content': prompt,
                },
            ])
            llm_result = response['message']['content']
        except Exception as e:
            llm_result = f"LLM Analysis failed: {str(e)}"

        # Final Risk Score (use keyword score as primary, LLM validates)
        final_score = keyword_analysis['total_score']
        final_level = keyword_analysis['risk_level']
        
        # Risk factors from keywords
        risk_factors = []
        if keyword_analysis['high_risk_keywords']:
            risk_factors.append(f"High-risk keywords detected: {len(keyword_analysis['high_risk_keywords'])}")
        if keyword_analysis['urgency_score'] > 0:
            risk_factors.append("Urgency indicators present")
        if keyword_analysis['financial_score'] > 0:
            risk_factors.append("Financial transaction mentioned")
        if keyword_analysis['attachment_score'] > 0:
            risk_factors.append("Suspicious attachment detected")
        
        return {
            "risk_score": final_score,
            "risk_level": final_level,
            "risk_factors": risk_factors,
            "entities": entities,
            "llm_analysis": llm_result,
            "keyword_scores": {
                "total": keyword_analysis['total_score'],
                "breakdown": keyword_analysis['breakdown'],
                "high_risk_count": len(keyword_analysis['high_risk_keywords']),
                "medium_risk_count": len(keyword_analysis['medium_risk_keywords']),
                "low_risk_count": len(keyword_analysis['low_risk_keywords']),
            }
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)

