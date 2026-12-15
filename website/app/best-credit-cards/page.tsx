import type { Metadata } from "next";
import Link from "next/link";
import PartnerOffers from "@/components/PartnerOffers";
import { getCards, formatFee } from "@/lib/cards";
import {
  BEST_CARD_CATEGORIES,
  HUB_CATEGORY_SLUGS,
  getBestCategory,
  rankCardsForCategory,
  latestVerified,
  TYPICAL_MONTHLY_SPEND,
  MAIN_LIST_MAX_FEE,
  type RankedCard,
} from "@/lib/best-cards";

/*
 * /best-credit-cards — hub for "best credit card in india" (about 33,100 searches
 * a month in India, Semrush 14 Dec 2026). One pick per spend, computed from the
 * same ranking the /best-card-for pages use (₹ earned after monthly caps), so
 * the hub and the category pages never disagree.
 */

const YEAR = 2026;
const TITLE = `Best Credit Cards in India (${YEAR}): Top Pick for Every Spend`;
const DESCRIPTION = `The best credit card in India depends on where you spend. One pick each for online shopping, Amazon, Flipkart, Swiggy and Zomato, groceries, fuel, travel, bills and UPI, ranked by ₹ earned after monthly caps, plus the best lifetime-free cards.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/best-credit-cards" },
  openGraph: { title: `${TITLE} · CardWiz`, description: DESCRIPTION, url: "/best-credit-cards" },
};

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export default async function BestCreditCardsIndia() {
  const cards = await getCards();
  const spendLabel = inr(TYPICAL_MONTHLY_SPEND);

  const picks = HUB_CATEGORY_SLUGS.map((slug) => {
    const cat = getBestCategory(slug)!;
    const top: RankedCard | undefined = rankCardsForCategory(cards, cat.category, 1, { maxFee: MAIN_LIST_MAX_FEE })[0];
    return { cat, top };
  }).filter((p): p is { cat: NonNullable<typeof p.cat>; top: RankedCard } => !!p.cat && !!p.top);

  const ltf = rankCardsForCategory(cards, "lifetime_free", 5);
  const verified = latestVerified([...picks.map((p) => p.top.card), ...ltf.map((r) => r.card)]);

  // The card that wins the most spend categories, if one clearly does.
  const wins = new Map<string, { name: string; bank: string; count: number }>();
  for (const p of picks) {
    const w = wins.get(p.top.card.id) ?? { name: p.top.card.name, bank: p.top.card.bank, count: 0 };
    w.count += 1;
    wins.set(p.top.card.id, w);
  }
  const mostWins = [...wins.values()].sort((a, b) => b.count - a.count)[0];
  const online = picks.find((p) => p.cat.slug === "online-shopping");
  const bestLtf = ltf[0];

  const answer = picks.length
    ? `There is no single best credit card in India: the right one depends on where you spend most. ${
        online ? `For online shopping, ${online.top.card.name} pays the most after caps (${online.top.rate}%, about ${inr(online.top.monthlyEarn)} on ${spendLabel} a month). ` : ""
      }${bestLtf ? `If you want no annual fee, look at ${bestLtf.card.name} and the other lifetime-free cards below. ` : ""}${
        mostWins && mostWins.count > 1 ? `${mostWins.name} tops the most categories (${mostWins.count} of ${picks.length}).` : ""
      }`
    : "There is no single best credit card in India: the right one depends on where you spend most. Pick your biggest spend below to see the cards ranked by what they really pay after monthly caps.";

  const faqs: { q: string; a: string }[] = [
    {
      q: "Which is the best credit card in India?",
      a: `It depends on where you spend. ${
        picks.length
          ? picks
              .slice(0, 5)
              .map((p) => `${p.cat.label}: ${p.top.card.name}`)
              .join("; ") + "."
          : ""
      } Most people get the most from two cards: one for their biggest online spend and one lifetime-free card for everything else.`,
    },
    {
      q: "Which is the best lifetime-free credit card in India?",
      a: bestLtf
        ? `${bestLtf.card.name} (${bestLtf.card.bank}) has the highest top rate among lifetime-free cards in our data, ${bestLtf.rate}%${bestLtf.rawRate ? ` (${bestLtf.rawRate})` : ""}. Others with ₹0 annual fee: ${ltf
            .slice(1, 4)
            .map((r) => r.card.name)
            .join(", ")}.`
        : "See the lifetime-free list for cards with ₹0 annual fee, ranked by reward rate.",
    },
    {
      q: "Why rank cards by ₹ earned instead of reward rate?",
      a: `Many Indian cards advertise a high rate but cap the reward each month. An 8% card capped at ₹200 pays less than an uncapped 5% card once you spend more than ₹4,000. CardWiz ranks by what each card pays on ${spendLabel} of monthly spend after its cap.`,
    },
    {
      q: "Should I pay an annual fee for a credit card?",
      a: "Only if the extra rewards beat the fee. Many fee cards waive it after a yearly spend target; each card page shows the fee and the waiver spend. If you spend less than about ₹2 lakh a year, a lifetime-free card is often enough.",
    },
    {
      q: "Which credit card should I use at checkout?",
      a: "The one whose rule covers that merchant and still has room under its monthly cap. The free CardWiz Chrome extension shows this on Amazon, Flipkart, Myntra and other Indian sites as you pay, and the free Portfolio Audit compares the cards you already have.",
    },
  ];

  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  const itemListLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: TITLE,
    numberOfItems: picks.length,
    itemListElement: picks.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: `Best credit card for ${p.cat.label}: ${p.top.card.name}`,
      url: `https://cardwiz.in/best-card-for/${p.cat.slug}`,
    })),
  };
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://cardwiz.in/" },
      { "@type": "ListItem", position: 2, name: "Best credit cards in India", item: "https://cardwiz.in/best-credit-cards" },
    ],
  };

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />

      <nav className="text-xs text-muted">
        <Link href="/" className="hover:text-subtle">Home</Link> ·{" "}
        <span className="text-subtle">Best credit cards in India</span>
      </nav>

      <h1 className="mt-4 text-3xl font-black sm:text-4xl">Best Credit Cards in India ({YEAR})</h1>
      <p className="mt-3 max-w-2xl text-base leading-relaxed">{answer}</p>
      <p className="mt-2 max-w-2xl text-xs text-muted">
        Picks are ranked by ₹ earned on {spendLabel} a month after each card&apos;s monthly cap, among cards with an annual fee up
        to {inr(MAIN_LIST_MAX_FEE)}, from {cards.length || "our"} Indian cards{verified ? `, rules last verified ${verified}` : ""}. Not financial advice; confirm terms with the issuer.
      </p>

      <PartnerOffers placement="best_credit_cards" className="mt-6" />

      {picks.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xl font-extrabold">Best credit card for each kind of spend</h2>
          <div className="mt-4 overflow-x-auto rounded-2xl border border-border">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-surface2 text-xs text-muted">
                <tr>
                  <th className="px-3 py-2 font-semibold">Spend</th>
                  <th className="px-3 py-2 font-semibold">Best card</th>
                  <th className="px-3 py-2 font-semibold">Rate</th>
                  <th className="px-3 py-2 font-semibold">On {spendLabel}/mo</th>
                  <th className="px-3 py-2 font-semibold">Annual fee</th>
                </tr>
              </thead>
              <tbody>
                {picks.map((p) => (
                  <tr key={p.cat.slug} className="border-t border-border">
                    <td className="px-3 py-2">
                      <Link href={`/best-card-for/${p.cat.slug}`} className="font-semibold hover:text-accent">
                        {p.cat.label}
                      </Link>
                    </td>
                    <td className="px-3 py-2">
                      <Link href={`/cards/${p.top.card.id}`} className="hover:text-accent">
                        {p.top.card.name}
                      </Link>
                    </td>
                    <td className="px-3 py-2">{p.top.rate}%</td>
                    <td className="px-3 py-2 font-bold text-green">{inr(p.top.monthlyEarn)}</td>
                    <td className="px-3 py-2">{formatFee(p.top.card)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {ltf.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xl font-extrabold">Best lifetime-free credit cards</h2>
          <p className="mt-2 text-sm text-subtle">No annual fee, ranked by highest reward rate.</p>
          <ol className="mt-4 space-y-2">
            {ltf.map((r, i) => (
              <li key={r.card.id} className="flex items-center gap-3 rounded-2xl border border-border bg-surface2 p-3">
                <span className="w-6 text-center text-sm font-black text-accent">{i + 1}</span>
                <Link href={`/cards/${r.card.id}`} className="flex-1 font-semibold hover:text-accent">
                  {r.card.name}
                  <span className="ml-2 text-xs font-normal text-muted">{r.card.bank}</span>
                </Link>
                <span className="text-right text-sm font-black text-green">
                  up to {r.rate}%
                  {r.rawRate && <span className="block text-[10px] font-normal text-muted">{r.rawRate}</span>}
                </span>
              </li>
            ))}
          </ol>
          <Link href="/best-card-for/lifetime-free" className="mt-3 inline-block text-sm text-accent hover:underline">
            See all lifetime-free cards →
          </Link>
        </section>
      )}

      <section className="mt-10 grid gap-3 sm:grid-cols-2">
        <Link href="/audit" className="rounded-2xl border border-accent bg-surface2 p-5 transition-colors hover:bg-surface">
          <div className="font-bold">Already have cards? Run the free audit</div>
          <p className="mt-1 text-xs text-subtle">See how much your current cards leave on the table each year, and which one card would fix it.</p>
        </Link>
        <Link href="/find-my-card" className="rounded-2xl border border-border bg-surface2 p-5 transition-colors hover:border-accent">
          <div className="font-bold">New to credit cards? Take the 8-question quiz</div>
          <p className="mt-1 text-xs text-subtle">Answers stay in your browser.</p>
        </Link>
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-extrabold">Frequently Asked Questions</h2>
        <div className="mt-4 space-y-3">
          {faqs.map((f) => (
            <div key={f.q} className="rounded-2xl border border-border bg-surface2 p-5">
              <h3 className="font-bold">{f.q}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-subtle">{f.a}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="text-lg font-extrabold">Every category</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {BEST_CARD_CATEGORIES.map((c) => (
            <Link
              key={c.slug}
              href={`/best-card-for/${c.slug}`}
              className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs text-subtle transition-colors hover:border-accent hover:text-fg"
            >
              Best for {c.label}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
