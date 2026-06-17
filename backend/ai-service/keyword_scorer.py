"""
Keyword-based Risk Scoring Module
Implements scoring logic from doc/keyword.md
"""
import re
from typing import Dict, List, Tuple, Optional, Any

# HIGH-RISK KEYWORDS (Score: 8-10)
HIGH_RISK_KEYWORDS = {
    # Violence / Terror (Score: 10)
    'bomb': 10, 'blast': 10, 'kill': 10, 'execute': 10,
    'jihad': 10, 'martyr': 10, 'target': 10, 'operation': 10,
    'detonate': 10, 'attack': 10,
    
    # Weapons (Score: 9)
    'rifle': 9, 'ammo': 9, 'explosive': 9, 'weapon': 9,
    
    # Child Exploitation (Score: 10)
    'underage': 10, 'minor': 10, 'secret meet': 10,
    
    # Drug Trafficking (Score: 9)
    'cocaine': 9, 'heroin': 9, 'meth': 9, 'crystal': 9,
    'shipment': 9, 'delivery': 9, 'package': 9,  # Coded terms
    
    # Cyber Attack (Score: 9)
    'ransomware': 9, 'payload': 9, 'exploit': 9, 'zero-day': 9,
    'trojan': 9, 'botnet': 9,
}

# MEDIUM-RISK KEYWORDS (Score: 4-7)
MEDIUM_RISK_KEYWORDS = {
    # Financial Fraud (Score: 6)
    'wire transfer': 6, 'invoice': 6, 'bank details': 6,
    'ceo': 6, 'finance head': 6, 'director': 6,
    
    # Data Leakage (Score: 6)
    'confidential': 6, 'internal only': 6, 'source code': 6,
    'customer list': 6,
    
    # Sexual Harassment (Score: 5)
    'private': 5, "don't tell": 5, "don't report": 5,
    
    # Espionage (Score: 5)
    'pricing strategy': 5, 'roadmap': 5, 'merger plans': 5,
    
    # Identity Theft (Score: 5)
    'reset password': 5, 'otp': 5, 'verify account': 5,
}

# LOW-RISK KEYWORDS (Score: 1-3)
LOW_RISK_KEYWORDS = {
    # Legal Dispute (Score: 3)
    'agreement': 3, 'breach': 3, 'legal notice': 3,
    
    # Harassment (Score: 3)
    'abusive': 3, 'false claims': 3,
    
    # Theft (Score: 2)
    'missing': 2, 'stolen': 2,
    
    # Academic (Score: 2)
    'exam paper': 2, 'answer key': 2,
    
    # General (Score: 1)
    'issue': 1, 'concern': 1, 'complaint': 1,
}

# CONTEXT BOOSTERS
URGENCY_KEYWORDS = {
    'urgent': 3, 'asap': 3, 'immediately': 3,
    'today': 2, 'now': 2,
}

FINANCIAL_INDICATORS = {
    'crypto': 4, 'btc': 4, 'bitcoin': 4, 'wallet': 4,
    'payment': 2, 'transfer': 2,
}

ATTACHMENT_PATTERNS = {
    r'\.(exe|zip|rar|bat|cmd|scr)': 4,  # Executable
    r'attachment|attached': 2,
}

def normalize_text(text: str) -> str:
    """Normalize text for keyword matching"""
    return text.lower().strip()

def find_keywords(text: str, keyword_dict: Dict[str, int]) -> List[Tuple[str, int]]:
    """Find keywords in text and return matches with scores"""
    normalized = normalize_text(text)
    matches = []
    
    for keyword, score in keyword_dict.items():
        if keyword in normalized:
            matches.append((keyword, score))
    
    return matches

def calculate_keyword_score(email_body: str, metadata: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    """
    Calculate risk score based on keywords and context
    
    Returns:
        {
            'total_score': int,
            'risk_level': str,
            'high_risk_keywords': List[Tuple[str, int]],
            'medium_risk_keywords': List[Tuple[str, int]],
            'low_risk_keywords': List[Tuple[str, int]],
            'urgency_score': int,
            'financial_score': int,
            'attachment_score': int,
            'breakdown': str
        }
    """
    metadata = metadata or {}
    
    # Find keyword matches
    high_matches = find_keywords(email_body, HIGH_RISK_KEYWORDS)
    medium_matches = find_keywords(email_body, MEDIUM_RISK_KEYWORDS)
    low_matches = find_keywords(email_body, LOW_RISK_KEYWORDS)
    
    # Calculate base score
    high_score: int = sum(score for _, score in high_matches)
    medium_score: int = sum(score for _, score in medium_matches)
    low_score: int = sum(score for _, score in low_matches)
    
    base_score: int = high_score + medium_score + low_score
    
    # Context boosters
    urgency_matches = find_keywords(email_body, URGENCY_KEYWORDS)
    urgency_score: int = sum(score for _, score in urgency_matches)
    
    financial_matches = find_keywords(email_body, FINANCIAL_INDICATORS)
    financial_score: int = sum(score for _, score in financial_matches)
    
    # Attachment detection
    attachment_score: int = 0
    for pattern, score in ATTACHMENT_PATTERNS.items():
        if re.search(pattern, email_body, re.IGNORECASE):
            attachment_score += score  # type: ignore
            break  # Only count once
    
    # Total score
    total_score: int = base_score + urgency_score + financial_score + attachment_score  # type: ignore
    
    # Determine risk level (from keyword.md thresholds)
    if total_score >= 16:
        risk_level = 'High'
    elif total_score >= 8:
        risk_level = 'Medium'
    else:
        risk_level = 'Low'
    
    # Build breakdown text
    breakdown_parts = []
    if high_matches:
        breakdown_parts.append(f"High-risk keywords: {', '.join(k for k, _ in high_matches)} (+{high_score})")
    if medium_matches:
        breakdown_parts.append(f"Medium-risk keywords: {', '.join(k for k, _ in medium_matches)} (+{medium_score})")
    if low_matches:
        breakdown_parts.append(f"Low-risk keywords: {', '.join(k for k, _ in low_matches)} (+{low_score})")
    if urgency_score > 0:
        breakdown_parts.append(f"Urgency indicators (+{urgency_score})")
    if financial_score > 0:
        breakdown_parts.append(f"Financial indicators (+{financial_score})")
    if attachment_score > 0:
        breakdown_parts.append(f"Suspicious attachment (+{attachment_score})")
    
    breakdown = "; ".join(breakdown_parts) if breakdown_parts else "No risk keywords detected"
    
    return {
        'total_score': total_score,
        'risk_level': risk_level,
        'high_risk_keywords': high_matches,
        'medium_risk_keywords': medium_matches,
        'low_risk_keywords': low_matches,
        'urgency_score': urgency_score,
        'financial_score': financial_score,
        'attachment_score': attachment_score,
        'breakdown': breakdown
    }
