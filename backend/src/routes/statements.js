/*
 * Statement upload route.
 *
 *   POST /statements/upload   multipart/form-data, field "statement" (PDF),
 *                             optional field "password" (most Indian card
 *                             statements are password-protected)
 *     → { parsed: [{date, merchant, amount, category}], count, warnings }
 *     → 422 { error: 'password_required' | 'password_incorrect' } for locked PDFs
 *
 *   POST /statements/preview  same fields + optional "cardId" (catalog id of the
 *                             card the statement is for). Any signed-in user.
 *     → summary only: spend, what that card earned, best single card for this
 *       spending mix and missed ₹/yr. No transaction list (import is Premium).
 *       Free users get a few checks per day.
 *
 * Upload is Premium only. PDF is parsed in-memory; raw bytes and the password are never
 * stored or logged.
 * Caller reviews the parsed list, edits categories, then calls POST /transactions/bulk.
 */
'use strict';

const express = require('express');
const multer  = require('multer');
const { requireAuth } = require('../middleware/auth');
const { parseStatement, StatementPasswordError } = require('../lib/pdf-parser');
const { hasPremium } = require('../config');
const { previewStatement } = require('../lib/statement-preview');
const db = require('../db');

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

const uploadSingle = upload.single('statement');
function handlePdfUpload(req, res, next) {
  uploadSingle(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        error: 'file_too_large',
        detail: 'PDF is larger than 15 MB. Try a single-month statement.',
      });
    }
    return res.status(400).json({
      error: 'invalid_file',
      detail: err.message || 'Please upload a valid PDF statement.',
    });
  });
}

function sendParseError(res, err, where) {
  if (err instanceof StatementPasswordError) {
    return res.status(422).json({
      error: err.code,
      detail: err.code === 'password_incorrect'
        ? 'That password did not open the PDF. Check the format your bank uses and try again.'
        : 'This statement is password-protected. Enter the PDF password your bank gave you.',
    });
  }
  console.error(`[statements/${where}]`, err.message);
  if (err.message === 'pdf-parse package not installed') {
    return res.status(503).json({ error: 'PDF parsing not available on this server.' });
  }
  return res.status(422).json({
    error: 'Could not parse this PDF.',
    detail: 'Scanned (image-only) PDFs are not supported. Try downloading a fresh statement from your bank.',
  });
}

const readPassword = (req) =>
  (typeof req.body?.password === 'string' ? req.body.password.slice(0, 64) : '') || undefined;

// Free checks per user per day (in memory; resets on restart). Password
// retries don't count: only a check that parsed counts.
const FREE_PREVIEWS_PER_DAY = 3;
const _previews = new Map();
function previewsLeft(userId) {
  const now = Date.now();
  let e = _previews.get(userId);
  if (!e || now > e.resetAt) { e = { count: 0, resetAt: now + 86_400_000 }; _previews.set(userId, e); }
  return FREE_PREVIEWS_PER_DAY - e.count;
}

router.post('/preview', requireAuth, (req, res, next) => {
  if (!hasPremium(req.user.plan) && previewsLeft(req.user.id) <= 0) {
    return res.status(429).json({ error: 'preview_limit', detail: 'You have used today\'s free statement checks. Premium has no limit.' });
  }
  next();
}, handlePdfUpload, async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  try {
    const parsed = await parseStatement(req.file.buffer, { password: readPassword(req) });
    if (parsed.length === 0) {
      return res.status(422).json({
        error: 'no_transactions',
        detail: 'No spends found in this PDF. This bank format may not be supported yet.',
      });
    }
    if (!hasPremium(req.user.plan)) _previews.get(req.user.id).count++;
    const cardId = typeof req.body?.cardId === 'string' ? req.body.cardId.slice(0, 80) : null;
    const catalog = await db.catalog.list();
    const summary = previewStatement(parsed, catalog, cardId || null);
    res.json({ ...summary, premium: hasPremium(req.user.plan) });
  } catch (err) {
    sendParseError(res, err, 'preview');
  }
});

router.post('/upload', requireAuth, (req, res, next) => {
  if (!hasPremium(req.user.plan)) {
    return res.status(403).json({ error: 'premium_required' });
  }
  next();
}, handlePdfUpload, async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  try {
    const parsed = await parseStatement(req.file.buffer, { password: readPassword(req) });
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
    sendParseError(res, err, 'upload');
  }
});

module.exports = router;
