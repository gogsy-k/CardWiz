import { topRate, type Card } from "./cards";

/*
 * "Best Card for X" SEO pages — curated, high-intent categories.
 * Sirf un cards ko rank karte hain jinke paas us category ka explicit
 * accelerated reward rule hai (base-rate-only cards filter out).
 */

export type BestCategory = {
  slug: string;      // URL segment → /best-card-for/<slug>
  category: string;  // catalog category key (card.rules[].categories)
  label: string;     // display name
  blurb: string;     // 1-line intent phrasing
};

export const BEST_CARD_CATEGORIES: BestCategory[] = [
  { slug: "amazon",         category: "amazon",          label: "Amazon",          blurb: "Amazon shopping" },
  { slug: "flipkart",       category: "flipkart",        label: "Flipkart",        blurb: "Flipkart shopping" },
  { slug: "myntra",         category: "myntra",          label: "Myntra",          blurb: "Myntra fashion" },
  { slug: "online-shopping",category: "online_shopping", label: "Online Shopping", blurb: "online shopping" },
  { slug: "dining",         category: "dining",          label: "Dining",          blurb: "restaurants and dining" },
  { slug: "food-delivery",  category: "food_delivery",   label: "Food Delivery",   blurb: "Swiggy / Zomato food delivery" },
  { slug: "grocery",        category: "grocery",         label: "Grocery",         blurb: "grocery and supermarket spends" },
  { slug: "fuel",           category: "fuel",            label: "Fuel",            blurb: "petrol / diesel spends" },
  { slug: "travel",         category: "travel",          label: "Travel",          blurb: "travel bookings" },
  { slug: "flights",        category: "flights",         label: "Flights",         blurb: "flight tickets" },
  { slug: "hotels",         category: "hotels",          label: "Hotels",          blurb: "hotel bookings" },
  { slug: "entertainment",  category: "entertainment",   label: "Entertainment",   blurb: "OTT and entertainment" },
  { slug: "utilities",      category: "utilities",       label: "Utility Bills",   blurb: "utility and bill payments" },
  { slug: "offline",        category: "offline",         label: "Offline & POS Shopping", blurb: "in-store and offline POS swipes" },
  { slug: "uber",           category: "uber",            label: "Uber & Cab Rides", blurb: "Uber rides and daily cab commutes" },
  { slug: "upi",            category: "upi",             label: "RuPay UPI Payments", blurb: "UPI QR scan and merchant payments" },
  { slug: "lifetime-free",  category: "lifetime_free",   label: "Lifetime Free",   blurb: "₹0 annual fee credit cards" },
  { slug: "rupay",          category: "rupay",           label: "RuPay",           blurb: "RuPay credit cards you can also use on UPI" },
  { slug: "swiggy",         category: "food_delivery",   label: "Swiggy",          blurb: "Swiggy food delivery & Instamart orders" },
  { slug: "zomato",         category: "food_delivery",   label: "Zomato",          blurb: "Zomato food delivery & dining orders" },
  { slug: "blinkit",        category: "grocery",         label: "Blinkit",         blurb: "Blinkit 10-minute grocery deliveries" },
  { slug: "zepto",          category: "grocery",         label: "Zepto",           blurb: "Zepto quick-commerce & groceries" },
  { slug: "bigbasket",      category: "grocery",         label: "BigBasket",       blurb: "BigBasket & BBNow grocery spends" },
  { slug: "nykaa",          category: "online_shopping", label: "Nykaa",           blurb: "Nykaa beauty & skincare shopping" },
  { slug: "ajio",           category: "online_shopping", label: "Ajio",            blurb: "Ajio fashion & lifestyle shopping" },
  { slug: "bookmyshow",     category: "entertainment",   label: "BookMyShow",      blurb: "BookMyShow movie tickets & events" },
  { slug: "makemytrip",     category: "travel",          label: "MakeMyTrip",      blurb: "MakeMyTrip flights, hotels & holidays" },
  { slug: "irctc",          category: "travel",          label: "IRCTC",           blurb: "IRCTC train tickets & railway bookings" },
];

/** Page title and H1, worded the way people search ("best fuel credit cards in india") where that differs from the default. */
const HEADLINE: Record<string, string> = {
  "lifetime-free": "Best Lifetime-Free Credit Cards in India",
  // "best rupay credit card": about 8,100 searches a month in India (Semrush, Dec 2026).
  rupay: "Best RuPay Credit Cards in India",
  fuel: "Best Fuel Credit Cards in India",
  travel: "Best Travel Credit Cards in India",
  "online-shopping": "Best Credit Cards for Online Shopping in India",
  grocery: "Best Credit Cards for Grocery in India",
};

export function bestHeadline(cat: BestCategory, year: number | string): string {
  return `${HEADLINE[cat.slug] ?? `Best Credit Cards for ${cat.label}`} (${year})`;
}

