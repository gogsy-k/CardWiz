/*
 * Statement upload route.
 *
 *   POST /statements/upload   multipart/form-data, field "statement" (PDF),
 *                             optional field "password" (most Indian card
 *                             statements are password-protected)
 *     → { parsed: [{date, merchant, amount, category}], count, warnings }
 *     → 422 { error: 'password_required' | 'password_incorrect' } for locked PDFs
 *
 * Premium only. PDF is parsed in-memory; raw bytes and the password are never
 * stored or logged.
 * Caller reviews the parsed list, edits categories, then calls POST /transactions/bulk.
 */
'use strict';

const express = require('express');
const multer  = require('multer');
const { requireAuth } = require('../middleware/auth');
const { parseStatement, StatementPasswordError } = require('../lib/pdf-parser');
const { hasPremium } = require('../config');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits:  { fileSize: 15 * 1024 * 1024 }, // 15 MB
  fileFilter(_req, file, cb) {
    if (file.mimetype === 'application/pdf' || file.originalname.endsWith('.pdf')) {
      cb(null, true);
    } else {
      cb(new Error('PDF files only'));
    }
  },
});

router.post('/upload', requireAuth, (req, res, next) => {
  if (!hasPremium(req.user.plan)) {
    return res.status(403).json({ error: 'premium_required' });
  }
  next();
}, upload.single('statement'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  try {
    const password = typeof req.body?.password === 'string' ? req.body.password.slice(0, 64) : '';
    const parsed = await parseStatement(req.file.buffer, { password: password || undefined });
    // raw PDF buffer is eligible for GC immediately after this — never stored
    const warnings = [];
    if (parsed.length === 0) {
      warnings.push('No debit transactions found. This PDF format may not be supported yet.');
    } else if (parsed.length < 3) {
      warnings.push('Only a few transactions detected — try a more recent statement or a different month.');
    }
    if (parsed.some((t) => !t.category)) {
      warnings.push('Some transactions could not be auto-categorised. You can set the category before importing.');
    }
    res.json({ parsed, count: parsed.length, warnings });
  } catch (err) {
    if (err instanceof StatementPasswordError) {
      return res.status(422).json({
        error: err.code,
        detail: err.code === 'password_incorrect'
          ? 'That password did not open the PDF. Check the format your bank uses and try again.'
          : 'This statement is password-protected. Enter the PDF password your bank gave you.',
      });
    }
    console.error('[statements/upload]', err.message);
    if (err.message === 'pdf-parse package not installed') {
      return res.status(503).json({ error: 'PDF parsing not available on this server.' });
    }
    res.status(422).json({
      error: 'Could not parse this PDF.',
      detail: 'Scanned (image-only) PDFs are not supported. Try downloading a fresh statement from your bank.',
    });
  }
});

module.exports = router;
