import { BACKEND_URL } from "./api";

export type CardRule = {
  categories: string[];
  effectiveRate: number;
  rawRate: string;
  monthlyCapValue: number | null;
};

export type Card = {
  id: string;
  name: string;
  bank: string;
  network: string;
  cardType: "credit" | "debit";
  type: "cashback" | "points" | "miles";
  pointValueINR: number;
  annualFee: number;
  feeWaiverSpend: number;
  baseRate: number;
  baseMonthlyCapValue: number | null;
  rules: CardRule[];
  exclusions: string[];
  fuelSurchargeWaiver?: boolean;
  lastVerified?: string;
};

// Fetch live catalog during static export build (35s budget survives Render cold starts).
export async function getCards(): Promise<Card[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 35000);
    const res = await fetch(`${BACKEND_URL}/catalog`, {
      next: { revalidate: 3600 },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      const cards: Card[] = data.cards ?? data ?? [];
      if (Array.isArray(cards) && cards.length > 0) return cards;
    }
  } catch {
    /* network failure — return empty cleanly */
  }
  return [];
}

export async function getCard(id: string): Promise<Card | null> {
  const cards = await getCards();
  return cards.find((c) => c.id === id) ?? null;
}

// ---- Display helpers ----

export const TYPE_LABEL: Record<Card["type"], string> = {
  cashback: "Cashback",
  points: "Reward Points",
  miles: "Travel Miles",
};

export function topRate(card: Card): number {
  const rates = (card.rules ?? []).map((r) => r.effectiveRate);
  return Math.max(card.baseRate ?? 0, ...(rates.length ? rates : [0]));
}

export function cardCategories(card: Card): string[] {
  const set = new Set<string>();
  for (const r of card.rules ?? []) for (const c of r.categories ?? []) set.add(c);
  return [...set];
}

export const CATEGORY_LABEL: Record<string, string> = {
  amazon: "Amazon",
  flipkart: "Flipkart",
  myntra: "Myntra",
  online_shopping: "Online Shopping",
  food_delivery: "Food Delivery",
  dining: "Dining",
  grocery: "Grocery",
  fuel: "Fuel",
  travel: "Travel",
  flights: "Flights",
  hotels: "Hotels",
  entertainment: "Entertainment",
  utilities: "Utilities",
  uber: "Cabs",
  cab: "Cabs",
  rent: "Rent",
  education: "Education",
  insurance: "Insurance",
  upi: "RuPay UPI",
  offline: "Offline / In-store",
};

export function prettyCategory(c: string): string {
  return CATEGORY_LABEL[c] ?? c.replace(/_/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());
}

/**
 * Debit cards: banks charge a yearly maintenance fee that depends on the card and
 * account, and our data holds 0 for most of them because the charge isn't tracked.
 * Never show that 0 as "Lifetime Free"; say the bank sets it.
 */
export function debitFeeNotListed(card: Pick<Card, "cardType" | "annualFee">): boolean {
  return card.cardType === "debit" && !card.annualFee;
}

export function formatFee(card: Card): string {
  if (debitFeeNotListed(card)) return "Set by bank";
  if (!card.annualFee || card.annualFee === 0) return "Lifetime Free";
  return `₹${card.annualFee.toLocaleString("en-IN")}/yr`;
}
