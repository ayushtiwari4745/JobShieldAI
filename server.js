import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import multer from 'multer';
import pdfParse from 'pdf-parse/lib/pdf-parse.js';
import { analyzeJobContent } from './analyzer.js';
import { addScamReport, getAllScamReports, upvoteReport } from './scamDatabase.js';

dotenv.config();

const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

app.use(cors());
app.use(express.json({ limit: '2mb' }));

const PORT = process.env.PORT || 5000;

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'JobShield AI Scam Detector' });
});

// 1. Analyze Pasted Text / Job Link / Recruiter Email
app.post('/api/analyze/text', async (req, res) => {
  try {
    const { text, url, companyName, cin } = req.body;
    if (!text && !url && !companyName) {
      return res.status(400).json({ error: 'Please provide job text, URL, or company name.' });
    }
    const result = await analyzeJobContent({ text, url, companyName, cin });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'Analysis failed', details: err.message });
  }
});

// 2. Analyze Uploaded Offer Letter PDF (pdf-parse)
app.post('/api/analyze/pdf', upload.single('offerPdf'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please upload a valid PDF offer letter.' });
    }
    const parsedPdf = await pdfParse(req.file.buffer);
    const extractedText = parsedPdf.text || '';
    const result = await analyzeJobContent({
      text: extractedText,
      companyName: req.body.companyName || '',
      cin: req.body.cin || ''
    });
    res.json({
      ...result,
      pdfMetadata: {
        fileName: req.file.originalname,
        pages: parsedPdf.numpages,
        previewText: extractedText.slice(0, 450)
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to parse offer letter PDF', details: err.message });
  }
});

// 3. Community Crowdsourced Scam Database Endpoints
app.get('/api/reports', (_req, res) => {
  res.json(getAllScamReports());
});

app.post('/api/reports', (req, res) => {
  const { companyName, domain, cinNumber, scamType, amountDemanded, description } = req.body;
  if (!companyName || !description) {
    return res.status(400).json({ error: 'Company name and scam description are required.' });
  }
  const created = addScamReport({
    companyName,
    domain,
    cinNumber,
    scamType,
    amountDemanded,
    description
  });
  res.status(201).json(created);
});

app.post('/api/reports/:id/upvote', (req, res) => {
  const updated = upvoteReport(req.params.id);
  if (!updated) return res.status(404).json({ error: 'Report not found' });
  res.json(updated);
});

app.listen(PORT, () => {
  console.log(`[JobShield AI] Backend running at http://localhost:${PORT}`);
});
