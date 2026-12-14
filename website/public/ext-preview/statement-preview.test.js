/*
 * Free statement check (backend/src/lib/statement-preview.js).
 * Chalao:  node statement-preview.test.js
 */
const assert = require('assert');
const P = require('./backend/src/lib/statement-preview');

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log(`  ✓ ${name}`); }
  catch (e) { console.error(`  ✗ ${name}\n      ${e.message}`); process.exitCode = 1; }
}

console.log('CardWiz — Statement Preview Tests\n');

const cashback = { id: 'cb', name: 'Cashback Card', annualFee: 0, baseRate: 1,
  rules: [{ categories: ['amazon', 'online_shopping'], effectiveRate: 5, rawRate: '5% online', monthlyCapValue: 100 }] };
const swiggy = { id: 'sw', name: 'Swiggy Card', annualFee: 500, baseRate: 1,
  rules: [{ categories: ['food_delivery'], effectiveRate: 10, rawRate: '10% on Swiggy', monthlyCapValue: 1500 }] };
const portal = { id: 'pt', name: 'Portal Card', annualFee: 0, baseRate: 0.5,
  rules: [{ categories: ['travel'], effectiveRate: 12, rawRate: '5X on Travel EDGE up to 1L', monthlyCapValue: 20000 }] };
const top2 = { id: 't2', name: 'Top2 Card', annualFee: 0, baseRate: 1,
  rules: [{ categories: ['dining', 'grocery', 'travel'], effectiveRate: 5, rawRate: '5% on top 2 spend categories', monthlyCapValue: null }] };
const infinia = { id: 'inf', name: 'HDFC Infinia', annualFee: 12500, baseRate: 3.3, rules: [] };

const tx = (date, merchant, amount, category) => ({ date, merchant, amount, category });

test('monthly cap is shared across a rule\'s categories', () => {
  const r = P.cardReward(cashback, [tx('2026-11-01', 'AMAZON', 3000, 'amazon'), tx('2026-11-02', 'MYNTRA', 3000, 'online_shopping')]);
  assert.strictEqual(Math.round(r.total), 100);
});
test('brand-specific rate applies only to that brand', () => {
  assert.strictEqual(P.cardReward(swiggy, [tx('2026-11-01', 'SWIGGY', 1000, 'food_delivery')]).total, 100);
  assert.strictEqual(P.cardReward(swiggy, [tx('2026-11-01', 'ZOMATO', 1000, 'food_delivery')]).total, 10);
});
test('portal-only rewards are ignored for plain swipes', () => {
  assert.strictEqual(P.cardReward(portal, [tx('2026-11-01', 'MAKEMYTRIP', 1000, 'travel')]).total, 5);
});
test('"top 2 categories" rate only covers the two biggest', () => {
  const r = P.cardReward(top2, [tx('2026-11-01', 'A', 1000, 'dining'), tx('2026-11-02', 'B', 800, 'grocery'), tx('2026-11-03', 'C', 100, 'travel')]);
  assert.strictEqual(Math.round(r.total), 50 + 40 + 1);
});
test('invite-only cards are not recommended', () => {
  assert.strictEqual(P.isEverydayCard(infinia), false);
  assert.strictEqual(P.isEverydayCard(cashback), true);
});
test('preview: missed yearly compares one best card, net of fees', () => {
  const txns = [tx('2026-11-01', 'SWIGGY', 2000, 'food_delivery'), tx('2026-11-10', 'AMAZON', 1000, 'amazon')];
  const r = P.previewStatement(txns, [cashback, swiggy, infinia], 'cb');
  assert.strictEqual(r.actualMonthly, 70);          // 20 base + 50 amazon
  assert.strictEqual(r.topCards[0].cardId, 'sw');   // 200+10 = 210/mo, 2520-500 net
  assert.strictEqual(r.missedYearly, 2020 - 840);
  assert.ok(!r.topCards.some((c) => c.cardId === 'inf'));
});
test('preview: no card picked → no missed figure, still shows top cards', () => {
  const r = P.previewStatement([tx('2026-11-01', 'AMAZON', 1000, 'amazon')], [cashback, swiggy], null);
  assert.strictEqual(r.missedYearly, null);
  assert.strictEqual(r.topCards[0].cardId, 'cb');
});
test('preview: two-month statement is averaged per month', () => {
  const r = P.previewStatement([tx('2026-10-01', 'AMAZON', 1000, 'amazon'), tx('2026-11-30', 'AMAZON', 1000, 'amazon')], [cashback], 'cb');
  assert.strictEqual(r.months, 2);
  assert.strictEqual(r.monthlySpend, 1000);
});

console.log(`\n${passed} tests passed`);
