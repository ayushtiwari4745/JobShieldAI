# 🛡️ JobShield AI — Fake Job & Internship Scam Detector

An AI-powered forensic verification platform built to protect students and freshers from fake job offers, fraudulent internship PDFs, and upfront registration/laptop fee scams across LinkedIn, Telegram, WhatsApp, and email[cite: 11, 12].

---

## 📌 Problem Statement

Entry-level job seekers and college students frequently encounter recruitment scams where fraudsters impersonate well-known IT companies, send forged PDF offer letters, and demand refundable "registration," "training," or "laptop security" deposits via UPI[cite: 12]. **JobShield AI** analyzes job links, recruiter messages, and uploaded offer letters across multiple technical and community signals to compute an actionable **0–100% Trust Score** before any payment or personal data is shared[cite: 12].

---

## ✨ Key Features

- **0–100% Weighted Trust Score Engine:** Combines lexical red-flag scanning, domain registration age, corporate CIN validation, crowdsourced scam matches, and AI semantic auditing into a single risk verdict (`LIKELY GENUINE`, `CAUTION`, or `HIGH RISK SCAM DETECTED`)[cite: 11, 12].
- **Offer Letter PDF Forensic Audit:** Extracts text, email domains, UPI/payment clauses, and 21-digit CIN numbers from uploaded PDF offer letters using `multer` and `pdf-parse`[cite: 11, 12].
- **Live Domain Age Check (IANA RDAP):** Queries public RDAP registries (`rdap.org`) to flag newly registered domains and high-risk disposable TLDs (`.xyz`, `.online`, `.top`)[cite: 11, 12].
- **Indian MCA / CIN Structural Validation:** Validates the 21-character Ministry of Corporate Affairs Corporate Identification Number (`L/U + 5 digits + State + Year + Type + Reg`)[cite: 11, 12].
- **LLM Semantic Risk Verdict:** Integrates with Google Gemini API (`GEMINI_API_KEY`) for natural-language offer auditing, with a built-in deterministic heuristic fallback when offline or unconfigured[cite: 11, 12].
- **Crowdsourced Student Scam Registry:** Allows students to report fraudulent recruiters/domains and upvote existing reports to mark them as community-verified scams[cite: 11, 12].

---

## 🏗️ Tech Stack & Architecture

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, Tailwind CSS, Lucide Icons[cite: 11, 12] |
| **Backend** | Node.js, Express, Multer (in-memory PDF upload), `pdf-parse`[cite: 11, 12] |
| **Intelligence & APIs** | IANA RDAP Protocol, MCA21 CIN Validator, Google Gemini API (optional)[cite: 12] |
| **Storage** | JSON-backed Crowdsourced Scam Database (`backend/crowdsourced_scams.json`)[cite: 11, 12] |

---

## 📂 Project Structure

```text
JobShieldAI/
├── JobShieldAI.code-workspace         # VS Code Multi-Root Workspace configuration
├── package.json                       # Monorepo setup & concurrent dev runner
├── START_JOBSHIELD.bat              # Windows one-click setup & launch script
├── .vscode/
│   ├── tasks.json                     # Automated VS Code tasks
│   └── launch.json                    # F5 Run & Debug configuration
├── backend/
│   ├── package.json
│   ├── .env.example                   # Environment variable template
│   ├── analyzer.js                    # Trust Score, RDAP, MCA CIN & LLM engine
│   ├── scamDatabase.js                # Crowdsourced scam registry & upvote store
│   └── server.js                      # Express REST API & PDF upload handler
├── frontend/
│   ├── package.json
│   ├── vite.config.js                 # Vite dev server & /api proxy
│   ├── tailwind.config.js
│   ├── index.html
│   └── src/
│       ├── main.jsx
│       ├── index.css
│       └── App.jsx                    # Scanner UI, PDF Uploader & Scam Registry
└── docs/
    ├── JobShield_AI_Presentation_With_Research_Paper.pptx
    └── screenshots/
        ├── jobshield_scam_analysis.png
        └── jobshield_pdf_community.png
