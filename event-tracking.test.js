/*
 * Event tracking: every visitor's events are kept, guests get a guest record that is
 * recognised on the next visit, and a guest's events join their account on sign-in.
 * Admin sees full emails, per-user and per-guest timelines.
 * Chalao:  node event-tracking.test.js   (JSON store; no network)
 */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const http = require('http');

process.env.JWT_SECRET = 'test-secret-for-event-tracking-0123456789';
process.env.SUPER_ADMIN_EMAILS = 'owner@example.com';
if (process.env.TEST_DATABASE_URL) process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
else delete process.env.DATABASE_URL;

const dataFile = path.join(__dirname, 'backend', 'data', 'users.json');
const backup = fs.existsSync(dataFile) ? fs.readFileSync(dataFile) : null;
if (backup) fs.unlinkSync(dataFile);

const express = require(require.resolve('express', { paths: [path.join(__dirname, 'backend')] }));
const db = require('./backend/src/db');
const { signSession } = require('./backend/src/services/jwt');
const analyticsRouter = require('./backend/src/routes/analytics');
const adminRouter = require('./backend/src/routes/admin');

let passed = 0;
async function test(name, fn) {
  try { await fn(); passed++; console.log(`  ✓ ${name}`); }
  catch (e) { console.error(`  ✗ ${name}\n      ${e.stack}`); process.exitCode = 1; }
}

function call(port, method, p, { token, body } = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({
      host: '127.0.0.1', port, path: p, method,
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0 test', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    }, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => resolve({ status: res.statusCode, body: data ? JSON.parse(data) : null }));
    });
    req.on('error', reject);
    req.end(method === 'GET' ? undefined : JSON.stringify(body || {}));
  });
}

