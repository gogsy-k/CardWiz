/*
 * Founders' offer (Premium for ₹99 a year, renews yearly, first N seats) and saving
 * subscription charges/renewals into payments — route tests.
 * Chalao:  node founder-offer.test.js
 * Uses the JSON store (or TEST_DATABASE_URL) and a fake Razorpay; no keys or network needed.
 */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const http = require('http');
const crypto = require('crypto');

process.env.JWT_SECRET = 'test-secret-for-founder-offer-0123456789';
process.env.RAZORPAY_KEY_ID = 'rzp_test_x';
process.env.RAZORPAY_KEY_SECRET = 'secret_x';
process.env.RAZORPAY_WEBHOOK_SECRET = 'whsec_test';
process.env.FOUNDER_SEATS = '2';
if (process.env.TEST_DATABASE_URL) process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
else delete process.env.DATABASE_URL;

const dataFile = path.join(__dirname, 'backend', 'data', 'users.json');
const backup = fs.existsSync(dataFile) ? fs.readFileSync(dataFile) : null;
if (backup) fs.unlinkSync(dataFile);

// Fake Razorpay: plans, subscriptions and invoices kept in memory.
const plans = {};
const subs = {};
const invoices = {};
let n = 0;
const realRzp = require('./backend/src/services/razorpay');
const rzpPath = require.resolve('./backend/src/services/razorpay');
require.cache[rzpPath] = {
  id: rzpPath, filename: rzpPath, loaded: true,
  exports: {
    createPaymentLink: async () => { throw new Error('one-time links are not used for the founders offer'); },
    getPaymentLink: async () => ({ status: 'created' }),
    verifyWebhookSignature: realRzp.verifyWebhookSignature,
    createPlan: async ({ amount, period, name }) => { const id = `plan_${++n}`; plans[id] = { id, period, item: { amount, name } }; return plans[id]; },
    createSubscription: async ({ planId, startAt, notes, totalCount }) => {
      const id = `sub_${++n}`;
      subs[id] = { id, plan_id: planId, start_at: startAt, notes, total_count: totalCount, status: 'created', short_url: `https://rzp.io/${id}` };
      invoices[id] = [];
      return subs[id];
    },
    getSubscription: async (id) => subs[id],
    listSubscriptionInvoices: async (id) => invoices[id] || [],
  },
};

const express = require(require.resolve('express', { paths: [path.join(__dirname, 'backend')] }));
const db = require('./backend/src/db');
const { signSession } = require('./backend/src/services/jwt');
const router = require('./backend/src/routes/payment');
const { syncSubscriptionCharges } = require('./backend/src/services/payment-sync');

let passed = 0;
async function test(name, fn) {
  try { await fn(); passed++; console.log(`  ✓ ${name}`); }
  catch (e) { console.error(`  ✗ ${name}\n      ${e.stack}`); process.exitCode = 1; }
}

function call(port, method, p, token, { body, headers } = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path: p, method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(headers || {}) } }, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => resolve({ status: res.statusCode, body: data ? JSON.parse(data) : null }));
    });
    req.on('error', reject);
    req.end(method === 'GET' ? undefined : (body !== undefined ? body : '{}'));
  });
}

async function revenue() {
  const s = await db.stats.adminSummary([], 'all');
  return { inr: s.revenue.allTimeInr, count: s.revenue.paidPaymentsCount };
}

