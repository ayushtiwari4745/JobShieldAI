import { getAllScamReports } from './scamDatabase.js';

const RED_FLAG_PATTERNS = [
  { pattern: /(registration|training|security|laptop|processing|documentation|id card)\s*(fee|charge|deposit|amount)/i, label: 'Upfront Fee / Security Deposit Demand', penalty: 35 },
  { pattern: /(pay|send|transfer|upi|gpay|paytm|phonepe)\s*(₹|rs\.?|inr)?\s*\d{2,6}/i, label: 'Direct Monetary Transfer / UPI Payment Request', penalty: 35 },
  { pattern: /@(gmail|yahoo|outlook|hotmail|rediffmail)\.com/i, label: 'Recruiter Using Free Public Email Instead of Corporate Domain', penalty: 20 },
  { pattern: /(whatsapp|telegram)\s*(only|hr|interview|direct joining)/i, label: 'Unverified WhatsApp/Telegram-Only Hiring Process', penalty: 15 },
  { pattern: /(no interview|direct selection|100%\s*guaranteed\s*job|earn\s*₹?\d+k\s*daily)/i, label: 'Unrealistic "No-Interview / Guaranteed High Stipend" Claim', penalty: 20 },
  { pattern: /\.(xyz|top|online|site|club|tk|ml|buzz|click)/i, label: 'High-Risk Disposable TLD Domain (.xyz / .online / .top)', penalty: 18 },
];

// Validate Indian MCA Corporate Identification Number (21-char format: L/U + 5 digits + 2 state + 4 year + 3 type + 6 reg)
export function validateMcaCin(cinRaw) {
  if (!cinRaw) return { provided: false, validFormat: false, status: 'No CIN provided in offer/posting' };
  const cin = cinRaw.trim().toUpperCase();
  const cinRegex = /^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/;
  const validFormat = cinRegex.test(cin);
  if (!validFormat) {
    return { provided: true, cin, validFormat: false, status: 'Invalid 21-character MCA CIN structure' };
  }
  const listingStatus = cin.startsWith('L') ? 'Listed Company' : 'Unlisted Private/Public Ltd';
  const stateCode = cin.slice(6, 8);
  const incYear = cin.slice(8, 12);
  return {
    provided: true,
    cin,
    validFormat: true,
    listingStatus,
    stateCode,
    incorporationYear: incYear,
    status: `Valid MCA Format (${listingStatus}, State: ${stateCode}, Inc: ${incYear})`
  };
}

// Live Domain Age Lookup via public IANA RDAP protocol
export async function checkDomainAge(domain) {
  if (!domain || ['gmail.com', 'yahoo.com', 'outlook.com'].includes(domain)) {
    return { domain: domain || 'N/A', ageDays: 0, risk: 'HIGH', note: 'Public email provider, not a company domain' };
  }
  try {
    const res = await fetch(`https://rdap.org/domain/${encodeURIComponent(domain)}`, {
      signal: AbortSignal.timeout(3500)
    });
    if (!res.ok) throw new Error('RDAP lookup unavailable');
    const data = await res.json();
    const regEvent = (data.events || []).find((e) => e.eventAction === 'registration');
    if (regEvent?.eventDate) {
      const created = new Date(regEvent.eventDate);
      const ageDays = Math.floor((Date.now() - created.getTime()) / (1000 * 60 * 60 * 24));
      return {
        domain,
        registeredOn: regEvent.eventDate.slice(0, 10),
        ageDays,
        risk: ageDays < 180 ? 'HIGH' : ageDays < 730 ? 'MEDIUM' : 'LOW',
        note: ageDays < 180 ? `Newly registered domain (${ageDays} days old) — common in clone scams` : `Established domain (${Math.floor(ageDays / 365)}+ years old)`
      };
    }
  } catch {
    // Graceful offline/rate-limit fallback
  }
  const suspiciousTld = /\.(xyz|top|online|site|club|tk|ml)$/i.test(domain);
  return {
    domain,
    ageDays: null,
    risk: suspiciousTld ? 'HIGH' : 'UNKNOWN',
    note: suspiciousTld ? 'Suspicious low-cost TLD frequently used in phishing/job scams' : 'WHOIS/RDAP age unavailable (verify SSL & official website)'
  };
}

// Optional LLM Deep Audit (Gemini / OpenAI) with deterministic heuristic fallback
async function runLlmDeepCheck(text) {
  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey && geminiKey.trim().length > 10) {
    try {
      const prompt = `Analyze this job offer/message for recruitment fraud targeting Indian students. Return a concise 2-sentence verdict highlighting hidden fee traps, impersonation, or legitimacy:

${text.slice(0, 3000)}`;
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
          signal: AbortSignal.timeout(6000)
        }
      );
      const data = await res.json();
      const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (reply) return { engine: 'Gemini AI LLM', summary: reply.trim() };
    } catch {
      // Fallback below
    }
  }
  return null;
}

