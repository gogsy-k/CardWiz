/*
 * Free statement check — pure logic, no I/O.
 *
 * Given transactions parsed from one statement, estimate:
 *   - what the card the statement belongs to earned (if the user picks it),
 *   - which single everyday card would have earned the most on the same spends,
 *     net of its annual fee (the honest comparison: one card, not six),
 *   - the best card per category, as tips,
 * all after each rule's monthly reward cap. This is the "you missed ₹X" hook
 * shown to free users before they upgrade; importing and monthly tracking stay
 * Premium.
 */
'use strict';

// Invite-only / super-premium cards shouldn't be the "just use this" answer.
function isEverydayCard(c) {
  return (c.cardType || c.type) !== 'debit' &&
    (c.annualFee ?? 0) < 15000 &&
    !/burgundy|private|aurum|reserve|infinia/i.test(c.name || '');
}

// Rewards that only apply when you book through a bank portal (SmartBuy,
// Travel EDGE) are not what a plain swipe earns, so the check ignores them.
const PORTAL_ONLY_RE = /\d+\s*x[^;]*\b(on|via)\s+(travel edge|smartbuy)/i;

// Brand-specific rates ("10% on Swiggy", "via IRCTC app", "on BPCL fuel")
// apply only when the statement's merchant is that brand.
const BRANDS = [
  ['irctc'], ['ixigo'], ['scapia'], ['bpcl', 'bharat petroleum'], ['hpcl', 'hp pay', 'hindustan petroleum'],
  ['indianoil', 'indian oil', 'iocl'], ['airtel'], ['tata', 'neu'], ['adani'], ['unifare'],
  ['google pay', 'gpay'], ['air india'], ['indigo'], ['vistara'], ['district'], ['swiggy'], ['zomato'], ['bigbasket'], ['blinkit'], ['zepto'],
  ['amazon'], ['flipkart'], ['myntra'], ['uber'], ['ola'], ['makemytrip'], ['cleartrip'],
  ['yatra'], ['easemytrip'], ['bookmyshow'], ['jio'], ['reliance'], ['paytm'], ['phonepe'],
];

function ruleApplies(rule, merchant) {
  const raw = (rule.rawRate || '').toLowerCase();
  if (PORTAL_ONLY_RE.test(raw)) return false;
  const named = BRANDS.filter((aliases) => aliases.some((a) => new RegExp(`\\b${a}\\b`).test(raw)));
  if (!named.length) return true;
  const m = (merchant || '').toLowerCase();
  return named.some((aliases) => aliases.some((a) => m.includes(a)));
}

/**
 * Reward (₹ per month) a card earns on these transactions. Each transaction
 * uses the card's best rule that applies to it; a rule's monthly cap is shared
 * by everything it covers. Anything else earns the base rate.
 */
function cardReward(card, transactions, months = 1) {
  const buckets = new Map(); // ruleIdx|base -> { reward, cap, cats: Map }
  // "5% on your top 2 spend categories": only the user's top N categories qualify.
  const topN = new Map();
  (card.rules || []).forEach((r, i) => {
    const m = /top\s+(\d+)/i.exec(r.rawRate || '');
    if (!m) return;
    const spend = {};
    for (const t of transactions) {
      const c = t.category || 'other';
      if (r.categories && r.categories.includes(c)) spend[c] = (spend[c] || 0) + (Number(t.amount) || 0);
    }
    topN.set(i, new Set(Object.entries(spend).sort((a, b) => b[1] - a[1]).slice(0, Number(m[1])).map(([c]) => c)));
  });
  for (const t of transactions) {
    const amt = Number(t.amount) || 0;
    if (amt <= 0) continue;
    const cat = t.category || 'other';
    let bestIdx = -1, bestRate = 0;
    (card.rules || []).forEach((r, i) => {
      if (r.categories && r.categories.includes(cat) && (!topN.has(i) || topN.get(i).has(cat)) &&
          (r.effectiveRate || 0) > bestRate && ruleApplies(r, t.merchant)) {
        bestRate = r.effectiveRate || 0;
        bestIdx = i;
      }
    });
    const key = bestIdx >= 0 ? bestIdx : 'base';
    const rate = bestIdx >= 0 ? bestRate : (card.baseRate || 0);
    const cap = bestIdx >= 0 ? card.rules[bestIdx].monthlyCapValue : card.baseMonthlyCapValue;
    const e = buckets.get(key) || { reward: 0, cap: cap > 0 ? cap * months : Infinity, cats: new Map() };
    const raw = (rate * amt) / 100;
    e.reward += raw;
    e.cats.set(cat, (e.cats.get(cat) || 0) + raw);
    buckets.set(key, e);
  }
  let total = 0;
  const perCat = {};
  for (const e of buckets.values()) {
    const capped = Math.min(e.reward, e.cap);
    total += capped;
    const scale = e.reward > 0 ? capped / e.reward : 0;
    for (const [cat, raw] of e.cats) perCat[cat] = (perCat[cat] || 0) + raw * scale;
  }
  return { total: total / months, perCat: Object.fromEntries(Object.entries(perCat).map(([k, v]) => [k, v / months])) };
}

