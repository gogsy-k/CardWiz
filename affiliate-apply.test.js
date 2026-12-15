/*
 * affiliate.js — cardApplyUrl + INRDeals CPA maps (the monetization core).
 * Chalao:  node affiliate-apply.test.js
 */
const assert = require('assert');
const A = require('./affiliate');

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log(`  ✓ ${name}`); }
  catch (e) { console.error(`  ✗ ${name}\n      ${e.message}`); process.exitCode = 1; }
}

console.log('CardWiz — Affiliate Apply (cardApplyUrl / INRDeals CPA) Tests\n');

const PUB = 'gur478927530';
const isInrDeals = (u) => typeof u === 'string' && u.startsWith('https://inr.deals/redirect?') && u.includes(`id=${PUB}`) && u.includes('&campaign=');
// EarnKaro card links (user 1736531) are short bitli.in links made in the EarnKaro dashboard.
const isEarnKaro = (u) => typeof u === 'string' && /^https:\/\/bitli\.in\/[A-Za-z0-9]+$/.test(u);
const isTracked = (u) => isInrDeals(u) || isEarnKaro(u);

test('every CARD_APPLY_AFFILIATE value is a tracked INRDeals or EarnKaro CPA link', () => {
  const bad = Object.entries(A.CARD_APPLY_AFFILIATE).filter(([, u]) => !isTracked(u)).map(([k]) => k);
  assert.deepStrictEqual(bad, [], `not tracked: ${bad.join(', ')}`);
});

test('every BANK_APPLY_AFFILIATE value is a tracked INRDeals or EarnKaro link', () => {
  const bad = Object.entries(A.BANK_APPLY_AFFILIATE).filter(([, u]) => !isTracked(u)).map(([k]) => k);
  assert.deepStrictEqual(bad, [], `not tracked: ${bad.join(', ')}`);
});

test('networkApplyUrl: card-specific CPA overrides bank-level (priority #1)', () => {
  // scapia-federal has its own EarnKaro link, NOT the Federal bank-level INRDeals link.
  const url = A.networkApplyUrl('Federal Bank', 'scapia-federal');
  assert.ok(isEarnKaro(url), `expected EarnKaro link, got ${url}`);
  assert.notStrictEqual(url, A.BANK_APPLY_AFFILIATE['Federal Bank']);
});

test('networkApplyUrl: earning bank-level CPA when no card-specific (priority #2)', () => {
  const url = A.networkApplyUrl('Axis', 'some-axis-card-without-specific-map');
  assert.ok(isInrDeals(url), `expected INRDeals link, got ${url}`);
  assert.ok(url.includes('axis'), 'expected Axis target');
  assert.ok(isEarnKaro(A.networkApplyUrl('HDFC', 'some-hdfc-card')), 'HDFC bank-level is the EarnKaro link');
});

test('cardApplyUrl: non-earning bank -> generic page (string, not INRDeals) (priority #3)', () => {
  const url = A.cardApplyUrl('ICICI', 'amazon-pay-icici');
  assert.strictEqual(typeof url, 'string');
  assert.ok(!url.includes('inr.deals'), 'ICICI is non-earning -> should be a generic bank page');
  assert.ok(/icici/i.test(url), `expected an ICICI url, got ${url}`);
});

test('networkApplyUrl: Kotak League Platinum + Cashback+ -> EarnKaro; other Kotak cards none', () => {
  assert.ok(isEarnKaro(A.networkApplyUrl('Kotak', 'kotak-league-platinum')), 'League Platinum should use the EarnKaro link');
  assert.ok(isEarnKaro(A.networkApplyUrl('Kotak', 'kotak-cashback-plus')), 'Cashback+ should use the EarnKaro link');
  assert.strictEqual(A.networkApplyUrl('Kotak', 'kotak-myntra'), null, 'other Kotak cards must not get a Kotak link');
});

test('new INRDeals card links: Kiwi and Kotak 811 account', () => {
  const k = A.networkApplyUrl('SBM Bank India', 'kiwi-sbm');
  assert.ok(isEarnKaro(k), `Kiwi link wrong: ${k}`);
  const k811 = A.networkApplyUrl('Kotak', 'kotak-811-debit');
  assert.ok(isInrDeals(k811) && k811.includes('kotak811.com'), `Kotak 811 link wrong: ${k811}`);
  assert.ok(isEarnKaro(A.networkApplyUrl('Bank of Baroda', 'bob-eterna')), 'Eterna should use its EarnKaro link');
});

