/*
 * Card rule-change diff (backend/src/lib/card-changes.js).
 * Chalao:  node card-changes.test.js
 */
const assert = require('assert');
const C = require('./backend/src/lib/card-changes');

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log(`  ✓ ${name}`); }
  catch (e) { console.error(`  ✗ ${name}\n      ${e.message}`); process.exitCode = 1; }
}

console.log('CardWiz — Card Change Tests\n');

const base = {
  name: 'HDFC Millennia Credit Card', baseRate: 1, annualFee: 1000,
  rules: [{ categories: ['amazon', 'flipkart'], effectiveRate: 5, monthlyCapValue: 1000 }],
};
const clone = (o) => JSON.parse(JSON.stringify(o));

test('no change → empty', () => {
  assert.deepStrictEqual(C.diffCard(base, clone(base)), []);
});
test('rate cut is reported per category', () => {
  const n = clone(base); n.rules[0].effectiveRate = 3;
  const d = C.diffCard(base, n);
  assert.strictEqual(d.length, 2);
  assert.ok(d.every((x) => x.kind === 'cut'));
  assert.ok(d[0].text.includes('Amazon cut from 5% to 3%'));
});
test('cap cut and fee rise are cuts', () => {
  const n = clone(base); n.rules[0].monthlyCapValue = 500; n.annualFee = 1500;
  const d = C.diffCard(base, n);
  assert.ok(d.some((x) => x.text === 'Amazon cap cut from ₹1,000 to ₹500 a month'));
  assert.ok(d.some((x) => x.text === 'annual fee up from ₹1,000 to ₹1,500' && x.kind === 'cut'));
});
test('removed and added categories', () => {
  const n = clone(base); n.rules[0].categories = ['amazon', 'swiggy'];
  const d = C.diffCard(base, n);
  assert.ok(d.some((x) => x.kind === 'cut' && x.text.startsWith('Flipkart no longer')));
  assert.ok(d.some((x) => x.kind === 'better' && x.text === 'new 5% rate on swiggy'));
});
test('summary puts cuts first and shortens the name', () => {
  const s = C.summarize('HDFC Millennia Credit Card', [
    { kind: 'better', text: 'a' }, { kind: 'cut', text: 'b' }, { kind: 'cut', text: 'c' }, { kind: 'better', text: 'd' },
  ]);
  assert.strictEqual(s, 'HDFC Millennia: b; c; a and 1 more.');
});

console.log(`\n${passed} tests passed`);
