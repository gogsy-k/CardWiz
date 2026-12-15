/*
 * Founders' offer (₹99 once, Premium with no expiry, first N seats) — route tests.
 * Chalao:  node founder-offer.test.js
 * Uses the JSON store and a fake Razorpay; no keys or network needed.
 */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const http = require('http');

process.env.JWT_SECRET = 'test-secret-for-founder-offer-0123456789';
process.env.RAZORPAY_KEY_ID = 'rzp_test_x';
process.env.RAZORPAY_KEY_SECRET = 'secret_x';
process.env.FOUNDER_SEATS = '2';
delete process.env.DATABASE_URL;

const dataFile = path.join(__dirname, 'backend', 'data', 'users.json');
const backup = fs.existsSync(dataFile) ? fs.readFileSync(dataFile) : null;
if (backup) fs.unlinkSync(dataFile);

// Fake Razorpay: links start 'created'; tests flip them to 'paid'.
const links = {};
let n = 0;
const rzpPath = require.resolve('./backend/src/services/razorpay');
require.cache[rzpPath] = {
  id: rzpPath, filename: rzpPath, loaded: true,
  exports: {
    createPaymentLink: async ({ amount, notes }) => { const id = `plink_${++n}`; links[id] = { id, amount, notes, status: 'created', short_url: `https://rzp.io/${id}` }; return links[id]; },
    getPaymentLink: async (id) => links[id],
  },
};

const express = require(require.resolve('express', { paths: [path.join(__dirname, 'backend')] }));
const db = require('./backend/src/db');
const { signSession } = require('./backend/src/services/jwt');
const router = require('./backend/src/routes/payment');

let passed = 0;
async function test(name, fn) {
  try { await fn(); passed++; console.log(`  ✓ ${name}`); }
  catch (e) { console.error(`  ✗ ${name}\n      ${e.stack}`); process.exitCode = 1; }
}

function call(port, method, p, token) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path: p, method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) } }, (res) => {
      let body = '';
      res.on('data', (c) => (body += c));
      res.on('end', () => resolve({ status: res.statusCode, body: body ? JSON.parse(body) : null }));
    });
    req.on('error', reject);
    req.end(method === 'GET' ? undefined : '{}');
  });
}

(async () => {
  console.log("CardWiz — Founders' offer Tests\n");
  await db.init();
  const app = express();
  app.use(express.json());
  app.use('/payment', router);
  const server = app.listen(0);
  const port = server.address().port;

  const mk = async (g) => db.users.upsertByGoogleId({ googleId: g, email: `${g}@example.com`, name: g });
  const a = await mk('founder-a');
  const b = await mk('founder-b');
  const c = await mk('founder-c');
  const tok = (u) => signSession(u.id);

  await test('status shows price 99, 2 seats, open', async () => {
    const r = await call(port, 'GET', '/payment/founder');
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.body.price, 99);
    assert.strictEqual(r.body.seatsLeft, 2);
    assert.strictEqual(r.body.open, true);
  });

  await test('order needs sign-in', async () => {
    const r = await call(port, 'POST', '/payment/founder');
    assert.strictEqual(r.status, 401);
  });

  await test('order creates a ₹99 link marked founder', async () => {
    const r = await call(port, 'POST', '/payment/founder', tok(a));
    assert.strictEqual(r.status, 200);
    const link = links['plink_1'];
    assert.strictEqual(link.amount, 9900);
    assert.strictEqual(link.notes.kind, 'founder');
  });

  await test('verify after payment gives Premium with no expiry and takes a seat', async () => {
    links['plink_1'].status = 'paid';
    links['plink_1'].payments = [{ payment_id: 'pay_1' }];
    const r = await call(port, 'POST', '/payment/verify', tok(a));
    assert.strictEqual(r.body.status, 'paid');
    assert.strictEqual(r.body.plan, 'premium');
    assert.strictEqual(r.body.kind, 'founder');
    const u = await db.users.findById(a.id);
    assert.strictEqual(u.planUntil, null);
    const s = await call(port, 'GET', '/payment/founder');
    assert.strictEqual(s.body.seatsLeft, 1);
  });

  await test('a founder cannot buy again', async () => {
    const r = await call(port, 'POST', '/payment/founder', tok(a));
    assert.strictEqual(r.status, 409);
    assert.strictEqual(r.body.error, 'already_premium');
  });

  await test('offer closes when seats run out', async () => {
    await call(port, 'POST', '/payment/founder', tok(b));
    links['plink_2'].status = 'paid';
    await call(port, 'POST', '/payment/verify', tok(b));
    const s = await call(port, 'GET', '/payment/founder');
    assert.strictEqual(s.body.seatsLeft, 0);
    assert.strictEqual(s.body.open, false);
    const r = await call(port, 'POST', '/payment/founder', tok(c));
    assert.strictEqual(r.status, 409);
    assert.strictEqual(r.body.error, 'offer_closed');
  });

  await test('points-granted Premium with an expiry becomes no-expiry on founder payment', async () => {
    const d = await mk('founder-d');
    await db.users.redeemPlanDays(d.id, 'premium', 7);
    const before = await db.users.findById(d.id);
    assert.ok(before.planUntil);
    const after = await db.users.setLifetime(d.id);
    assert.strictEqual(after.plan, 'premium');
    assert.strictEqual(after.planUntil, null);
  });

  server.close();
  fs.unlinkSync(dataFile);
  if (backup) fs.writeFileSync(dataFile, backup);
  console.log(`\n${passed} tests passed.`);
})();