test('debit cards never get a bank-level credit-card link', () => {
  assert.strictEqual(A.networkApplyUrl('HDFC', 'hdfc-millennia-debit'), null);
  assert.strictEqual(A.networkApplyUrl('SBI', 'sbi-debit-platinum'), null);
  assert.strictEqual(A.cardApplyUrl('HDFC', 'hdfc-millennia-debit'), null);
  assert.ok(A.networkApplyUrl('HDFC', 'hdfc-millennia'), 'credit cards still get the HDFC link');
});

test('Yes Bank cards are no longer sent to the POP co-brand flow', () => {
  assert.strictEqual(A.networkApplyUrl('Yes Bank', 'yes-marquee'), null);
});

test('HSBC: only Live+ and Platinum earn (INRDeals HSBC inactive)', () => {
  assert.ok(isEarnKaro(A.networkApplyUrl('HSBC', 'hsbc-cashback')));
  assert.ok(isEarnKaro(A.networkApplyUrl('HSBC', 'hsbc-platinum')));
  assert.strictEqual(A.networkApplyUrl('HSBC', 'hsbc-premier'), null);
});

test('every card-specific link belongs to a card in data/cards.json', () => {
  const ids = new Set(require('./data/cards.json').cards.map((c) => c.id));
  const bad = Object.keys(A.CARD_APPLY_AFFILIATE).filter((k) => !ids.has(k));
  assert.deepStrictEqual(bad, [], `unknown card ids: ${bad.join(', ')}`);
});

const isCardwizPage = (u, id) => u === `https://cardwiz.in/cards/${id}?ref=extension`;

test('extension cardApplyUrl: earning cards open their cardwiz.in page, never a network link (toolbar rule)', () => {
  for (const [bank, id] of [['HDFC', 'hdfc-millennia'], ['Federal Bank', 'scapia-federal'], ['Kotak', 'kotak-league-platinum'], ['SBI', 'sbi-cashback']]) {
    const url = A.cardApplyUrl(bank, id);
    assert.ok(isCardwizPage(url, id), `${id}: expected cardwiz.in page, got ${url}`);
    assert.ok(!isTracked(url), `${id}: extension must not open a tracked network link`);
  }
});

test('cardApplyUrl: unknown bank -> null (no Apply button)', () => {
  assert.strictEqual(A.cardApplyUrl('Totally Unknown Bank', 'whatever'), null);
  assert.strictEqual(A.cardApplyUrl(undefined, undefined), null);
});

test('cardApplyUrl: earning card ids each resolve to a tracked link', () => {
  for (const id of Object.keys(A.CARD_APPLY_AFFILIATE)) {
    assert.ok(isTracked(A.networkApplyUrl('anything', id)), `card ${id} did not resolve to a tracked link`);
    assert.ok(isCardwizPage(A.cardApplyUrl('anything', id), id), `card ${id}: extension should open its cardwiz.in page`);
  }
});

test('INRDeals link shape: id + src=cardwiz + url + campaign', () => {
  const url = A.networkApplyUrl('SBI', 'sbi-unnati'); // SBI bank-level INRDeals link
  assert.ok(url.includes(`id=${PUB}`));
  assert.ok(url.includes('src=cardwiz'));
  assert.ok(url.includes('&url=http'));
  assert.ok(url.includes('&campaign='));
});

// Documents the KNOWN latent bug: inrApply raw-appends the target without encodeURIComponent.
// Safe today (no CPA target carries a query string); this test flags the day one does.
test('DOC: apply targets are raw-appended (no target currently carries a query string)', () => {
  const targets = [...Object.values(A.CARD_APPLY_AFFILIATE), ...Object.values(A.BANK_APPLY_AFFILIATE)]
    .map((u) => decodeURIComponent((u.match(/&url=([^&]*(?:&(?!campaign=)[^&]*)*)/) || [])[1] || ''));
  // Extract the url= segment up to &campaign= and ensure none contain a '?...=' query today.
  const withQuery = [...Object.values(A.CARD_APPLY_AFFILIATE), ...Object.values(A.BANK_APPLY_AFFILIATE)]
    .filter(isInrDeals)
    .filter((u) => {
      const seg = u.split('&url=')[1] || '';
      const target = seg.split('&campaign=')[0];
      return target.includes('?');
    });
  assert.deepStrictEqual(withQuery, [], `targets with a query string would corrupt &campaign=: ${withQuery.join(' | ')}`);
});

test('DISCLOSURE string is present (transparency requirement)', () => {
  assert.ok(typeof A.DISCLOSURE === 'string' && A.DISCLOSURE.length > 10);
});

console.log(`\n${passed} tests passed.`);
