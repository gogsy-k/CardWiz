// Answer-first copy for /cards/[id]: a short factual summary, "worth it" and cap answers,
// and where the card ranks on the /best-card-for pages. Everything is computed from the
// card's own catalog data, so it stays true when the catalog changes.
import { type Card, prettyCategory, debitFeeNotListed } from "@/lib/cards";
import {
  BEST_CARD_CATEGORIES,
  MAIN_LIST_MAX_FEE,
  TYPICAL_MONTHLY_SPEND,
  cappedEarn,
  rankCardsForCategory,
} from "@/lib/best-cards";

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const spendLabel = inr(TYPICAL_MONTHLY_SPEND);

/** Page title aimed at "<card name>" and "<card name> review" searches; kept short enough not to be cut. */
export function cardTitle(card: Card): string {
  const full = `${card.name} Review: Rewards & Fees (2026)`;
  if (full.length <= 60) return full;
  const mid = `${card.name} Review (2026)`;
  return mid.length <= 60 ? mid : card.name;
}

/** "A, B and C"; past `max` items, "A, B, C and 4 more". */
function listWords(items: string[], max = 3): string {
  if (items.length > max) return `${items.slice(0, max).join(", ")} and ${items.length - max} more`;
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/** "a" or "an" before a bank name: vowel sounds, including initialisms like HDFC, SBI, RBL. */
function article(word: string): string {
  if (/^(Uni|UCO|One)/.test(word)) return "a";
  if (/^[AEIOU]/i.test(word)) return "an";
  if (/^[FHLMNRSX][A-Z]+\b/.test(word)) return "an";
  return "a";
}

export function cardSummary(card: Card) {
  const rules = (card.rules ?? []).filter((r) => r.effectiveRate > 0);
  const scored = rules
    .map((r) => ({ r, earn: cappedEarn(TYPICAL_MONTHLY_SPEND, r.effectiveRate, r.monthlyCapValue ?? null) }))
    .sort((a, b) => b.earn - a.earn || b.r.effectiveRate - a.r.effectiveRate);
  const best = scored[0];
  const bestCats = best ? best.r.categories.map((c) => prettyCategory(c)) : [];
  const kind = card.cardType === "debit" ? "debit card" : "credit card";
  const feeUnlisted = debitFeeNotListed(card);
  const free = !card.annualFee && !feeUnlisted;
  const parts = [
    feeUnlisted
      ? `${card.name} is ${article(card.bank)} ${card.bank} ${kind} on ${card.network}. ${card.bank} sets its yearly maintenance charge, so check the bank's current charges.`
      : free
      ? `${card.name} is a lifetime-free ${card.bank} ${kind} on ${card.network}, with no annual fee.`
      : `${card.name} is ${article(card.bank)} ${card.bank} ${kind} on ${card.network} with an annual fee of ${inr(card.annualFee)}${card.feeWaiverSpend ? `, waived when you spend ${inr(card.feeWaiverSpend)} in a year` : ""}.`,
  ];
  if (best) {
    const cap = best.r.monthlyCapValue ? `, capped at ${inr(best.r.monthlyCapValue)} a month` : "";
    parts.push(
      `Its strongest reward is ${best.r.effectiveRate}% on ${listWords(bestCats)}${cap}, and it pays ${card.baseRate}% on other eligible spends.`,
    );
    parts.push(`On ${spendLabel} a month of ${bestCats[0] ?? "that"} spend, that works out to about ${inr(best.earn)} a month.`);
  } else {
    parts.push(`It pays ${card.baseRate}% on eligible spends.`);
  }

  const bestFor = Array.from(new Set(scored.slice(0, 3).flatMap((x) => x.r.categories.map((c) => prettyCategory(c))))).slice(0, 4);

  let worth: string | null = null;
  if (best) {
    const cats = listWords(bestCats);
    const rate = best.r.effectiveRate;
    const cap = best.r.monthlyCapValue ?? null;
    if (feeUnlisted) {
      worth = `${card.name} is strongest for ${cats}: about ${inr(best.earn)} a month on ${spendLabel} of that spend, before ${card.bank}'s yearly maintenance charge. Compare it with the best card for your biggest spend category.`;
    } else if (free) {
      worth = `With no annual fee, whatever ${card.name} earns is yours to keep. It is strongest for ${cats}: about ${inr(best.earn)} a month on ${spendLabel} of that spend. Compare it with the best card for your biggest spend category before you apply.`;
    } else {
      const yearly = best.earn * 12;
      const waiver = card.feeWaiverSpend ? ` The fee is waived if you spend ${inr(card.feeWaiverSpend)} in a year.` : "";
      if (yearly >= card.annualFee) {
        worth = `At ${spendLabel} a month on ${bestCats[0]}, ${card.name} earns about ${inr(yearly)} a year, more than its ${inr(card.annualFee)} fee.${waiver} It suits you if a good share of your spending is on ${cats}.`;
      } else if (cap != null && cap * 12 < card.annualFee) {
        worth = `Only if you value its other benefits: its ${rate}% on ${cats} is capped at ${inr(cap)} a month, so these rewards alone can't cover the ${inr(card.annualFee)} fee.${waiver}`;
      } else {
        const breakEven = Math.ceil(card.annualFee / 12 / (rate / 100) / 100) * 100;
        worth = `At ${spendLabel} a month on ${bestCats[0]} it earns about ${inr(yearly)} a year, less than its ${inr(card.annualFee)} fee. You would need to spend about ${inr(breakEven)} a month on ${cats} for the rewards to cover the fee.${waiver}`;
      }
    }
  }

  const capped = rules.filter((r) => r.monthlyCapValue);
  const caps = capped.length
    ? `Yes. ${capped
        .slice(0, 4)
        .map((r) => `${r.effectiveRate}% on ${listWords(r.categories.map((c) => prettyCategory(c)))} is capped at ${inr(r.monthlyCapValue as number)} a month`)
        .join("; ")}. Spend above the cap earns nothing extra in that category for the month.`
    : rules.length
      ? `${card.name}'s catalog data lists no monthly cap on its category rewards. Check ${card.bank}'s current terms, since issuers change caps.`
      : null;

  return { answer: parts.join(" "), bestFor, worth, caps };
}

/** Where this card appears on the /best-card-for lists (main list, fee up to MAIN_LIST_MAX_FEE). One slug per category; brand aliases skipped. */
export function cardRanks(card: Card, all: Card[]): { slug: string; label: string; position: number }[] {
  if (card.cardType === "debit" || (card.annualFee ?? 0) > MAIN_LIST_MAX_FEE) return [];
  const seen = new Set<string>();
  const out: { slug: string; label: string; position: number }[] = [];
  for (const cat of BEST_CARD_CATEGORIES) {
    if (seen.has(cat.category)) continue;
    seen.add(cat.category);
    const ranked = rankCardsForCategory(all, cat.category, 8, { maxFee: MAIN_LIST_MAX_FEE });
    const i = ranked.findIndex((r) => r.card.id === card.id);
    if (i >= 0) out.push({ slug: cat.slug, label: cat.label, position: i + 1 });
  }
  return out.sort((a, b) => a.position - b.position);
}

export type Rival = { card: Card; monthlyEarn: number; label: string };

/**
 * The two closest rivals for this card's strongest category: the cards ranked
 * next to it (above first) on that /best-card-for list, so a reader comparing
 * "<card> vs …" sees real alternatives with the same cap math.
 */
export function cardRivals(card: Card, all: Card[]): { category: string; label: string; ownEarn: number; rivals: Rival[] } | null {
  if (card.cardType === "debit") return null;
  const rules = (card.rules ?? []).filter((r) => r.effectiveRate > 0);
  // Strongest category by ₹ on a typical month; on a tie, prefer the category the card is named after
  // (Flipkart Axis -> Flipkart, not Myntra), since that is what people compare it on.
  const name = `${card.id} ${card.name}`.toLowerCase();
  const named = (c: string) => (name.includes(c.replace(/_/g, " ")) || name.includes(c.replace(/_/g, "-")) ? 1 : 0);
  const best = rules
    .flatMap((r) => r.categories.map((c) => ({ c, earn: cappedEarn(TYPICAL_MONTHLY_SPEND, r.effectiveRate, r.monthlyCapValue ?? null) })))
    .sort((a, b) => b.earn - a.earn || named(b.c) - named(a.c))[0];
  if (!best) return null;
  const maxFee = Math.max(MAIN_LIST_MAX_FEE, card.annualFee ?? 0);
  const ranked = rankCardsForCategory(all, best.c, 30, { maxFee });
  const i = ranked.findIndex((r) => r.card.id === card.id);
  const others = ranked.filter((r) => r.card.id !== card.id);
  let picks = others.slice(0, 2);
  if (i > 0) {
    const above = ranked[i - 1];
    const below = ranked[i + 1];
    picks = [above, below ?? ranked[i - 2]].filter((x): x is (typeof ranked)[number] => Boolean(x) && x.card.id !== card.id);
  }
  if (picks.length === 0) return null;
  const label = prettyCategory(best.c);
  return {
    category: best.c,
    label,
    ownEarn: best.earn,
    rivals: picks.map((p) => ({ card: p.card, monthlyEarn: p.monthlyEarn, label })),
  };
}

/** Plain "get it if / skip it if" lines from the card's own rules, fee and exclusions. */
export function cardFit(card: Card): { getIf: string[]; skipIf: string[] } {
  const rules = (card.rules ?? []).filter((r) => r.effectiveRate > 0);
  const best = rules
    .map((r) => ({ r, earn: cappedEarn(TYPICAL_MONTHLY_SPEND, r.effectiveRate, r.monthlyCapValue ?? null) }))
    .sort((a, b) => b.earn - a.earn)[0];
  const cats = best ? listWords(best.r.categories.map((c) => prettyCategory(c))) : "";
  const getIf: string[] = [];
  const skipIf: string[] = [];
  const fee = card.annualFee ?? 0;
  if (best) getIf.push(`A big share of your card spend is on ${cats}.`);
  if (fee === 0 && !debitFeeNotListed(card)) getIf.push("You want a card with no annual fee to worry about.");
  else if (card.feeWaiverSpend) getIf.push(`You spend ${inr(card.feeWaiverSpend)} or more a year on it, so the ${inr(fee)} fee is waived.`);
  if (best?.r.monthlyCapValue) {
    const capSpend = Math.ceil(best.r.monthlyCapValue / (best.r.effectiveRate / 100) / 100) * 100;
    skipIf.push(`You spend well over ${inr(capSpend)} a month on ${cats}: the ${best.r.effectiveRate}% stops at ${inr(best.r.monthlyCapValue)} a month.`);
  }
  if (fee > 0 && best) {
    const rate = best.r.effectiveRate;
    const breakEven = Math.ceil(fee / 12 / (rate / 100) / 100) * 100;
    skipIf.push(`You spend less than about ${inr(breakEven)} a month on ${cats}, so the rewards won't cover the ${inr(fee)} fee${card.feeWaiverSpend ? " unless it is waived" : ""}.`);
  }
  if (card.exclusions?.length) {
    skipIf.push(`Most of your spend is on ${listWords(card.exclusions.map((e) => prettyCategory(e)))}, which earn no rewards on this card.`);
  }
  if ((card.baseRate ?? 0) < 1) skipIf.push(`You want one card for everything: other spends earn only ${card.baseRate}%.`);
  return { getIf: getIf.slice(0, 3), skipIf: skipIf.slice(0, 3) };
}
