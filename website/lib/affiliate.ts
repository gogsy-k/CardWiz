/*
 * CardWiz affiliate config — ONE place to wire monetization.
 *
 * HOW TO TURN ON EARNINGS:
 * Once an affiliate network approves you (Cuelinks / INRDeals / EarnKaro / Admitad),
 * paste your "link-wrap" base into LINK_WRAP_BASE below. These networks give you a
 * redirect URL that wraps ANY merchant link and tracks your commission, e.g.:
 *   Cuelinks:  https://linksredirect.com/?pub_id=XXXXX&source=cardwiz&url=
 *   INRDeals:  https://inrdeals.com/deeplink?id=XXXXX&url=
 *   EarnKaro:  (their deeplink/converter base)
 *
 * Until then, leave it "". The "Apply for this card" buttons still work — they link
 * straight to the bank (useful for users) and start EARNING the moment you set this.
 */

// Paste your approved network's link-wrap base here (must end so a URL can be appended).
export const LINK_WRAP_BASE = "";

// Fintech bill-pay / signup CPA partners — earn on a NEW signup, not on the bill itself.
// Fill once you have an approved CPA campaign (e.g. CRED / Cheq via a network).
export const BILL_PAY_PARTNERS: { label: string; url: string }[] = [];

// "Shop & earn" store links (website). Amazon = Associates tag; rest = EarnKaro
// converted deeplinks. Users pick their best card here, then shop → we earn commission.
export const SHOP_LINKS: { name: string; url: string }[] = [
  { name: "Amazon", url: "https://www.amazon.in/?tag=gogsy-21" },
  { name: "Flipkart", url: "https://fktr.in/IIyS1ly" },
  { name: "Myntra", url: "https://myntr.it/zPuyfNe" },
  { name: "Ajio", url: "https://ajiio.in/T7czxq6" },
  { name: "Nykaa", url: "https://inrdeals.com/gur478927530/https://www.nykaa.com" },
  { name: "Tata CLiQ", url: "https://bitli.in/fb1ggEV" },
  { name: "MakeMyTrip", url: "https://bitli.in/X5Q4uhp" },
  { name: "Cleartrip", url: "https://bitli.in/G9rfjrt" },
];

// Official credit-card pages per bank (the destination an "Apply" button points to).
// Keys must match the catalog's `bank` field exactly.
const BANK_APPLY: Record<string, string> = {
  HDFC: "https://www.hdfcbank.com/personal/pay/cards/credit-cards",
  Axis: "https://www.axisbank.com/retail/cards/credit-card",
  SBI: "https://www.sbicard.com/en/personal/credit-cards.page",
  ICICI: "https://www.icicibank.com/personal-banking/cards/credit-card",
  Kotak: "https://www.kotak.com/en/personal-banking/cards/credit-cards.html",
  RBL: "https://www.rblbank.com/category/credit-cards",
  IndusInd: "https://www.indusind.com/in/en/personal/cards/credit-card.html",
  "AU Small Finance Bank": "https://www.aubank.in/credit-cards",
  "IDFC FIRST": "https://www.idfcfirstbank.com/credit-card",
  "Federal Bank": "https://www.federalbank.co.in/credit-card",
  "Yes Bank": "https://www.yesbank.com/personal-banking/yes-individual/cards/credit-cards",
  HSBC: "https://www.hsbc.co.in/credit-cards/",
  "Standard Chartered": "https://www.sc.com/in/credit-cards/",
  "American Express": "https://www.americanexpress.com/en-in/credit-cards/",
  "DBS Bank": "https://www.dbs.com/in/personal/cards/default.page",
  "Bank of Baroda": "https://www.bobcard.co.in/",
};

// ── INRDeals CPA affiliate apply links (publisher gur478927530) ──────────────────────────
// EARN a commission on a NEW card application. Format verified from INRDeals' own generated
// links: id + url + campaign drive tracking (RAW url append — that's how INRDeals builds them).
// INRDeals only has CPA for these ~13 cards — the rest of the catalog falls back to the direct
// bank page (no commission) until we add CardInsider/BankBazaar. Harvested 2026-07-05.
const INR_PUB = "gur478927530";
const inr = (url: string, campaign: string) =>
  `https://inr.deals/redirect?id=${INR_PUB}&src=cardwiz&url=${url}&campaign=${campaign}`;

