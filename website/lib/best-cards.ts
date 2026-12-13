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

export type RankedCard = { card: Card; rate: number };

/** Cards jinke paas is category ka explicit reward rule hai, rate-desc se ranked. */
export function rankCardsForCategory(cards: Card[], category: string, limit = 8): RankedCard[] {
  if (category === "lifetime_free") {
    return cards
      .filter((c) => (c.annualFee ?? 0) === 0)
      .map((c) => ({ card: c, rate: topRate(c) }))
      .filter((x) => x.rate > 0)
      .sort((a, b) => b.rate - a.rate || (b.card.baseRate ?? 0) - (a.card.baseRate ?? 0))
      .slice(0, limit);
  }
  return cards
    .map((c) => {
      const rule = (c.rules ?? []).find((r) => r.categories?.includes(category));
      return rule ? { card: c, rate: rule.effectiveRate } : null;
    })
    .filter((x): x is RankedCard => x !== null && x.rate > 0)
    .sort((a, b) => b.rate - a.rate || (a.card.annualFee ?? 0) - (b.card.annualFee ?? 0))
    .slice(0, limit);
}