(async () => {
  console.log('CardWiz — Event tracking Tests\n');
  await db.init();
  const app = express();
  app.use(express.json());
  app.use('/analytics', analyticsRouter);
  app.use('/admin', adminRouter);
  const server = app.listen(0);
  const port = server.address().port;

  const owner = await db.users.upsertByGoogleId({ googleId: 'g-owner', email: 'owner@example.com', name: 'Owner' });
  const ownerTok = signSession(owner.id);
  const ev = (eventName, extra = {}) => ({ eventName, path: '/statement-check', sessionId: 's1', visitorId: 'v_guest1', device: 'mobile', referrer: 'https://www.google.com/', params: {}, ...extra });

  await test('guest events are saved and a guest record is made', async () => {
    await call(port, 'POST', '/analytics/track', { body: ev('page_view') });
    await call(port, 'POST', '/analytics/track', { body: ev('click', { params: { text: 'Check my statement' } }) });
    const r = await call(port, 'GET', '/admin/guests', { token: ownerTok });
    assert.strictEqual(r.status, 200);
    const g = r.body.guests.find((x) => x.visitorId === 'v_guest1');
    assert.ok(g, 'guest row exists');
    assert.strictEqual(g.eventsCount, 2);
    assert.strictEqual(g.visits, 1);
    assert.strictEqual(g.userId, null);
  });

  await test('same guest coming back in a new session is the same guest, visits 2', async () => {
    await call(port, 'POST', '/analytics/track', { body: ev('page_view', { sessionId: 's2', path: '/' }) });
    const r = await call(port, 'GET', '/admin/guests/v_guest1/timeline', { token: ownerTok });
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.body.guest.visits, 2);
    assert.strictEqual(r.body.events.length, 3);
  });

  let user;
  await test('on sign-in the guest and all its events join the account', async () => {
    user = await db.users.upsertByGoogleId({ googleId: 'g-user', email: 'someone.real@gmail.com', name: 'Real' });
    await call(port, 'POST', '/analytics/track', { body: ev('signin', { sessionId: 's2' }), token: signSession(user.id) });
    const t = await call(port, 'GET', `/admin/users/${user.id}/timeline`, { token: ownerTok });
    assert.strictEqual(t.status, 200);
    assert.strictEqual(t.body.events.length, 4);
    assert.ok(t.body.events.every((e) => e.userId === user.id));
    const open = await call(port, 'GET', '/admin/guests', { token: ownerTok });
    assert.ok(!open.body.guests.find((x) => x.visitorId === 'v_guest1'), 'merged guest leaves the guest list');
    const all = await call(port, 'GET', '/admin/guests?all=1', { token: ownerTok });
    assert.strictEqual(all.body.guests.find((x) => x.visitorId === 'v_guest1').userEmail, 'someone.real@gmail.com');
  });

  await test('signed-in events can also come with the token in the body (beacon)', async () => {
    await call(port, 'POST', '/analytics/track', { body: ev('statement_check_result', { authToken: signSession(user.id), params: { missedYearly: 1200 } }) });
    const r = await call(port, 'GET', `/admin/events?userId=${user.id}&event=statement_check_result`, { token: ownerTok });
    assert.strictEqual(r.body.events.length, 1);
    assert.strictEqual(r.body.events[0].params.missedYearly, 1200);
    assert.strictEqual(r.body.events[0].userEmail, 'someone.real@gmail.com');
  });

  await test('after sign-out the same device stays the same person, events marked as guest', async () => {
    await call(port, 'POST', '/analytics/track', { body: ev('page_view', { sessionId: 's3', path: '/pricing' }) });
    const t = await call(port, 'GET', `/admin/users/${user.id}/timeline`, { token: ownerTok });
    const last = t.body.events[t.body.events.length - 1];
    assert.strictEqual(last.path, '/pricing');
    assert.strictEqual(last.mode, 'guest');
    assert.ok(t.body.events.some((e) => e.mode === 'signed_in'));
    assert.deepStrictEqual(t.body.deviceIds, ['v_guest1']);
  });

  await test('second device (phone + laptop) joins the same person on sign-in', async () => {
    await call(port, 'POST', '/analytics/track', { body: ev('page_view', { visitorId: 'v_phone', sessionId: 'p1', path: '/cards' }) });
    await call(port, 'POST', '/analytics/track', { body: ev('signin', { visitorId: 'v_phone', sessionId: 'p1' }), token: signSession(user.id) });
    const t = await call(port, 'GET', `/admin/users/${user.id}/timeline`, { token: ownerTok });
    assert.deepStrictEqual([...t.body.deviceIds].sort(), ['v_guest1', 'v_phone']);
    assert.ok(t.body.events.some((e) => e.visitorId === 'v_phone' && e.path === '/cards'));
    const u = await call(port, 'GET', '/admin/users', { token: ownerTok });
    assert.strictEqual(u.body.users.find((x) => x.id === user.id).devicesCount, 2);
  });

  await test('owner events are not recorded', async () => {
    const r = await call(port, 'POST', '/analytics/track', { body: ev('page_view', { visitorId: 'v_owner' }), token: ownerTok });
    assert.strictEqual(r.body.skipped, 'owner');
  });

  await test('admin sees full emails in user list and stats', async () => {
    const u = await call(port, 'GET', '/admin/users', { token: ownerTok });
    assert.ok(u.body.users.some((x) => x.email === 'someone.real@gmail.com'));
    assert.strictEqual(u.body.users.find((x) => x.email === 'someone.real@gmail.com').eventsCount, 8);
    const s = await call(port, 'GET', '/admin/stats?range=all', { token: ownerTok });
    assert.ok(s.body.stats.recentUsers.some((x) => x.label === 'someone.real@gmail.com'));
  });

  await test('non-admin cannot read events, users or guests', async () => {
    const t = signSession(user.id);
    for (const p of ['/admin/events', '/admin/users', '/admin/guests', `/admin/users/${user.id}/timeline`]) {
      const r = await call(port, 'GET', p, { token: t });
      assert.strictEqual(r.status, 403, p);
    }
  });

  await test('older sign-ups: session whose sign-in matches the signup time is shown', async () => {
    const late = await db.users.upsertByGoogleId({ googleId: 'g-old', email: 'old.user@gmail.com', name: 'Old' });
    // Events recorded before tracking knew users: same session, no visitor id, no token.
    await call(port, 'POST', '/analytics/track', { body: { eventName: 'statement_landing_view', path: '/statement-check', sessionId: 's_old', device: 'mobile' } });
    await call(port, 'POST', '/analytics/track', { body: { eventName: 'signin', path: '/sign-in', sessionId: 's_old', device: 'mobile' } });
    const t = await call(port, 'GET', `/admin/users/${late.id}/timeline`, { token: ownerTok });
    assert.strictEqual(t.body.signupSessionCount, 1);
    assert.strictEqual(t.body.events.length, 2);
    assert.ok(t.body.events.every((e) => e.matchedBy === 'signup_time'));
  });

  await test('client timestamp is kept for re-sent events (within 7 days only)', async () => {
    const ts = new Date(Date.now() - 3600_000).toISOString();
    await call(port, 'POST', '/analytics/track', { body: ev('page_view', { visitorId: 'v_ts', clientTs: ts }) });
    await call(port, 'POST', '/analytics/track', { body: ev('page_view', { visitorId: 'v_ts2', clientTs: '2001-01-01T00:00:00Z' }) });
    const a = await call(port, 'GET', '/admin/events?visitorId=v_ts', { token: ownerTok });
    assert.strictEqual(new Date(a.body.events[0].createdAt).toISOString(), ts);
    const b = await call(port, 'GET', '/admin/events?visitorId=v_ts2', { token: ownerTok });
    assert.ok(new Date(b.body.events[0].createdAt).getTime() > Date.now() - 60_000);
  });

  server.close();
  if (fs.existsSync(dataFile)) fs.unlinkSync(dataFile);
  if (backup) fs.writeFileSync(dataFile, backup);
  console.log(`\n${passed} tests passed.`);
})();
