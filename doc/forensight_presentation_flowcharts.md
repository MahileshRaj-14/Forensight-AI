# ForenSight AI - Presentation Flowcharts

> **🤖 Applying knowledge of `@frontend-specialist` + `@architecture`**
> Here are clean, professional flowcharts tailored for a white background presentation. You can screenshot these directly or use a Mermaid-to-Image converter online (like mermaid.live) to export them as PNGs for your PPT.

---

## Option 1: High-Level Architecture (Best for General Audience)
*Use this slide to explain the big picture of how the system works.*

```mermaid
%%{init: {'theme': 'default', 'themeVariables': { 'primaryColor': '#ffffff', 'primaryBorderColor': '#1e293b', 'primaryTextColor': '#0f172a', 'lineColor': '#3b82f6', 'fontFamily': 'arial'}}}%%
flowchart TD
    %% Styling Classes
    classDef user fill:#f8fafc,stroke:#94a3b8,stroke-width:2px,rx:10,ry:10,color:#334155,font-weight:bold;
    classDef frontend fill:#ecfeff,stroke:#06b6d4,stroke-width:2px,rx:10,ry:10,color:#0891b2,font-weight:bold;
    classDef backend fill:#fdf4ff,stroke:#d946ef,stroke-width:2px,rx:10,ry:10,color:#c026d3,font-weight:bold;
    classDef database fill:#f0fdf4,stroke:#22c55e,stroke-width:2px,rx:10,ry:10,color:#16a34a,font-weight:bold;
    classDef ai fill:#fff7ed,stroke:#f97316,stroke-width:2px,rx:10,ry:10,color:#ea580c,font-weight:bold;

    %% Nodes
    Investigator[fa:fa-user Forensic Investigator]:::user
    
    UI[Frontend Dashboard<br/>React / Vite]:::frontend
    
    Core[Core Backend Service<br/>Node.js API]:::backend
    
    Supabase[(Database<br/>Supabase Postgres)]:::database
    
    AI[AI Engine Pipeline<br/>Ollama + SpaCy + Rules]:::ai

    %% Connections
    Investigator -- "Uploads Evidence or<br/>Views Live Stream" --> UI
    UI -- "Sends/Requests Data" <--> Core
    Core -- "Saves Raw Emails &<br/>Analysis Results" <--> Supabase
    Core -- "Sends Email Content<br/>for Deep Analysis" --> AI
    AI -- "Returns Risk Score,<br/>Entities, & Summary" --> Core
    Supabase -- "Realtime WebSocket<br/>Updates" --> UI
```

---

## Option 2: Detailed Workflow (Best for Technical Review)
*Use this slide to explain EXACTLY what happens to an email when it enters the system.*

```mermaid
%%{init: {'theme': 'default', 'themeVariables': { 'primaryColor': '#ffffff', 'primaryBorderColor': '#334155', 'primaryTextColor': '#0f172a', 'lineColor': '#64748b', 'fontFamily': 'arial'}}}%%
flowchart LR
    %% Styling Classes
    classDef start fill:#f8fafc,stroke:#64748b,stroke-width:2px,rx:20,ry:20,color:#334155;
    classDef process fill:#eff6ff,stroke:#3b82f6,stroke-width:2px,color:#1e40af,font-weight:bold;
    classDef aistep fill:#fef3c7,stroke:#eab308,stroke-width:2px,color:#a16207;
    classDef db fill:#f0fdf4,stroke:#22c55e,stroke-width:2px,color:#15803d;
    classDef endnode fill:#fce7f3,stroke:#db2777,stroke-width:2px,rx:20,ry:20,color:#be185d;

    %% Nodes
    subgraph Data Input
        A[New Email Evidence]:::start
        B{Input Method}:::process
        C1[Manual CSV Upload]:::process
        C2[Live IMAP Monitoring]:::process
    end

    subgraph AI Pipeline Execution
        direction TB
        D[Step 1: Text Preprocessing & Cleaning]:::aistep
        E[Step 2: Named Entity Extraction SpaCy]:::aistep
        F[Step 3: Keyword Risk Scoring Rules]:::aistep
        G[Step 4: LLM Semantic Analysis Llama3]:::aistep
    end

    subgraph Storage & UI
        H[(Supabase Database)]:::db
        I[Live Frontend Dashboard]:::endnode
    end

    %% Connections
    A --> B
    B -->|User Action| C1
    B -->|Background Worker| C2
    C1 --> D
    C2 --> D
    
    D --> E
    E --> F
    F --> G
    
    G -->|Final Analysis JSON| H
    C1 -.->|Raw Email Backup| H
    C2 -.->|Raw Email Backup| H
    
    H == "Realtime Event Notification" ==> I
```

---

## 🎨 Why these look good in PPT (White Background)
1. **Bright, clean colors**: The boxes have very light, pastel fills (`#ecfeff`, `#fdf4ff`) so they don't look heavy on a white slide.
2. **Colored Borders & Text**: The outlines and text use strong, accessible colors (Cyan, Purple, Orange) matching modern dashboard UI aesthetics.
3. **Thick Lines**: `stroke-width:2px` ensures the boxes and arrows print and project clearly on a screen.
4. **Icons**: Basic font-awesome icons are integrated to break up the text.

### How to use these in your PPT:
1. Copy the code block starting with ````mermaid`
2. Go to **[mermaid.live](https://mermaid.live)**
3. Paste the code into the "Code" editor on the left.
4. On the "Actions" tab at the bottom left, click **"PNG"** or **"Copy Image"**
5. Paste it directly into your PowerPoint slide!
