You are an AI system architect and NLP engineer.

Design and implement a backend system for an email-based digital forensic web application that analyzes live or incoming emails and assigns forensic risk levels.

Project Scope:
- Data source: Emails only (no social media, no chat logs)
- Goal: Detect, prioritize, and alert investigators about high-risk email content

Functional Requirements:
1. Email ingestion module to process incoming emails and extract headers (sender, receiver, domain, timestamp) and body content.
2. Text preprocessing pipeline for cleaning and normalizing email text.
3. Named Entity Recognition (NER) using transformer-based NLP models to extract forensic-relevant entities such as persons, organizations, email addresses, domains, IPs, URLs, file names, and timestamps.
4. Relation extraction to identify sender-receiver relationships and entity co-occurrence within email content.
5. Topic modeling to uncover hidden themes in emails and classify them into forensic-relevant topics.
6. Risk scoring engine that assigns Low, Medium, or High risk levels based on extracted entities, topic severity, metadata patterns, and obfuscation indicators.
7. Detection of encoded or obfuscated content (e.g., Base64, cipher-like text) and generation of alerts without attempting strong decryption.
8. Alerting mechanism for high-risk emails and suspicious patterns.
9. API endpoints to send analyzed results to a web-based dashboard for visualization.

Non-Functional Requirements:
- Scalable and modular architecture
- Explainable outputs for forensic acceptability
- Real-time or near-real-time processing

Output Expected:
- Clear backend workflow
- NLP pipeline design
- Risk scoring logic
- Alerting logic
- API-ready outputs for visualization

Do not include social media or chat analysis.
Focus strictly on email forensic investigation using NLP.
