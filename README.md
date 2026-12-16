# JobShield AI — Fake Job & Internship Scam Detector

An AI-powered verification platform built for students and freshers to detect fake job postings, fraudulent internship offer letters (PDF), and recruitment fee scams across LinkedIn, Telegram, WhatsApp, and email.

## Quick Start in VS Code
1. Extract this ZIP and open `JobShieldAI.code-workspace` (or the `JobShieldAI` folder) in **VS Code**.
2. *(Optional)* Add `GEMINI_API_KEY` or `OPENAI_API_KEY` in `backend/.env` for deep LLM reasoning — the built-in heuristic + domain RDAP + MCA/CIN + crowdsourced scam engine works immediately out-of-the-box without external keys!
3. Open VS Code Terminal (`Ctrl + ~`) and run:
   ```bash
   npm run setup
   npm start
   ```
4. Open `http://localhost:5173` in your browser.
