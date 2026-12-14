/*
 * Card rule changes — pure diff, no I/O.
 *
 * When data/cards.json is updated for a card (and its lastVerified date moves),
 * describe what changed in plain words so people holding that card can be
 * told: reward rates, monthly caps, base rate and annual fee.
 */
'use strict';

const CAT_LABEL = {
  amazon: 'Amazon', flipkart: 'Flipkart', myntra: 'Myntra', online_shopping: 'online shopping',
  food_delivery: 'food delivery', dining: 'dining', grocery: 'grocery', fuel: 'fuel', travel: 'travel',
  flights: 'flights', hotels: 'hotels', entertainment: 'entertainment', utilities: 'bills', uber: 'cabs',
  cab: 'cabs', rent: 'rent', education: 'education', insurance: 'insurance', upi: 'UPI', offline: 'in-store',
  wallet: 'wallet loads', gaming: 'gaming', instamart: 'Instamart',
};
const label = (c) => CAT_LABEL[c] || String(c).replace(/_/g, ' ');
const inr = (n) => '₹' + Number(n).toLocaleString('en-IN');
const pct = (n) => `${Number(n)}%`;

/** Best rule per category: { cat: { rate, cap } }. */
function bestByCategory(card) {
  const out = {};
  for (const r of card.rules || []) {
    for (const c of r.categories || []) {
      const cur = out[c];
      if (!cur || (r.effectiveRate || 0) > cur.rate) {
        out[c] = { rate: r.effectiveRate || 0, cap: r.monthlyCapValue > 0 ? r.monthlyCapValue : null };
      }
    }
  }
  return out;
}

/**
 * List of plain-language changes from prev to next.
 * Each item: { kind: 'cut' | 'better' | 'other', text }.
 */
function diffCard(prev, next) {
  if (!prev || !next) return [];
  const changes = [];
  const a = bestByCategory(prev);
  const b = bestByCategory(next);
  const cats = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort();

  for (const c of cats) {
    const x = a[c];
    const y = b[c];
    if (x && !y) {
      changes.push({ kind: 'cut', text: `${label(c)} no longer gets a special rate (was ${pct(x.rate)})` });
      continue;
    }
    if (!x && y) {
      changes.push({ kind: 'better', text: `new ${pct(y.rate)} rate on ${label(c)}` });
      continue;
    }
    if (y.rate < x.rate) changes.push({ kind: 'cut', text: `${label(c)} cut from ${pct(x.rate)} to ${pct(y.rate)}` });
    else if (y.rate > x.rate) changes.push({ kind: 'better', text: `${label(c)} up from ${pct(x.rate)} to ${pct(y.rate)}` });
    if (x.cap !== y.cap) {
      if (x.cap === null) changes.push({ kind: 'cut', text: `${label(c)} now capped at ${inr(y.cap)} a month` });
      else if (y.cap === null) changes.push({ kind: 'better', text: `${label(c)} cap of ${inr(x.cap)} a month removed` });
      else if (y.cap < x.cap) changes.push({ kind: 'cut', text: `${label(c)} cap cut from ${inr(x.cap)} to ${inr(y.cap)} a month` });
      else changes.push({ kind: 'better', text: `${label(c)} cap raised from ${inr(x.cap)} to ${inr(y.cap)} a month` });
    }
  }

  const pb = prev.baseRate || 0;
  const nb = next.baseRate || 0;
  if (nb < pb) changes.push({ kind: 'cut', text: `base rate cut from ${pct(pb)} to ${pct(nb)}` });
  else if (nb > pb) changes.push({ kind: 'better', text: `base rate up from ${pct(pb)} to ${pct(nb)}` });

  const pf = prev.annualFee || 0;
  const nf = next.annualFee || 0;
  if (nf > pf) changes.push({ kind: 'cut', text: `annual fee up from ${inr(pf)} to ${inr(nf)}` });
  else if (nf < pf) changes.push({ kind: 'better', text: `annual fee down from ${inr(pf)} to ${inr(nf)}` });

  return changes;
}

/** One-line summary for a notification, cuts first, at most 3 items. */
function summarize(cardName, changes) {
  const sorted = [...changes].sort((p, q) => (p.kind === 'cut' ? -1 : 0) - (q.kind === 'cut' ? -1 : 0));
  const shown = sorted.slice(0, 3).map((c) => c.text);
  const more = changes.length > 3 ? ` and ${changes.length - 3} more` : '';
  const name = String(cardName || '').replace(/\s*Credit Card$/i, '');
  return `${name}: ${shown.join('; ')}${more}.`;
}

module.exports = { diffCard, summarize, bestByCategory };
