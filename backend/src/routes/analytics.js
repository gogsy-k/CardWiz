/*
 * First-party telemetry ingestion.
 * Receives events from the Cloudflare Pages Function (/api/e, older /api/analytics/track).
 * Every event from every visitor is kept: guests carry a long-lived visitorId, and a
 * signed-in visitor's events carry their user id (from the session token the site sends).
 * When a guest signs in, their earlier guest events are tied to the account.
 * Owner/admin and bot traffic is still left out.
 */
'use strict';

const express = require('express');
const db = require('../db');
const { verifySession } = require('../services/jwt');
const { isAdminEmail } = require('../services/admin');

const router = express.Router();

const BOT_UA_RE = /HeadlessChrome|Playwright|Puppeteer|Selenium|PhantomJS|Lighthouse|curl|wget|python-requests|Googlebot|Google-InspectionTool|GoogleOther|bingbot|Applebot|Bytespider|AhrefsBot|SemrushBot|GPTBot|OAI-SearchBot|ChatGPT-User|ClaudeBot|Claude-User|PerplexityBot|Meta-ExternalAgent|facebookexternalhit|Twitterbot|WhatsApp|Slackbot|LinkedInBot|Discordbot/i;
const VALID_EVENT_RE = /^[a-zA-Z0-9_.:-]{1,64}$/;

// Small cache so a burst of events from one user doesn't hit the users table each time.
const _userCache = new Map();
async function resolveUser(token) {
  if (!token) return null;
  let payload = null;
  try { payload = verifySession(token); } catch { payload = null; }
  if (!payload || !payload.uid) return null;
  const hit = _userCache.get(payload.uid);
  if (hit && hit.exp > Date.now()) return hit.user;
  const u = await db.users.findById(payload.uid);
  const user = u ? { id: u.id, isAdmin: await isAdminEmail(u.email) } : null;
  if (_userCache.size > 5000) _userCache.clear();
  _userCache.set(payload.uid, { user, exp: Date.now() + 5 * 60_000 });
  return user;
}

function bearer(req) {
  const h = req.get('authorization') || '';
  return h.startsWith('Bearer ') ? h.slice(7) : null;
}

router.post('/track', async (req, res) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    if (body.excluded === true) {
      return res.json({ ok: true, skipped: 'excluded' });
    }
    const ua = req.get('user-agent') || '';
    const refOrigin = req.get('origin') || req.get('referer') || '';
    if (BOT_UA_RE.test(ua) || /\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(refOrigin)) {
      return res.json({ ok: true, skipped: 'automation' });
    }

    const eventName = String(body.eventName || '').trim();
    if (!VALID_EVENT_RE.test(eventName)) {
      return res.json({ ok: true, skipped: 'invalid_event' });
    }

    const token = bearer(req) || (typeof body.authToken === 'string' ? body.authToken : null);
    const user = await resolveUser(token);
    if (user && user.isAdmin) {
      return res.json({ ok: true, skipped: 'owner' });
    }

    await db.analytics.record({
      eventName,
      path: body.path || '/',
      sessionId: body.sessionId || '',
      visitorId: body.visitorId || '',
      userId: user ? user.id : null,
      clientTs: body.clientTs || null,
      referrer: body.referrer || '',
      utm: body.utm || {},
      device: body.device || 'unknown',
      country: body.country || req.get('cf-ipcountry') || 'XX',
      params: body.params || {},
    });

    return res.json({ ok: true });
  } catch (err) {
    console.error('[analytics/track]', err.message);
    // 500 lets the edge/client know to re-send instead of silently losing the event.
    return res.status(500).json({ ok: false });
  }
});

module.exports = router;
