/*
 * First-party privacy-safe telemetry ingestion.
 * Receives anonymized events from Cloudflare Pages Function (/api/analytics/track).
 * Bots/localhost/owner exclusions happen at edge & client; double-guarded here.
 */
'use strict';

const express = require('express');
const db = require('../db');

const router = express.Router();

const BOT_UA_RE = /HeadlessChrome|Playwright|Puppeteer|Selenium|PhantomJS|Lighthouse|curl|wget|python-requests|Googlebot|Google-InspectionTool|GoogleOther|bingbot|Applebot|Bytespider|AhrefsBot|SemrushBot|GPTBot|OAI-SearchBot|ChatGPT-User|ClaudeBot|Claude-User|PerplexityBot|Meta-ExternalAgent|facebookexternalhit|Twitterbot|WhatsApp|Slackbot|LinkedInBot|Discordbot/i;
const VALID_EVENT_RE = /^[a-zA-Z0-9_.:-]{1,64}$/;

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

    await db.analytics.record({
      eventName,
      path: body.path || '/',
      sessionId: body.sessionId || '',
      referrer: body.referrer || '',
      utm: body.utm || {},
      device: body.device || 'unknown',
      country: body.country || req.get('cf-ipcountry') || 'XX',
      params: body.params || {},
    });

    return res.json({ ok: true });
  } catch (err) {
    console.error('[analytics/track]', err.message);
    return res.json({ ok: false });
  }
});

module.exports = router;
