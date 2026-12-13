/*
 * "Which card should I use?" — reward for one purchase on one card.
 * Brand-aware: a rate written for one brand ("10% on Swiggy", "via IRCTC app")
 * only counts when you're paying that brand. Bank-portal multipliers
 * (SmartBuy, Travel EDGE) don't count for a plain swipe. Mirrors
 * backend/src/lib/statement-preview.js.
 */
import type { Card, CardRule } from "./cards";

export type Merchant = {
  id: string;
  label: string;
  category: string;
  /** Lower-case merchant name used for brand-specific rates. */
  brand: string;
};

export const MERCHANTS: Merchant[] = [
  { id: "amazon", label: "Amazon", category: "amazon", brand: "amazon" },
  { id: "flipkart", label: "Flipkart", category: "flipkart", brand: "flipkart" },
  { id: "myntra", label: "Myntra", category: "myntra", brand: "myntra" },
  { id: "swiggy", label: "Swiggy", category: "food_delivery", brand: "swiggy" },
  { id: "zomato", label: "Zomato", category: "food_delivery", brand: "zomato" },
  { id: "blinkit", label: "Blinkit", category: "grocery", brand: "blinkit" },
  { id: "zepto", label: "Zepto", category: "grocery", brand: "zepto" },
  { id: "bigbasket", label: "BigBasket", category: "grocery", brand: "bigbasket" },
  { id: "uber", label: "Uber / Ola", category: "uber", brand: "uber" },
  { id: "fuel", label: "Petrol pump", category: "fuel", brand: "" },
  { id: "irctc", label: "IRCTC", category: "travel", brand: "irctc" },
  { id: "makemytrip", label: "MakeMyTrip", category: "travel", brand: "makemytrip" },
  { id: "flight", label: "Airline site", category: "flights", brand: "" },
  { id: "dining", label: "Restaurant", category: "dining", brand: "" },
  { id: "movies", label: "BookMyShow", category: "entertainment", brand: "bookmyshow" },
  { id: "bills", label: "Bills / recharge", category: "utilities", brand: "" },
  { id: "online", label: "Other online", category: "online_shopping", brand: "" },
  { id: "offline", label: "In a shop", category: "offline", brand: "" },
];

const PORTAL_ONLY_RE = /\d+\s*x[^;]*\b(on|via)\s+(travel edge|smartbuy)/i;
const BRANDS: string[][] = [
  ["irctc"], ["ixigo"], ["scapia"], ["bpcl", "bharat petroleum"], ["hpcl", "hp pay", "hindustan petroleum"],
  ["indianoil", "indian oil", "iocl"], ["airtel"], ["tata", "neu"], ["adani"], ["unifare"],
  ["google pay", "gpay"], ["air india"], ["indigo"], ["vistara"], ["district"], ["swiggy"], ["zomato"],
  ["bigbasket"], ["blinkit"], ["zepto"], ["amazon"], ["flipkart"], ["myntra"], ["uber"], ["ola"],
  ["makemytrip"], ["cleartrip"], ["yatra"], ["easemytrip"], ["bookmyshow"], ["jio"], ["reliance"],
  ["paytm"], ["phonepe"],
];

export function ruleApplies(rule: CardRule, brand: string): boolean {
  const raw = (rule.rawRate || "").toLowerCase();
  if (PORTAL_ONLY_RE.test(raw)) return false;
  const named = BRANDS.filter((aliases) => aliases.some((a) => new RegExp(`\\b${a}\\b`).test(raw)));
  if (!named.length) return true;
  const m = brand.toLowerCase();
  return !!m && named.some((aliases) => aliases.some((a) => m.includes(a)));
}

export type PurchaseReward = {
  rate: number;
  reward: number;
  /** Monthly cap on the rule used, if any. */
  cap: number | null;
  /** True when the purchase alone would pass the monthly cap. */
  capped: boolean;
  rawRate: string | null;
};

export function rewardFor(card: Card, merchant: Merchant, amount: number): PurchaseReward {
  let best: CardRule | null = null;
  for (const r of card.rules ?? []) {
    if (!r.categories?.includes(merchant.category)) continue;
    if (/top\s+\d+/i.test(r.rawRate || "")) continue; // "top 2 categories" depends on the month's mix
    if (!ruleApplies(r, merchant.brand)) continue;
    if (!best || r.effectiveRate > best.effectiveRate) best = r;
  }
  const rate = best ? best.effectiveRate : card.baseRate ?? 0;
  const cap = best ? best.monthlyCapValue : card.baseMonthlyCapValue;
  const raw = (amount * rate) / 100;
  const capped = cap != null && cap > 0 && raw > cap;
  return {
    rate,
    reward: Math.round(capped ? cap! : raw),
    cap: cap != null && cap > 0 ? cap : null,
    capped,
    rawRate: best ? best.rawRate : null,
  };
}

export function isEverydayCard(c: Card): boolean {
  return c.cardType === "credit" && (c.annualFee ?? 0) < 15000 && !/burgundy|private|aurum|reserve|infinia/i.test(c.name);
}
