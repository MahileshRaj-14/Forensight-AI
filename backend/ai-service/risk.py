def calculate_risk_score(entities: list, topics: list, text: str) -> dict:
    score = 0
    risk_factors = []

    # keyword-based risk
    suspicious_keywords = ["urgent", "confidential", "password", "bank", "transfer", "verify"]
    for word in suspicious_keywords:
        if word in text.lower():
            score += 10
            risk_factors.append(f"Contains suspicious keyword: {word}")

    # Entity-based risk
    for ent in entities:
        if ent["label"] in ["MONEY", "ORG"]: # simple heuristic
            score += 5
            risk_factors.append(f"Contains sensitive entity: {ent['label']}")

    # Determine level
    if score >= 50:
        level = "High"
    elif score >= 20:
        level = "Medium"
    else:
        level = "Low"

    return {
        "score": score,
        "level": level,
        "factors": risk_factors
    }
