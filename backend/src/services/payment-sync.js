/*
 * Saves every subscription charge (first charge and each renewal) into the payments
 * table, so admin revenue matches Razorpay. Reads each subscription's invoices from
 * Razorpay; safe to run any number of times (one row per Razorpay payment id).
 * Runs on boot, every 6 hours, when the admin opens stats (at most every 10 minutes),
 * and from the Razorpay webhook when RAZORPAY_WEBHOOK_SECRET is set.
 */
'use strict';

const db = require('../db');
const rzp = require('./razorpay');
const { razorpayConfigured } = require('../config');

let lastRun = 0;
let running = null;

function chargeKind(sub) {
  return sub.kind === 'founder' ? 'founder_yearly' : 'subscription';
}

async function syncOne(sub) {
  let added = 0;
  const live = await rzp.getSubscription(sub.subId);
  if (live && live.status) await db.subscriptions.setStatus(sub.subId, live.status);
  const invoices = await rzp.listSubscriptionInvoices(sub.subId);
  for (const inv of invoices) {
    if (inv.status !== 'paid' || !inv.payment_id) continue;
    const amount = Number(inv.amount_paid || inv.amount || 0);
    if (amount <= 0) continue;
    const paidAt = inv.paid_at ? new Date(inv.paid_at * 1000).toISOString() : null;
    // eslint-disable-next-line no-await-in-loop
    if (await db.subscriptions.recordCharge({
      userId: sub.userId, subId: sub.subId, paymentId: inv.payment_id, amount, paidAt, kind: chargeKind(sub),
    })) added += 1;
  }
  return added;
}

async function syncSubscriptionCharges() {
  if (!razorpayConfigured()) return { skipped: 'razorpay_not_configured', added: 0, checked: 0, errors: 0 };
  if (running) return running;
  running = (async () => {
    const subs = await db.subscriptions.listAll();
    let added = 0;
    let errors = 0;
    for (const s of subs) {
      try {
        // eslint-disable-next-line no-await-in-loop
        added += await syncOne(s);
      } catch (e) {
        errors += 1;
        console.error('[payment-sync]', s.subId, e.message);
      }
    }
    lastRun = Date.now();
    return { added, checked: subs.length, errors };
  })();
  try {
    return await running;
  } finally {
    running = null;
  }
}

// Fire-and-forget, at most once per `minGapMs`.
function syncSoon(minGapMs = 10 * 60_000) {
  if (Date.now() - lastRun < minGapMs) return;
  lastRun = Date.now();
  syncSubscriptionCharges().catch((e) => console.error('[payment-sync]', e.message));
}

// Record one charge straight from a webhook payload.
async function recordFromWebhook(event) {
  const payload = (event && event.payload) || {};
  const sub = payload.subscription && payload.subscription.entity;
  const pay = payload.payment && payload.payment.entity;
  if (!sub || !sub.id) return false;
  const all = await db.subscriptions.listAll();
  const mine = all.find((s) => s.subId === sub.id);
  if (!mine) return false;
  if (sub.status) await db.subscriptions.setStatus(sub.id, sub.status);
  if (event.event === 'subscription.charged' && pay && pay.id && pay.status === 'captured') {
    return db.subscriptions.recordCharge({
      userId: mine.userId,
      subId: sub.id,
      paymentId: pay.id,
      amount: pay.amount,
      paidAt: pay.created_at ? new Date(pay.created_at * 1000).toISOString() : null,
      kind: chargeKind(mine),
    });
  }
  return false;
}

module.exports = { syncSubscriptionCharges, syncSoon, recordFromWebhook };
