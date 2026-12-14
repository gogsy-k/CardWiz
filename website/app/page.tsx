import type { Metadata } from "next";
import { getCards, type Card } from "@/lib/cards";
import { getPosts } from "@/lib/posts";
import HomeContent from "@/components/HomeContent";
import ShopAndEarn from "@/components/ShopAndEarn";
import JsonLd from "@/components/JsonLd";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

// Cards shown in the homepage calculator before the full catalog loads in the browser.
const CALC_CARD_IDS = [
  "amazon-pay-icici",
  "flipkart-axis",
  "hdfc-millennia",
  "sbi-cashback",
  "hdfc-swiggy",
  "axis-airtel",
  "sbi-bpcl-octane",
  "icici-hpcl-super-saver",
  "sbi-irctc-platinum",
  "amex-smartearn",
  "axis-ace",
  "onecard",
  "tataneu-infinity-hdfc",
  "sbi-simplyclick",
];

export default async function Home() {
  const [cards, posts] = await Promise.all([getCards(), getPosts()]);
  const total = cards.length || 195;
  const credit = cards.filter((c) => c.cardType === "credit").length || 138;
  const banks = new Set(cards.map((c) => c.bank)).size || 50;

  // Curated calculator cards — defensive: drop missing ids, warn in dev.
  const byId = new Map(cards.map((c) => [c.id, c]));
  const calcCards = CALC_CARD_IDS.map((id) => {
    const c = byId.get(id);
    if (!c && process.env.NODE_ENV !== "production") {
      console.warn(`[SavingsCalculator] curated card id not found in catalog: ${id}`);
    }
    return c;
  }).filter((c): c is Card => Boolean(c));

  const homeFaqs = [
    {
      q: "Does CardWiz ask for my card number, CVV, or bank login?",
      a: "Never. You select cards by name or pick categories in the free audit and quiz — zero card numbers, CVVs, OTPs, or net-banking credentials are ever requested.",
    },
    {
      q: "How many Indian credit and debit cards does CardWiz compare?",
      a: `CardWiz currently tracks ${total}+ Indian credit and debit cards across ${banks}+ banks including HDFC, SBI, ICICI, Axis, Amex, IDFC, Kotak, and RuPay UPI cards.`,
    },
    {
      q: "Can I check 2026 airport lounge spend criteria and missed cashback for free?",
      a: "Yes. Our 2026 Airport Lounge Spend Checker, Portfolio Cashback Audit, Reward Points to ₹ Calculator, and 2-minute Card Finder Quiz are all 100% free with no sign-in required.",
    },
    {
      q: "How is CardWiz different from generic blog lists?",
      a: "CardWiz computes net effective ₹ return after reward caps, exclusions, and point transfer values (such as SmartBuy and EDGE Miles) rather than quoting headline point multipliers.",
    },
  ];

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: homeFaqs.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }}
      />
      <HomeContent
        total={total}
        credit={credit}
        banks={banks}
        posts={posts.slice(0, 15)}
        calcCards={calcCards}
      />
      <ShopAndEarn />
    </>
  );
}