(async () => {
  console.log("CardWiz — Founders' offer (yearly) & renewals Tests\n");
  await db.init();
  const app = express();
  app.use(express.json({ verify: (req, res, buf) => { req.rawBody = buf; } }));
  app.use('/payment', router);
  const server = app.listen(0);
  const port = server.address().port;

  const mk = async (g) => db.users.upsertByGoogleId({ googleId: `${g}-${Date.now()}`, email: `${g}@example.com`, name: g });
  const a = await mk('founder-a');
  const b = await mk('founder-b');
  const c = await mk('founder-c');
  const tok = (u) => signSession(u.id);

  await test('status shows ₹99 per year, 2 seats, open', async () => {
    const r = await call(port, 'GET', '/payment/founder');
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.body.price, 99);
    assert.strictEqual(r.body.period, 'yearly');
    assert.strictEqual(r.body.seatsLeft, 2);
    assert.strictEqual(r.body.open, true);
  });

  await test('order needs sign-in', async () => {
    const r = await call(port, 'POST', '/payment/founder');
    assert.strictEqual(r.status, 401);
  });

  let subA;
  await test('order creates a ₹99 yearly plan and a subscription that charges now', async () => {
    const r = await call(port, 'POST', '/payment/founder', tok(a));
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.body.period, 'yearly');
    subA = Object.values(subs).find((s) => s.notes.userId === a.id);
    assert.ok(subA, 'subscription made');
    const plan = plans[subA.plan_id];
    assert.strictEqual(plan.period, 'yearly');
    assert.strictEqual(plan.item.amount, 9900);
    assert.strictEqual(subA.notes.kind, 'founder');
    assert.strictEqual(subA.start_at, undefined, 'no free trial: first charge now');
    assert.strictEqual(r.body.shortUrl, subA.short_url);
  });

  await test('an unpaid founder subscription does not take a seat', async () => {
    const s = await call(port, 'GET', '/payment/founder');
    assert.strictEqual(s.body.seatsLeft, 2);
  });

  await test('after paying: Premium, seat taken, first ₹99 charge saved', async () => {
    subA.status = 'active';
    invoices[subA.id].push({ status: 'paid', payment_id: 'pay_A1', amount_paid: 9900, paid_at: Math.floor(Date.now() / 1000) });
    const before = await revenue();
    const r = await call(port, 'POST', '/payment/verify-subscription', tok(a));
    assert.strictEqual(r.body.status, 'active');
    assert.strictEqual(r.body.plan, 'premium');
    assert.strictEqual(r.body.kind, 'founder');
    const s = await call(port, 'GET', '/payment/founder');
    assert.strictEqual(s.body.seatsLeft, 1);
    await syncSubscriptionCharges();
    const after = await revenue();
    assert.strictEqual(after.inr - before.inr, 99);
  });

  await test('a founder cannot buy again', async () => {
    const r = await call(port, 'POST', '/payment/founder', tok(a));
    assert.strictEqual(r.status, 409);
    assert.strictEqual(r.body.error, 'already_premium');
  });

  await test('offer closes when seats run out', async () => {
    await call(port, 'POST', '/payment/founder', tok(b));
    const subB = Object.values(subs).find((s) => s.notes.userId === b.id);
    subB.status = 'authenticated';
    await call(port, 'POST', '/payment/verify-subscription', tok(b));
    const s = await call(port, 'GET', '/payment/founder');
    assert.strictEqual(s.body.seatsLeft, 0);
    assert.strictEqual(s.body.open, false);
    const r = await call(port, 'POST', '/payment/founder', tok(c));
    assert.strictEqual(r.status, 409);
    assert.strictEqual(r.body.error, 'offer_closed');
  });

  await test('monthly Pro renewals are saved once each, and re-syncing adds nothing', async () => {
    const pro = await mk('pro-monthly');
    const id = 'sub_existing_pro';
    subs[id] = { id, status: 'active', notes: { tier: 'pro' } };
    invoices[id] = [
      { status: 'paid', payment_id: 'pay_nov', amount_paid: 9900, paid_at: Math.floor(Date.now() / 1000) - 30 * 86400 },
      { status: 'paid', payment_id: 'pay_dec', amount_paid: 9900, paid_at: Math.floor(Date.now() / 1000) - 86400 },
      { status: 'issued', payment_id: null, amount_paid: 0 },
    ];
    await db.subscriptions.create(pro.id, id, 'monthly');
    const before = await revenue();
    const r1 = await syncSubscriptionCharges();
    assert.strictEqual(r1.errors, 0);
    const mid = await revenue();
    assert.strictEqual(mid.inr - before.inr, 198);
    assert.strictEqual(mid.count - before.count, 2);
    await syncSubscriptionCharges();
    const after = await revenue();
    assert.strictEqual(after.inr, mid.inr);
  });

  await test('webhook: signed subscription.charged is saved; bad signature is refused', async () => {
    const id = 'sub_existing_pro';
    const event = {
      event: 'subscription.charged',
      payload: {
        subscription: { entity: { id, status: 'active' } },
        payment: { entity: { id: 'pay_jan', amount: 9900, status: 'captured', created_at: Math.floor(Date.now() / 1000) } },
      },
    };
    const raw = JSON.stringify(event);
    const bad = await call(port, 'POST', '/payment/webhook', null, { body: raw, headers: { 'x-razorpay-signature': 'nope' } });
    assert.strictEqual(bad.status, 400);
    const before = await revenue();
    const sig = crypto.createHmac('sha256', 'whsec_test').update(raw).digest('hex');
    const ok = await call(port, 'POST', '/payment/webhook', null, { body: raw, headers: { 'x-razorpay-signature': sig } });
    assert.strictEqual(ok.status, 200);
    const after = await revenue();
    assert.strictEqual(after.inr - before.inr, 99);
    // Razorpay retries the same event: not counted twice.
    await call(port, 'POST', '/payment/webhook', null, { body: raw, headers: { 'x-razorpay-signature': sig } });
    assert.strictEqual((await revenue()).inr, after.inr);
  });

  await test('points-granted Premium with an expiry becomes no-expiry via setLifetime', async () => {
    const d = await mk('founder-d');
    await db.users.redeemPlanDays(d.id, 'premium', 7);
    const before = await db.users.findById(d.id);
    assert.ok(before.planUntil);
    const after = await db.users.setLifetime(d.id);
    assert.strictEqual(after.plan, 'premium');
    assert.strictEqual(after.planUntil, null);
  });

  server.close();
  if (fs.existsSync(dataFile)) fs.unlinkSync(dataFile);
  if (backup) fs.writeFileSync(dataFile, backup);
  console.log(`\n${passed} tests passed.`);
  process.exit(process.exitCode || 0);
})();
