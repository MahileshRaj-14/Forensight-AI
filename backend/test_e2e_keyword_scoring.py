"""
End-to-end test for keyword-based risk scoring
Tests the full pipeline: keyword scorer -> Llama 3.1 -> database
"""
import requests
import json

API_URL = "http://localhost:4000/api/emails/analyze"

# High-risk test email from keyword.md
test_email = {
    "sender": "unknown@suspicious.com",
    "receiver": "victim@company.com",
    "subject": "Urgent: Wire Transfer Required",
    "body": """
    Dear CEO,
    
    Please process the wire transfer urgently. Shipment details attached.
    Invoice requires immediate payment via cryptocurrency.
    
    Act fast - today only.
    """,
    "sent_at": "2026-02-13T11:00:00Z"
}

print("=" * 70)
print("END-TO-END TEST: High-Risk Email Analysis")
print("=" * 70)
print(f"Sender: {test_email['sender']}")
print(f"Subject: {test_email['subject']}")
print(f"Body: {test_email['body'].strip()}")
print()

try:
    response = requests.post(API_URL, json=test_email)
    
    if response.status_code == 200:
        result = response.json()
        print("✅ Analysis Successful!")
        print()
        print(f"Risk Score: {result['analysis']['risk_score']}")
        print(f"Risk Level: {result['analysis']['risk_level']}")
        print(f"Risk Factors: {', '.join(result['analysis']['risk_factors'])}")
        print()
        
        if 'keyword_scores' in result['analysis']:
            print("Keyword Scores:")
            print(f"  Total: {result['analysis']['keyword_scores']['total']}")
            print(f"  Breakdown: {result['analysis']['keyword_scores']['breakdown']}")
            print(f"  High-risk keywords: {result['analysis']['keyword_scores']['high_risk_count']}")
            print(f"  Medium-risk keywords: {result['analysis']['keyword_scores']['medium_risk_count']}")
        
        print()
        print("LLM Analysis (Llama 3.1):")
        print(result['analysis']['llm_analysis'][:500] + "..." if len(result['analysis']['llm_analysis']) > 500 else result['analysis']['llm_analysis'])
        
    else:
        print(f"❌ Error: {response.status_code}")
        print(response.text)
        
except Exception as e:
    print(f"❌ Request Failed: {str(e)}")
    print("Make sure the Core Service is running on port 4000")
