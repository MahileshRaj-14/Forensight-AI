"""
Test script for keyword-based risk scoring
Tests examples from keyword.md
"""
from keyword_scorer import calculate_keyword_score

# Test Case 1: High Risk - From keyword.md example
test_email_1 = """
Please process the wire transfer urgently. Shipment details attached.
"""

print("=" * 60)
print("TEST 1: High-Risk Email (from keyword.md)")
print("=" * 60)
print(f"Email: {test_email_1.strip()}")
result1 = calculate_keyword_score(test_email_1)
print(f"\nTotal Score: {result1['total_score']}")
print(f"Risk Level: {result1['risk_level']}")
print(f"Breakdown: {result1['breakdown']}")
print(f"Expected: 20 (HIGH RISK)")
print()

# Test Case 2: Terrorism Keywords
test_email_2 = """
The operation is confirmed. Target location sent separately.
Execute the mission as planned.
"""

print("=" * 60)
print("TEST 2: Terrorism Keywords")
print("=" * 60)
print(f"Email: {test_email_2.strip()}")
result2 = calculate_keyword_score(test_email_2)
print(f"\nTotal Score: {result2['total_score']}")
print(f"Risk Level: {result2['risk_level']}")
print(f"Breakdown: {result2['breakdown']}")
print()

# Test Case 3: Financial Fraud
test_email_3 = """
Dear CEO,

Urgent request from finance head. Please approve wire transfer immediately.
Invoice attached. Bank details below.

Act fast - today only.
"""

print("=" * 60)
print("TEST 3: Financial Fraud")
print("=" * 60)
print(f"Email: {test_email_3.strip()}")
result3 = calculate_keyword_score(test_email_3)
print(f"\nTotal Score: {result3['total_score']}")
print(f"Risk Level: {result3['risk_level']}")
print(f"Breakdown: {result3['breakdown']}")
print()

# Test Case 4: Low Risk - Normal Email
test_email_4 = """
Hi team,

Just following up on the meeting notes from yesterday.
Let me know if you have any concerns about the project timeline.

Thanks!
"""

print("=" * 60)
print("TEST 4: Low-Risk Email")
print("=" * 60)
print(f"Email: {test_email_4.strip()}")
result4 = calculate_keyword_score(test_email_4)
print(f"\nTotal Score: {result4['total_score']}")
print(f"Risk Level: {result4['risk_level']}")
print(f"Breakdown: {result4['breakdown']}")
print()

# Test Case 5: Cyber Attack
test_email_5 = """
Payload ready for deployment. Ransomware exploit tested successfully.
Execute on target system immediately.
"""

print("=" * 60)
print("TEST 5: Cyber Attack")
print("=" * 60)
print(f"Email: {test_email_5.strip()}")
result5 = calculate_keyword_score(test_email_5)
print(f"\nTotal Score: {result5['total_score']}")
print(f"Risk Level: {result5['risk_level']}")
print(f"Breakdown: {result5['breakdown']}")
print()

print("=" * 60)
print("SUMMARY")
print("=" * 60)
print(f"Test 1 (Wire Transfer + Urgency): {result1['risk_level']} ({result1['total_score']})")
print(f"Test 2 (Terrorism): {result2['risk_level']} ({result2['total_score']})")
print(f"Test 3 (Financial Fraud): {result3['risk_level']} ({result3['total_score']})")
print(f"Test 4 (Normal Email): {result4['risk_level']} ({result4['total_score']})")
print(f"Test 5 (Cyber Attack): {result5['risk_level']} ({result5['total_score']})")
