import requests
import json

def test_ai_service():
    url = "http://localhost:8000/analyze"
    payload = {
        "content": "This is a test email. Urgent: Please transfer $5000 to the bank account attached. Confidential."
    }
    
    try:
        response = requests.post(url, json=payload)
        response.raise_for_status()
        print("AI Service Response:")
        print(json.dumps(response.json(), indent=2))
    except Exception as e:
        print(f"AI Service Test Failed: {e}")
        try:
            print(response.text)
        except:
            pass

if __name__ == "__main__":
    test_ai_service()
