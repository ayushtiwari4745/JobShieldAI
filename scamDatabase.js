import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_FILE = path.join(__dirname, 'crowdsourced_scams.json');

const SEED_REPORTS = [
  {
    id: 'rep-101',
    companyName: 'Apex Global Tech Solutions Pvt Ltd (Fake Clone)',
    domain: 'apexglobal-careers-india.xyz',
    cinNumber: 'U72900MH2025PTC000000',
    scamType: 'Registration / Laptop Security Fee Scam',
    amountDemanded: '₹1,499',
    description: 'Sent fake internship offer letter on WhatsApp asking ₹1,499 refundable security deposit for MacBook dispatch.',
    upvotes: 48,
    verifiedScam: true,
    reportedAt: '2026-11-18'
  },
  {
    id: 'rep-102',
    companyName: 'CodeSpark Internships Hub',
    domain: 'codespark-intern.online',
    cinNumber: 'NOT_REGISTERED',
    scamType: 'Paid Training Certificate Trap',
    amountDemanded: '₹999',
    description: 'Promises guaranteed ₹25,000/mo stipend after paying ₹999 for mandatory training kit.',
    upvotes: 73,
    verifiedScam: true,
    reportedAt: '2026-12-02'
  },
  {
    id: 'rep-103',
    companyName: 'TCS / Infosys HR WhatsApp Impersonation',
    domain: 'gmail.com',
    cinNumber: 'IMPERSONATION',
    scamType: 'Free Email Domain Recruiter Fraud',
    amountDemanded: '₹2,500',
    description: 'Recruiter messaging from tcs.hr.hiring2026@gmail.com demanding interview slot confirmation fee.',
    upvotes: 112,
    verifiedScam: true,
    reportedAt: '2026-12-10'
  }
];

function loadReports() {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(SEED_REPORTS, null, 2));
    return [...SEED_REPORTS];
  }
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch {
    return [...SEED_REPORTS];
  }
}

export function getAllScamReports() {
  return loadReports();
}

export function addScamReport(report) {
  const list = loadReports();
  const entry = {
    id: `rep-${Date.now()}`,
    companyName: report.companyName || 'Unknown Entity',
    domain: (report.domain || '').toLowerCase().trim(),
    cinNumber: (report.cinNumber || 'UNVERIFIED').toUpperCase().trim(),
    scamType: report.scamType || 'Suspicious Job Offer',
    amountDemanded: report.amountDemanded || '₹0',
    description: report.description || '',
    upvotes: 1,
    verifiedScam: false,
    reportedAt: new Date().toISOString().slice(0, 10)
  };
  list.unshift(entry);
  fs.writeFileSync(DB_FILE, JSON.stringify(list, null, 2));
  return entry;
}

export function upvoteReport(id) {
  const list = loadReports();
  const idx = list.findIndex((r) => r.id === id);
  if (idx === -1) return null;
  list[idx].upvotes += 1;
  if (list[idx].upvotes >= 5) list[idx].verifiedScam = true;
  fs.writeFileSync(DB_FILE, JSON.stringify(list, null, 2));
  return list[idx];
}