export function getBestCategory(slug: string): BestCategory | undefined {
  return BEST_CARD_CATEGORIES.find((c) => c.slug === slug);
}

/** Effective reward rate a card gives for a category — explicit rule, else base rate.
 *  (Unlike rankCardsForCategory, this never drops base-rate-only cards — used by the
 *  Savings Calculator where every curated card needs a number.) */
export function rateForCategory(card: Card, category: string): number {
  const rule = (card.rules ?? []).find((r) => r.categories?.includes(category));
  return rule ? rule.effectiveRate : (card.baseRate ?? 0);
}

export type RankedCard = {
  card: Card;
  /** Headline effective reward rate (%) for this category. */
  rate: number;
  /** The issuer's own wording of the rule, e.g. "5% on Swiggy". */
  rawRate?: string;
  /** Monthly cap on the reward in ₹ for this rule; null = no cap listed. */
  capValue: number | null;
  /** ₹ earned in a month at TYPICAL_MONTHLY_SPEND, after the cap (0 on the lifetime-free and RuPay lists, which have no single category). */
  monthlyEarn: number;
};

/** The monthly spend the cap math on "best card for" pages is shown for. */
export const TYPICAL_MONTHLY_SPEND = 5000;

/** ₹ a rule pays on `spend` in a month, after its monthly cap. */
export function cappedEarn(spend: number, rate: number, cap: number | null): number {
  const raw = (spend * rate) / 100;
  return Math.round(cap != null && cap > 0 ? Math.min(raw, cap) : raw);
}

/**
 * Credit cards with an explicit reward rule for this category, ranked by what
 * they actually pay at TYPICAL_MONTHLY_SPEND after the monthly cap (then by
 * headline rate, then lowest fee). Ranking on the headline % alone put an 8%
 * card capped at ₹200 a month above an uncapped 5% card, which earns more for
 * anyone spending over ₹4,000. Debit cards are left out: these pages are
 * "best credit cards".
 */
export function rankCardsForCategory(
  cards: Card[],
  category: string,
  limit = 8,
  opts: { maxFee?: number; minFee?: number } = {},
): RankedCard[] {
  const credit = cards.filter(
    (c) =>
      c.cardType !== "debit" &&
      (opts.maxFee == null || (c.annualFee ?? 0) <= opts.maxFee) &&
      (opts.minFee == null || (c.annualFee ?? 0) > opts.minFee),
  );
  if (category === "lifetime_free" || category === "rupay") {
    return credit
      .filter((c) =>
        category === "rupay" ? /rupay/i.test(c.network ?? "") : (c.annualFee ?? 0) === 0,
      )
      .map((c) => {
        const rate = topRate(c);
        const rule = (c.rules ?? []).find((r) => r.effectiveRate === rate);
        return { card: c, rate, rawRate: rule?.rawRate, capValue: null, monthlyEarn: 0 };
      })
      .filter((x) => x.rate > 0)
      .sort((a, b) => b.rate - a.rate || (b.card.baseRate ?? 0) - (a.card.baseRate ?? 0))
      .slice(0, limit);
  }
  return credit
    .map((c): RankedCard | null => {
      const rule = (c.rules ?? []).find((r) => r.categories?.includes(category));
      if (!rule || !(rule.effectiveRate > 0)) return null;
      const capValue = rule.monthlyCapValue ?? null;
      return {
        card: c,
        rate: rule.effectiveRate,
        rawRate: rule.rawRate,
        capValue,
        monthlyEarn: cappedEarn(TYPICAL_MONTHLY_SPEND, rule.effectiveRate, capValue),
      };
    })
    .filter((x): x is RankedCard => x !== null)
    .sort(
      (a, b) =>
        b.monthlyEarn - a.monthlyEarn ||
        b.rate - a.rate ||
        (a.card.annualFee ?? 0) - (b.card.annualFee ?? 0),
    )
    .slice(0, limit);
}

/**
 * Fee ceiling for the main ranking. Invite-only and ultra-premium cards (₹10,000+
 * a year, e.g. Axis Burgundy Private at ₹50,000) otherwise top most lists while
 * being out of reach for most readers; pages list them separately instead.
 */
export const MAIN_LIST_MAX_FEE = 10000;

/** Lists ranked by a card's top rate rather than by one spend category. */
export const FLAT_LIST_CATEGORIES = ["lifetime_free", "rupay"];

/** Category pages shown on the /best-credit-cards hub, in this order. */
export const HUB_CATEGORY_SLUGS = [
  "online-shopping", "amazon", "flipkart", "food-delivery", "grocery", "dining",
  "fuel", "travel", "utilities", "upi", "offline", "entertainment",
];

/** Newest lastVerified date (YYYY-MM-DD) among these cards, if any. */
export function latestVerified(cards: Card[]): string | undefined {
  return cards
    .map((c) => c.lastVerified)
    .filter((d): d is string => !!d)
    .sort()
    .pop();
}