// Card-specific (override bank-level) — keyed by catalog card id. Co-brands / distinct campaigns.
const CARD_APPLY_AFFILIATE: Record<string, string> = {
  "sbi-simplyclick": inr("https://www.sbicard.com", "cpa_lead"),
  "sbi-cashback": inr("https://www.sbicard.com", "cpa_cb"),
  "scapia-federal": inr("https://apply.scapia.cards/", "cpa"),
  "jupiter-edge-csb": inr("https://web.jupiter.money/rupay-csb/web-ob/landing", "cpa"),
  // EarnKaro (user 1736531) — Kotak League Platinum, up to Rs 1,400 per activated card.
  // INRDeals' Kotak campaign is INACTIVE (checked 2026-12-15), so this is the only paying Kotak link.
  "kotak-league-platinum": "https://bitli.in/iX04oPp",
  // EarnKaro — Kotak Cashback+, up to Rs 1,750 per activated card.
  "kotak-cashback-plus": "https://bitli.in/eV9PktT",
  // EarnKaro — BOBCARD Eterna, flat Rs 950 per activated card (card-specific; overrides the BoB bank link).
  "bob-eterna": "https://bitli.in/qHO34il",
  // INRDeals Kiwi (store 1958, ACTIVE 2026-12-15) — paid when the Kiwi RuPay card is dispatched.
  "kiwi-sbm": inr("https://apply.gokiwi.in/", "cpa"),
  // INRDeals Kotak 811 (store 2163, ACTIVE) — paid on a new 811 account after video KYC + ₹2,000 deposit.
  "kotak-811-debit": inr("https://www.kotak811.com", "cpl"),
};

// Bank-level — every card of the bank routes to the bank's INRDeals apply flow (earns on apply).
const BANK_APPLY_AFFILIATE: Record<string, string> = {
  HDFC: inr("https://applyonline.hdfcbank.com/cards/credit-cards.html", "cpl"),
  Axis: inr("https://web.axis.bank.in/DigitalChannel/WebForm/", "cpl"),
  SBI: inr("https://www.sbicard.com", "cpa_lead"),
  "AU Small Finance Bank": inr("https://cconboarding.aubank.in/auccself/#/landing", "cpa"),
  "Federal Bank": inr("https://creditcards.federalbank.co.in", "cpa"),
  "IDFC FIRST": inr("https://www.idfcfirstbank.com/credit-card/ntb-diy/apply", "cpa"),
  IndusInd: inr("https://induseasycredit.indusind.bank.in/", "cpa"),
  HSBC: inr("https://www.accountopening.hsbc.co.in/credit-cards/", "cpa"),
  "Bank of Baroda": inr("https://mycard.bobcard.tech/splash-screen", "cpl"),
  // Yes Bank: no bank-level link. INRDeals' only active Yes campaign is the POP co-brand card,
  // which the catalog doesn't list, so sending Yes card applicants there was the wrong product.
};

// Apply URL for a card — ONLY when we actually EARN (an INRDeals CPA link exists).
// Card-specific affiliate → bank-level affiliate → null. No non-earning fallback: cards without
// a paying link show NO Apply button (don't send users to a free bank page for zero commission).
// Bank-level links are credit-card application flows, so they never apply to debit cards
// (every debit card id in the catalog contains "debit").
const isDebitId = (cardId?: string) => !!cardId && /(^|-)debit(-|$)/.test(cardId);

export function cardApplyUrl(bank: string, cardId?: string): string | null {
  if (cardId && CARD_APPLY_AFFILIATE[cardId]) return CARD_APPLY_AFFILIATE[cardId];
  if (isDebitId(cardId)) return null;
  if (BANK_APPLY_AFFILIATE[bank]) return BANK_APPLY_AFFILIATE[bank];
  return null;
}

// ── Partner offers ─────────────────────────────────────────────────────────────────────
// Cards we earn on, shown in a clearly labelled "Partner offers" box ABOVE the honest,
// spend-ranked results. They are never labelled "best for you" — rankings stay untouched.
// Facts below come from each issuer's own page (verified 2026-12-15). Order = shown order.
export type PartnerOffer = {
  cardId: string;
  name: string;
  bank: string;
  headline: string; // English; short, factual
  fee: string;
};

export const PARTNER_OFFERS: PartnerOffer[] = [
  {
    cardId: "kotak-cashback-plus",
    name: "Kotak Cashback+ Credit Card",
    bank: "Kotak",
    headline: "5% on online groceries, food delivery, movies & OTT · 3% on fuel",
    fee: "₹750/yr · waived on ₹2 lakh spend",
  },
  {
    cardId: "sbi-cashback",
    name: "SBI Cashback Card",
    bank: "SBI",
    headline: "5% cashback on online spends (₹2,000 a month cap)",
    fee: "₹999/yr · waived on ₹2 lakh spend",
  },
  {
    cardId: "kotak-league-platinum",
    name: "Kotak League Platinum Credit Card",
    bank: "Kotak",
    headline: "4 PVR tickets or 10,000 points on every ₹1.25 lakh spent in 6 months",
    fee: "₹499/yr · waived on ₹50,000 spend",
  },
];

// Only offers that really have a paying Apply link right now.
export function partnerOffers(excludeIds: string[] = []): PartnerOffer[] {
  return PARTNER_OFFERS.filter((o) => !excludeIds.includes(o.cardId) && cardApplyUrl(o.bank, o.cardId));
}
