/*
 * Admin routes (all gated).
 *   requireAdmin:       post CRUD (create/edit/publish/delete news).
 *   requireSuperAdmin:  manage the admin allowlist (add/remove admin emails).
 * Admin status is computed (services/admin.js); writes are server-enforced here.
 */
'use strict';

const express = require('express');
const { fireWatchlistNotifications } = require('../lib/notify-watchlist');
const db = require('../db');
const { config } = require('../config');
const { requireAdmin, requireSuperAdmin } = require('../middleware/auth');
const { norm } = require('../services/admin');

const router = express.Router();

// title -> ascii slug; non-latin (Devanagari/Gurmukhi) strips to empty -> timestamp fallback.
function slugify(title) {
  const ascii = String(title || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return ascii || `post-${Date.now().toString(36)}`;
}

async function uniqueSlug(base) {
  let slug = base;
  let n = 1;
  // eslint-disable-next-line no-await-in-loop
  while (await db.posts.getBySlug(slug)) {
    n += 1;
    slug = `${base}-${n}`;
  }
  return slug;
}

const cap = (s, n) => (typeof s === 'string' ? s.slice(0, n) : s);

const LANGS = ['en', 'hinglish', 'hi'];

// Validate a scheduled publish time → ISO string, or null. A future value schedules
// the post; the public list hides it until that time (no cron — pure query filter).
function validIso(v) {
  if (!v) return null;
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

function cleanPostInput(body) {
  return {
    title: cap((body.title || '').trim(), 200),
    excerpt: cap((body.excerpt || '').trim(), 500),
    coverImage: cap((body.coverImage || '').trim(), 1000),
    content: typeof body.content === 'string' ? body.content : '',
    category: cap((body.category || '').trim(), 60),
    status: body.status === 'published' ? 'published' : 'draft',
    lang: LANGS.includes(body.lang) ? body.lang : 'hinglish',
    translationGroup: cap((body.translationGroup || '').trim(), 80) || null,
    publishedAt: validIso(body.publishedAt),
  };
}

// ---------- Posts ----------
router.get('/posts', requireAdmin, async (req, res) => {
  const posts = await db.posts.listAll();
  res.json({ posts });
});

router.get('/posts/:id', requireAdmin, async (req, res) => {
  const post = await db.posts.getById(req.params.id);
  if (!post) return res.status(404).json({ error: 'Not found' });
  res.json({ post });
});

router.post('/posts', requireAdmin, async (req, res) => {
  const data = cleanPostInput(req.body || {});
  if (!data.title || !data.content) return res.status(400).json({ error: 'title and content required' });
  const slug = await uniqueSlug(slugify(req.body.slug || data.title));
  const post = await db.posts.create({
    ...data,
    slug,
    authorId: req.user.id,
    authorName: req.user.name || '',
  });
  if (data.status === 'published' && data.category === 'offer') {
    fireWatchlistNotifications(post).catch(console.error);
  }
  res.json({ post });
});

// Bulk-schedule existing drafts → publish one every `intervalHours` from `startAt`.
// Each post becomes 'published' with a future published_at; it auto-appears at that time.
router.post('/posts/schedule', requireAdmin, async (req, res) => {
  const { ids, startAt, intervalHours } = req.body || {};
  if (!Array.isArray(ids) || ids.length === 0) return res.status(400).json({ error: 'ids[] required' });
  const start = new Date(startAt);
  if (isNaN(start.getTime())) return res.status(400).json({ error: 'valid startAt required' });
  const stepMs = (Number(intervalHours) > 0 ? Number(intervalHours) : 24) * 3600 * 1000;
  const out = [];
  for (let i = 0; i < ids.length; i += 1) {
    const when = new Date(start.getTime() + i * stepMs).toISOString();
    // eslint-disable-next-line no-await-in-loop
    const post = await db.posts.update(ids[i], { status: 'published', publishedAt: when });
    if (post) out.push({ id: post.id, slug: post.slug, title: post.title, publishedAt: post.publishedAt });
  }
  res.json({ scheduled: out.length, posts: out });
});

router.put('/posts/:id', requireAdmin, async (req, res) => {
  const existing = await db.posts.getById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Not found' });
  const data = cleanPostInput(req.body || {});
  if (!data.title || !data.content) return res.status(400).json({ error: 'title and content required' });
  const wasPublished = existing.status === 'published';
  // slug stays stable after creation (preserve URLs)
  const post = await db.posts.update(req.params.id, data);
  // Fire watchlist notifications when first publishing an offer post.
  if (!wasPublished && data.status === 'published' && data.category === 'offer') {
    fireWatchlistNotifications(post).catch(console.error);
  }
  res.json({ post });
});

router.delete('/posts/:id', requireAdmin, async (req, res) => {
  const ok = await db.posts.remove(req.params.id);
  if (!ok) return res.status(404).json({ error: 'Not found' });
  res.json({ ok: true });
});

// ---------- Admin allowlist (super-admin only) ----------
router.get('/stats', requireAdmin, async (req, res) => {
  try {
    // Pick up any new subscription renewals in the background (throttled).
    require('../services/payment-sync').syncSoon();
    const admins = await db.admins.list();
    const excludeEmails = [...config.superAdminEmails, ...admins.map((a) => a.email)];
    const range = typeof req.query.range === 'string' ? req.query.range : '7d';
    const stats = await db.stats.adminSummary(excludeEmails, range);
    res.json({ stats });
  } catch (err) {
    console.error('[admin/stats]', err.message);
    res.status(502).json({ error: 'Stats fetch failed' });
  }
});

// ---------- Event log & per-user journeys (admin only; full emails) ----------
router.get('/events', requireAdmin, async (req, res) => {
  try {
    const q = req.query || {};
    const events = await db.analytics.list({
      limit: q.limit,
      before: typeof q.before === 'string' && q.before ? q.before : null,
      userId: typeof q.userId === 'string' && q.userId ? q.userId : null,
      visitorId: typeof q.visitorId === 'string' && q.visitorId ? q.visitorId : null,
      eventName: typeof q.event === 'string' && q.event ? q.event : null,
    });
    res.json({ events });
  } catch (err) {
    console.error('[admin/events]', err.message);
    res.status(502).json({ error: 'Events fetch failed' });
  }
});

router.get('/users', requireAdmin, async (req, res) => {
  try {
    res.json({ users: await db.analytics.users() });
  } catch (err) {
    console.error('[admin/users]', err.message);
    res.status(502).json({ error: 'Users fetch failed' });
  }
});

router.get('/users/:id/timeline', requireAdmin, async (req, res) => {
  try {
    const t = await db.analytics.timeline(req.params.id);
    if (!t) return res.status(404).json({ error: 'Not found' });
    res.json(t);
  } catch (err) {
    console.error('[admin/timeline]', err.message);
    res.status(502).json({ error: 'Timeline fetch failed' });
  }
});

router.get('/guests', requireAdmin, async (req, res) => {
  try {
    const q = req.query || {};
    res.json({ guests: await db.analytics.guests({ limit: q.limit, includeMerged: q.all === '1' }) });
  } catch (err) {
    console.error('[admin/guests]', err.message);
    res.status(502).json({ error: 'Guests fetch failed' });
  }
});

router.get('/guests/:vid/timeline', requireAdmin, async (req, res) => {
  try {
    const t = await db.analytics.guestTimeline(req.params.vid);
    if (!t) return res.status(404).json({ error: 'Not found' });
    res.json(t);
  } catch (err) {
    console.error('[admin/guest-timeline]', err.message);
    res.status(502).json({ error: 'Guest timeline fetch failed' });
  }
});

// Save every subscription charge/renewal from Razorpay now and report what was added.
router.post('/payments/sync', requireAdmin, async (req, res) => {
  try {
    res.json(await require('../services/payment-sync').syncSubscriptionCharges());
  } catch (err) {
    console.error('[admin/payments/sync]', err.message);
    res.status(502).json({ error: 'Sync failed: ' + err.message });
  }
});

router.get('/admins', requireSuperAdmin, async (req, res) => {
  const admins = await db.admins.list();
  res.json({ superAdmins: config.superAdminEmails, admins });
});

router.post('/admins', requireSuperAdmin, async (req, res) => {
  const email = norm(req.body && req.body.email);
  if (!email || !email.includes('@')) return res.status(400).json({ error: 'Valid email required' });
  if (config.superAdminEmails.includes(email)) return res.status(400).json({ error: 'Already a super-admin' });
  await db.admins.add(email, req.user.email);
  res.json({ ok: true, email });
});

router.delete('/admins/:email', requireSuperAdmin, async (req, res) => {
  const email = norm(req.params.email);
  if (config.superAdminEmails.includes(email)) return res.status(400).json({ error: 'Cannot remove a super-admin' });
  const ok = await db.admins.remove(email);
  if (!ok) return res.status(404).json({ error: 'Not found' });
  res.json({ ok: true });
});

module.exports = router;