export async function analyzeJobContent({ text = '', url = '', companyName = '', cin = '' }) {
  const combinedText = `${companyName}
${url}
${text}`.trim();

  // 1. Extract domain from URL or recruiter email
  let extractedDomain = '';
  const urlMatch = combinedText.match(/https?:\/\/([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
  const emailMatch = combinedText.match(/[a-zA-Z0-9._%+-]+@([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
  if (urlMatch) extractedDomain = urlMatch[1].replace(/^www\./, '').toLowerCase();
  else if (emailMatch) extractedDomain = emailMatch[1].toLowerCase();

  // 2. Extract CIN if present in PDF/text
  let detectedCin = cin;
  if (!detectedCin) {
    const cinInText = combinedText.match(/[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}/i);
    if (cinInText) detectedCin = cinInText[0];
  }

  // 3. Scan Red-Flag Keywords
  let score = 92; // Start optimistic, deduct on concrete risk signals
  const redFlags = [];
  const greenSignals = [];

  for (const rule of RED_FLAG_PATTERNS) {
    const match = combinedText.match(rule.pattern);
    if (match) {
      score -= rule.penalty;
      redFlags.push({
        issue: rule.label,
        matchedText: match[0],
        severity: rule.penalty >= 25 ? 'CRITICAL' : 'WARNING'
      });
    }
  }

  // 4. Domain Age Check
  const domainReport = await checkDomainAge(extractedDomain);
  if (domainReport.risk === 'HIGH') {
    score -= 22;
    redFlags.push({
      issue: `Domain Risk (${domainReport.domain})`,
      matchedText: domainReport.note,
      severity: 'CRITICAL'
    });
  } else if (domainReport.risk === 'LOW') {
    score = Math.min(98, score + 5);
    greenSignals.push(domainReport.note);
  }

  // 5. MCA / CIN Verification
  const mcaReport = validateMcaCin(detectedCin);
  if (mcaReport.provided && mcaReport.validFormat) {
    score = Math.min(98, score + 4);
    greenSignals.push(mcaReport.status);
  } else if (mcaReport.provided && !mcaReport.validFormat) {
    score -= 20;
    redFlags.push({
      issue: 'Fake / Malformed MCA CIN Number',
      matchedText: mcaReport.cin,
      severity: 'CRITICAL'
    });
  }

  // 6. Crowdsourced Scam Database Cross-Check
  const reports = getAllScamReports();
  const communityMatches = reports.filter((r) => {
    const compMatch =
      companyName &&
      r.companyName.toLowerCase().includes(companyName.toLowerCase().slice(0, 8));
    const domMatch = extractedDomain && r.domain && r.domain === extractedDomain && extractedDomain !== 'gmail.com';
    const cinMatch = detectedCin && r.cinNumber === detectedCin.toUpperCase();
    return compMatch || domMatch || cinMatch;
  });

  if (communityMatches.length > 0) {
    score -= 40;
    redFlags.push({
      issue: `Matched ${communityMatches.length} Community Scam Report(s)`,
      matchedText: `${communityMatches[0].companyName} (${communityMatches[0].scamType})`,
      severity: 'CRITICAL'
    });
  } else {
    greenSignals.push('No prior scam reports found in Community Scam Database');
  }

  if (redFlags.length === 0) {
    greenSignals.push('No upfront fee, registration charge, or UPI payment keywords detected');
  }

  const trustScore = Math.max(2, Math.min(99, score));
  const verdict =
    trustScore >= 75
      ? 'LIKELY GENUINE'
      : trustScore >= 45
      ? 'CAUTION — VERIFY BEFORE PROCEEDING'
      : 'HIGH RISK SCAM DETECTED';

  const llmInsight = await runLlmDeepCheck(combinedText);

  return {
    trustScore,
    verdict,
    extractedDomain: extractedDomain || 'Not detected',
    domainReport,
    mcaReport,
    redFlags,
    greenSignals,
    communityMatches,
    aiVerdict:
      llmInsight?.summary ||
      (trustScore < 45
        ? 'Multiple fraud indicators detected (such as upfront fee demands, unverified domains, or community scam reports). Never pay registration/laptop charges for a job.'
        : trustScore < 75
        ? 'Some verification details (like corporate domain or official MCA CIN) could not be fully confirmed. Cross-check on the company’s official careers page.'
        : 'Offer text and domain structure align with standard corporate hiring practices with zero fee-trap indicators.')
  };
}
