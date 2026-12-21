/*
 * Card Catalog routes.
 *
 *  GET  /catalog        -> { schemaVersion, lastUpdated, categories, cards[] }
 *     Extension ko card data deta hai. Public (no auth). 1hr cache header.
 *
 *  GET  /catalog/changes -> { changes[] }
 *     Public: recent card rule changes (cuts, caps, fees) found at sync.
 *
 *  POST /catalog/seed   -> { seeded: N }
 *     Admin: bundled data/cards.json se Supabase populate karo.
 *     Pehli baar ya jab bhi naya cards.json update karo.
 */
'use strict';

const fs   = require('fs');
const path = require('path');
const express = require('express');
const db   = require('../db');
const { requireAdmin } = require('../middleware/auth');
const { diffCard, summarize } = require('../lib/card-changes');

const router = express.Router();

// cards.json repo root mein hai (backend se 3 levels upar).
const SEED_FILE = path.join(__dirname, '..', '..', '..', 'data', 'cards.json');

function readSeedFile() {
  return JSON.parse(fs.readFileSync(SEED_FILE, 'utf8'));
}

// Sabhi active cards — sponsored pehle, phir alphabetically by id.
router.get('/', async (req, res) => {
  try {
    const cards = await db.catalog.list();
    const { categories, lastUpdated } = readSeedFile(); // categories rarely change
    // no-cache: response stale na ho. Card updates turant propagate hone chahiye —
    // extension apni 24hr chrome.storage cache khud manage karta hai.
    res.set('Cache-Control', 'no-cache');
    res.json({
      schemaVersion: 2,
      // The date the card data was last updated (cards.json), not today's date.
      lastUpdated: lastUpdated || new Date().toISOString().split('T')[0],
      categories,
      cards,
    });
  } catch (err) {
    console.error('[catalog/get]', err.message);
    res.status(502).json({ error: 'Catalog fetch fail' });
  }
});

// Recent card rule changes, newest first. Public, cacheable for a few minutes.
router.get('/changes', async (req, res) => {
  try {
    const changes = await db.cardChanges.list(50);
    res.set('Cache-Control', 'public, max-age=300');
    res.json({ changes });
  } catch (err) {
    console.error('[catalog/changes]', err.message);
    res.status(502).json({ error: 'Changes fetch fail' });
  }
});

// Seed / refresh Supabase from bundled cards.json.
// Orphan entries (IDs not in cards.json) bhi delete ho jaate hain.
router.post('/seed', requireAdmin, async (req, res) => {
  try {
    const { cards } = readSeedFile();
    for (const card of cards) await db.catalog.upsert(card);
    // Delete rows whose IDs are no longer in cards.json
    const deleted = await db.catalog.deleteNotIn(cards.map((c) => c.id));
    console.log(`[catalog/seed] ${cards.length} cards seeded, ${deleted} orphans removed`);
    res.json({ seeded: cards.length, deleted });
  } catch (err) {
    console.error('[catalog/seed]', err.message);
    res.status(502).json({ error: err.message });
  }
});

// Compare a DB row (as rowToCatalogCard returns it) with a cards.json entry, using
// the same defaults the DB applies, and with object keys sorted (jsonb reorders keys).
function canonical(v) {
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
  if (v && typeof v === 'object') {
    return `{${Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}`;
  }
  return JSON.stringify(v ?? null);
}
const norm = (c) => ({
  name: c.name,
  bank: c.bank,
  network: c.network || null,
  annualFee: Number(c.annualFee) || 0,
  feeWaiverSpend: Number(c.feeWaiverSpend) || 0,
  baseRate: Number(c.baseRate) || 1,
  baseMonthlyCapValue: c.baseMonthlyCapValue || null,
  pointValueINR: Number(c.pointValueINR) || 1,
  rules: c.rules || [],
  exclusions: c.exclusions || [],
  lastVerified: c.lastVerified || null,
});
const sameCard = (a, b) => canonical(norm(a)) === canonical(norm(b));

/**
 * A re-verified card (lastVerified moved) whose rates, caps or fee changed:
 * record the change publicly and tell everyone holding the card in-app.
 * Edits that don't move lastVerified sync silently (typo fixes, old drift).
 */
async function recordChange(prev, card) {
  if (!prev.lastVerified || !card.lastVerified || prev.lastVerified === card.lastVerified) return;
  const changes = diffCard(prev, card);
  if (!changes.length) return;
  const summary = summarize(card.name, changes);
  const hasCut = changes.some((c) => c.kind === 'cut');
  await db.cardChanges.add({ cardId: card.id, cardName: card.name, summary, hasCut, verified: card.lastVerified });
  const holders = await db.cards.holders(card.id);
  for (const uid of holders) {
    await db.notifications.create(uid, `${hasCut ? 'Reward change' : 'Card update'}: ${summary}`, '/card-changes');
  }
  console.log(`[catalog] ${card.id} changed (${changes.length} items), notified ${holders.length} holders`);
}

// Startup differential sync: seeds if empty and updates any card that differs
// from bundled data/cards.json, recording re-verified rule changes.
async function autoSeedIfEmpty() {
  try {
    if (db.kind === 'json') return;
    const { cards } = readSeedFile();
    const existing = await db.catalog.list();
    const byId = new Map(existing.map((c) => [c.id, c]));
    let synced = 0;
    for (const card of cards) {
      const prev = byId.get(card.id);
      if (!prev || !sameCard(prev, card)) {
        await db.catalog.upsert(card);
        synced++;
        if (prev) {
          try { await recordChange(prev, card); }
          catch (e) { console.warn(`[catalog] change record fail for ${card.id}:`, e.message); }
        }
      }
    }
    if (synced > 0) console.log(`[catalog] Synced ${synced}/${cards.length} cards from cards.json`);
  } catch (err) {
    console.warn('[catalog] Sync fail (cards.json missing?):', err.message);
  }
}

module.exports = router;
module.exports.autoSeedIfEmpty = autoSeedIfEmpty;
module.exports._test = { sameCard, recordChange };
