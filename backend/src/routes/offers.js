/*
 * User-submitted bank offers.
 *
 *   GET  /offers              — public, approved only. ?bank=&cardId=
 *   POST /offers/submit       — auth, 3 submissions/day rate limit
 *   GET  /offers/admin        — admin only, ?status=pending
 *   PATCH /offers/admin/:id   — admin only, { status: 'approved'|'rejected' }
 */
'use strict';

const express = require('express');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const db = require('../db');
const rewards = require('../lib/rewards');

const router = express.Router();
const DAILY_LIMIT = 3;

function rateKey(userId) { return `offer:${userId}`; }
const _counts = new Map();
function checkLimit(userId) {
  const now = Date.now();
  let e = _counts.get(rateKey(userId));
  if (!e || now > e.resetAt) e = { count: 0, resetAt: now + 86_400_000 };
  if (e.count >= DAILY_LIMIT) return false;
  e.count++;
  _counts.set(rateKey(userId), e);
  return true;
}

// ── Public ───────────────────────────────────────────────────────────────────

router.get('/', async (req, res) => {
  const { bank, cardId } = req.query;
  try {
    const list = await db.offers.list({ status: 'approved', bank, cardId });
    // Freshness: expired offers (validUntil < today) public list se hide.
    // validUntil null = no expiry (hamesha dikhao). Admin view sab dikhata hai.
    const today = new Date().toISOString().slice(0, 10);
    const fresh = list.filter((o) => !o.validUntil || o.validUntil >= today);
    res.json({ offers: fresh });
  } catch (err) {
    console.error('[offers GET]', err.message);
    res.status(502).json({ error: 'Could not load offers' });
  }
});

// ── Auth: submit ─────────────────────────────────────────────────────────────

router.post('/submit', requireAuth, async (req, res) => {
  if (!checkLimit(req.user.id)) {
    return res.status(429).json({ error: 'daily_limit', message: `Max ${DAILY_LIMIT} submissions per day` });
  }

  const { merchant, bank, cardId, title, discountText, validUntil } = req.body;
  if (!merchant?.trim()) return res.status(400).json({ error: 'merchant required' });
  if (!title?.trim())    return res.status(400).json({ error: 'title required' });
  if (!discountText?.trim()) return res.status(400).json({ error: 'discountText required' });

  try {
    const offer = await db.offers.create({
      merchant: merchant.trim().slice(0, 100),
      bank: bank?.trim().slice(0, 60) || null,
      cardId: cardId?.trim() || null,
      title: title.trim().slice(0, 120),
      discountText: discountText.trim().slice(0, 200),
      validUntil: validUntil || null,
      submittedBy: req.user.id,
      submittedByEmail: req.user.email,
    });
    res.status(201).json({ offer });
  } catch (err) {
    console.error('[offers/submit]', err.message);
    res.status(502).json({ error: 'Submit failed' });
  }
});

// ── Admin ────────────────────────────────────────────────────────────────────

router.get('/admin', requireAdmin, async (req, res) => {
  const status = req.query.status || 'pending';
  try {
    const list = await db.offers.list({ status, limit: 200 });
    res.json({ offers: list });
  } catch (err) {
    console.error('[offers/admin GET]', err.message);
    res.status(502).json({ error: 'Could not load offers' });
  }
});

router.patch('/admin/:id', requireAdmin, async (req, res) => {
  const { status } = req.body;
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'status must be approved or rejected' });
  }
  try {
    const offer = await db.offers.updateStatus(req.params.id, status);
    if (!offer) return res.status(404).json({ error: 'Not found' });
    // Reward the submitter when their offer is approved (+points, once per offer).
    if (status === 'approved' && offer.submittedBy) {
      rewards.award(offer.submittedBy, 'offer', offer.id);
    }
    res.json({ offer });
  } catch (err) {
    console.error('[offers/admin PATCH]', err.message);
    res.status(502).json({ error: 'Update failed' });
  }
});

const CURATED_OFFER_UPDATES = {
  'sbi-cashback': {
    title: '5% cashback on online spends — SBI Cashback Card',
    discountText: '5% on eligible online spends (capped at ₹2,000/cycle online; ₹4,000 total cycle cap incl. 1% offline).',
  },
  'flipkart-axis': {
    title: '5% cashback on Flipkart — Flipkart Axis Card',
    discountText: '7.5% on Myntra, 5% on Flipkart & Cleartrip (capped at ₹4,000/quarter per platform), 4% on Swiggy/PVR/Uber, 1% elsewhere.',
  },
  'axis-magnus': {
    title: 'Travel & Lifestyle rewards — Axis Magnus',
    discountText: '12 EDGE points per ₹200 base and up to 5X on Travel EDGE (up to ₹1L/month spend); milestone & partner transfer caps apply.',
  },
};

// Startup helper: keeps seeded curated offers (team@cardwiz.in) aligned with 2026 terms.
async function syncCuratedOffers() {
  try {
    if (db.kind === 'json') return;
    const list = await db.offers.list({ status: 'approved', limit: 100 });
    let updated = 0;
    for (const o of list) {
      if (o.submittedByEmail !== 'team@cardwiz.in') continue;
      const patch = o.cardId && CURATED_OFFER_UPDATES[o.cardId];
      if (!patch) continue;
      if (o.title !== patch.title || o.discountText !== patch.discountText) {
        await db.offers.updateContent(o.id, patch);
        updated++;
      }
    }
    if (updated > 0) console.log(`[offers] Synced ${updated} curated offers to 2026 terms`);
  } catch (err) {
    console.warn('[offers] Curated sync skipped:', err.message);
  }
}

module.exports = router;
module.exports.syncCuratedOffers = syncCuratedOffers;