function monthsCovered(transactions) {
  const times = transactions.map((t) => Date.parse(t.date)).filter((n) => !Number.isNaN(n));
  if (times.length < 2) return 1;
  const days = (Math.max(...times) - Math.min(...times)) / 86_400_000;
  return Math.max(1, Math.round(days / 30));
}

const round = (n) => Math.round(n);

function previewStatement(transactions, catalogCards, usedCardId) {
  const txns = transactions.filter((t) => (Number(t.amount) || 0) > 0);
  const months = monthsCovered(txns);
  const byCat = {};
  let totalSpend = 0;
  for (const t of txns) {
    const cat = t.category || 'other';
    (byCat[cat] = byCat[cat] || []).push(t);
    totalSpend += Number(t.amount);
  }

  const usedCard = usedCardId ? catalogCards.find((c) => c.id === usedCardId) : null;
  const actual = usedCard ? cardReward(usedCard, txns, months) : null;

  // Best everyday card per category, judged on that category's spends alone (tips).
  const everyday = catalogCards.filter(isEverydayCard);
  const categories = Object.entries(byCat).map(([cat, list]) => {
    let best = null, bestReward = 0;
    for (const c of everyday) {
      const r = cardReward(c, list, months).total;
      if (r > bestReward) { bestReward = r; best = c; }
    }
    const spend = list.reduce((a, t) => a + Number(t.amount), 0) / months;
    const actualReward = actual ? actual.perCat[cat] || 0 : null;
    return {
      category: cat,
      monthlySpend: round(spend),
      bestCardId: best ? best.id : null,
      bestCardName: best ? best.name : null,
      bestCardBank: best ? best.bank || null : null,
      bestMonthlyReward: round(bestReward),
      actualMonthlyReward: actualReward === null ? null : round(actualReward),
    };
  }).sort((a, b) => b.monthlySpend - a.monthlySpend);

  // Best single card for the whole spending mix, ranked by yearly rewards net of annual fee.
  const ranked = everyday
    .map((c) => {
      const monthlyReward = cardReward(c, txns, months).total;
      return { card: c, monthlyReward, netYearly: monthlyReward * 12 - (c.annualFee || 0) };
    })
    .sort((a, b) => b.netYearly - a.netYearly);
  const topCards = ranked.slice(0, 3).map((r) => ({
    cardId: r.card.id,
    cardName: r.card.name,
    bank: r.card.bank || null,
    annualFee: r.card.annualFee || 0,
    monthlyReward: round(r.monthlyReward),
    netYearly: round(r.netYearly),
  }));

  const actualMonthly = actual ? round(actual.total) : null;
  const actualNetYearly = actual ? round(actual.total * 12 - (usedCard.annualFee || 0)) : null;
  const best = topCards[0] || null;
  const missedYearly = actualNetYearly === null || !best || best.cardId === usedCard.id
    ? (actualNetYearly === null ? null : 0)
    : Math.max(0, best.netYearly - actualNetYearly);

  return {
    count: transactions.length,
    months,
    totalSpend: round(totalSpend),
    monthlySpend: round(totalSpend / months),
    cardId: usedCard ? usedCard.id : null,
    cardName: usedCard ? usedCard.name : null,
    cardAnnualFee: usedCard ? usedCard.annualFee || 0 : null,
    actualMonthly,
    actualNetYearly,
    topCards,
    missedYearly,
    categories: categories.slice(0, 8),
  };
}

module.exports = { previewStatement, cardReward, ruleApplies, isEverydayCard };
