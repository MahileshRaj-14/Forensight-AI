# AI Model & Backend Logic Documentation

This document provides a comprehensive explanation of how the **Forensight AI** model works, the NLP techniques employed, and the end-to-end backend process for email analysis.

---

## 1. AI Model Overview: A Hybrid Approach

Our system does not rely on a single model; instead, it uses a **Hybrid AI Architecture** that combines deterministic rule-based scoring with probabilistic deep learning models. This ensures high speed, explainability, and deep contextual understanding.

### Component Breakdown:
1.  **Rule-Based Keyword Scorer**: Handles immediate threat detection using expert-defined risk dictionaries.
2.  **Named Entity Recognition (NER)**: Identifies key players, locations, and organizations.
3.  **Llama 3.1 (via Ollama)**: The "brain" of the system that validates risk context, provides summaries, and detects suspicious intent.
4.  **BERTopic (Optional/Internal)**: Used for long-term trend analysis and topic clustering.

---

## 2. Training Process & Data

While many components use pre-trained weights, the system is "trained" through three distinct layers:

### A. Pre-trained Base Models
*   **NLP Engines**: We use `en_core_web_sm` from SpaCy, which was trained on millions of web documents to recognize linguistic structures and entities.
*   **LLM (Llama 3.1)**: Trained by Meta on over 15 trillion tokens. It provides the deep semantic understanding required to identify "coded" language or subtle threats.

### B. Expert Rule Training (Domain Knowledge)
The "training" of the risk scorer involves codifying forensic expertise into the `keyword_scorer.py`. We categorized thousands of keywords into:
*   **High Risk (Score 10)**: Bombs, Terrorism, CSAM, Cyber Attacks.
*   **Mid Risk (Score 5-7)**: Financial fraud, Harassment, Data Leaks.
*   **Low Risk (Score 1-3)**: Legal disputes, minor policy violations.

### C. Contextual Calibration
We trained the system to recognize **Context Boosters**:
*   **Urgency**: "ASAP", "Immediately" (Increases score).
*   **Financial**: Crypto, Wire Transfer, Bank details (Increases score).
*   **Technical**: Executable attachments, suspicious links (Increases score).

---

## 3. NLP Techniques & Processing Steps

The AI Service (Python/FastAPI) follows a 5-step pipeline for every email received:

### Step 1: Text Preprocessing
*   **Normalization**: Converting all text to lowercase for uniform matching.
*   **Cleaning**: Removing unnecessary whitespace, special characters, and boilerplates.

### Step 2: Named Entity Recognition (NER)
*   **Technique**: SpaCy Transformer-based NER.
*   **Goal**: Extract names of suspects, victim organizations, and geographical locations involved in the communication.

### Step 3: Rule-Based Risk Scoring
*   **Technique**: Boolean matching with weighted scoring.
*   **Logic**: The system scans for high-priority tokens. Each match adds to a cumulative `total_score`.
*   **Segmentation**: Match results are split into high, medium, and low categories for the final breakdown.

### Step 4: Semantic Analysis (Llama 3.1 Integration)
*   **Technique**: Zero-shot Prompting.
*   **Deep Analysis**: The LLM reads the email *and* the keyword score. It performs a "Validation Check" to see if the high score is justified or if it's a false positive (e.g., a "bomb" mentioned in a movie review vs. a threat).

### Step 5: Topic Modeling
*   **Technique**: BERTopic / LLM Clustering.
*   **Goal**: Categorize the email into buckets like "Financial Fraud," "Security Threat," or "Criminal Coordination."

---

## 4. Backend Process: The Lifecycle of an Email

The entire process from receiving an email to visualization follows this flow:

### 1. Ingestion (Core Service - Node.js)
*   The frontend or external API sends a `POST` request to `/api/emails/analyze`.
*   The **Core Service** extracts the fields: `sender`, `receiver`, `subject`, `body`, and `raw_content`.

### 2. Database Persistence (Supabase)
*   The email is immediately saved in the `emails` table.
*   A unique `email_id` is generated, which links all future analysis results.

### 3. AI Orchestration (AI Service - Python)
*   The Core Service forwards the content to the AI Service.
*   The AI Service executes the NLP pipeline described in Section 3.
*   It returns a JSON payload containing:
    *   `risk_score` (0-100+)
    *   `risk_level` (High/Medium/Low)
    *   `entities` (List of found names/locations)
    *   `llm_analysis` (Summary, Topic, and Suspicious Intent validation)

### 4. Result Storage & Alerting
*   The analysis results are saved in the `analysis_results` table in Supabase.
*   If the `risk_level` is "High," the system flags the entry for the "High Risk" dashboard view.

### 5. Visualization
*   The frontend (React) fetches the data from the `getHistory` endpoint.
*   It performs a **SQL Join** between `emails` and `analysis_results` to show the investigators exactly *why* an email was flagged, displaying the specific entities and the AI's reasoning.

---

## 5. Security & Extraction
*   **Raw Content Handling**: The system stores the `raw_content` (original email payload) separately to ensure forensic integrity, allowing investigators to see the original formatting and headers.
*   **Extraction Logic**: We use regular expressions (RegEx) for specific pattern detection (like `.exe` files or BTC addresses) alongside the deep learning extractors.
