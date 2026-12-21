import IconTile from "@/components/IconTile";
import { Bot, Target } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import PartnerOffers from "@/components/PartnerOffers";
import { notFound } from "next/navigation";
import { getCards, formatFee, TYPE_LABEL } from "@/lib/cards";
import {
  BEST_CARD_CATEGORIES,
  getBestCategory,
  rankCardsForCategory,
  bestHeadline,
  latestVerified,
  TYPICAL_MONTHLY_SPEND,
  MAIN_LIST_MAX_FEE,
  FLAT_LIST_CATEGORIES,
} from "@/lib/best-cards";
import { cardApplyUrl } from "@/lib/affiliate";
import TrackedLink from "@/components/TrackedLink";

const YEAR = 2026;

export function generateStaticParams() {
  return BEST_CARD_CATEGORIES.map((c) => ({ category: c.slug }));
}

export async function generateMetadata(props: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await props.params;
  const cat = getBestCategory(category);
  if (!cat) return { title: "Not found" };
  const title = bestHeadline(cat, YEAR);
  const description =
    cat.category === "lifetime_free"
      ? `The best lifetime-free (₹0 annual fee) credit cards in India for ${YEAR}, ranked by reward rate, with each card's rule and fee.`
      : cat.category === "rupay"
      ? `The best RuPay credit cards in India for ${YEAR}, ranked by reward rate. RuPay credit cards also work on UPI, so you can pay by scanning any merchant QR code.`
      : `Which credit card pays most on ${cat.blurb} in ${YEAR}: Indian cards ranked by ₹ earned at ₹${TYPICAL_MONTHLY_SPEND.toLocaleString("en-IN")} a month after monthly caps, with rates and annual fees.`;
  return {
    title,
    description,
    alternates: { canonical: `/best-card-for/${cat.slug}` },
    openGraph: { title: `${title} · CardWiz`, description, url: `/best-card-for/${cat.slug}` },
  };
}

export default async function BestCardForCategory(props: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await props.params;
  const cat = getBestCategory(category);
  if (!cat) notFound();

  const cards = await getCards();
  const ranked = rankCardsForCategory(cards, cat.category, 8, { maxFee: MAIN_LIST_MAX_FEE });
  const flat = FLAT_LIST_CATEGORIES.includes(cat.category);
  const premium =
    flat ? [] : rankCardsForCategory(cards, cat.category, 3, { minFee: MAIN_LIST_MAX_FEE });

  if (ranked.length === 0) notFound();

  const top = ranked[0];
  const isLtf = cat.category === "lifetime_free";
  const isRupay = cat.category === "rupay";
  const freeCard = ranked.find((r) => !r.card.annualFee || r.card.annualFee === 0);
  const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
  const spendLabel = inr(TYPICAL_MONTHLY_SPEND);
  const verified = latestVerified(ranked.map((r) => r.card));
  const capText = (cap: number | null) => (cap != null && cap > 0 ? `capped at ${inr(cap)} a month` : "no monthly cap listed");
  // The card with the highest headline rate, when it isn't the one that earns most after caps.
  const highestRate = [...ranked].sort((a, b) => b.rate - a.rate)[0];
  const capTrap = !flat && highestRate.card.id !== top.card.id && highestRate.monthlyEarn < top.monthlyEarn ? highestRate : null;

  // Answer-first intro (AEO): the pick, its number and its catch, in the first 60 words.
  const answer = isRupay
    ? `${top.card.name} (${top.card.bank}) has the highest top rate of the RuPay credit cards in our list: ${top.rate}%${top.rawRate ? ` (${top.rawRate})` : ""}, annual fee ${formatFee(top.card)}. Every card below runs on RuPay, so you can link it to a UPI app and pay at any merchant QR code.${
        freeCard && freeCard.card.id !== top.card.id ? ` Best lifetime-free RuPay pick: ${freeCard.card.name}, up to ${freeCard.rate}%.` : ""
      }`
    : isLtf
    ? `${top.card.name} (${top.card.bank}) has the highest top rate of any lifetime-free credit card in our list: ${top.rate}%${top.rawRate ? ` (${top.rawRate})` : ""}, with no annual fee. All ${ranked.length} cards below charge ₹0 a year; check each card's rule, because the top rate usually applies to one or two categories only.`
    : `${top.card.name} (${top.card.bank}) earns the most on ${cat.label}: ${top.rate}% back${top.rawRate ? ` (${top.rawRate})` : ""}, ${capText(top.capValue)}, so about ${inr(top.monthlyEarn)} on ${spendLabel} of monthly spend. Annual fee: ${formatFee(top.card)}.${
        freeCard && freeCard.card.id !== top.card.id
          ? ` Best lifetime-free pick: ${freeCard.card.name}, ${freeCard.rate}%.`
          : ""
      }`;

  const faqs: { q: string; a: string }[] = [
    {
      q: isRupay
        ? `Which is the best RuPay credit card in India?`
        : isLtf ? `Which is the best lifetime-free credit card in India?` : `Which is the best credit card for ${cat.label}?`,
      a: isRupay
        ? `${top.card.name} (${top.card.bank}) has the highest top rate among RuPay credit cards in our list, ${top.rate}%${top.rawRate ? ` (${top.rawRate})` : ""}. Annual fee: ${formatFee(top.card)}. The top rate usually applies to one or two categories, so check the card's page for the rest.`
        : isLtf
        ? `${top.card.name} (${top.card.bank}) has the highest top rate among lifetime-free cards, ${top.rate}%${top.rawRate ? ` (${top.rawRate})` : ""}, with no annual fee. For everyday spends, compare the base rate on each card's page.`
        : `${top.card.name} (${top.card.bank}) pays the most on ${cat.label} after monthly caps: ${top.rate}% with ${capText(top.capValue)}, about ${inr(top.monthlyEarn)} on ${spendLabel} a month. Annual fee: ${formatFee(top.card)}.`,
    },
    {
      q: isRupay
        ? `Is there a lifetime-free RuPay credit card?`
        : isLtf
        ? `Which lifetime-free credit card gives the highest rewards?`
        : `Is there any lifetime-free credit card for ${cat.label}?`,
      a: freeCard
        ? `Yes — ${freeCard.card.name} (${freeCard.card.bank}) is lifetime-free (₹0 annual fee) and earns ${flat ? `up to ${freeCard.rate}% reward` : `${freeCard.rate}% on ${cat.label}`}.`
        : `Most top cards in this list carry an annual fee, though several offer spend-based fee waivers. Check each card's detail page for exact waiver milestones.`,
    },
    ...(capTrap
      ? [
          {
            q: `Why isn't ${capTrap.card.name} first if its rate is higher?`,
            a: `${capTrap.card.name} shows ${capTrap.rate}%, but the reward is ${capText(capTrap.capValue)}, so at ${spendLabel} a month it pays about ${inr(capTrap.monthlyEarn)}, against ${inr(top.monthlyEarn)} from ${top.card.name}.${
              top.capValue == null || top.capValue === 0
                ? ` Below about ${inr(Math.round(((capTrap.capValue ?? 0) * 100) / top.rate))} a month, the higher rate wins.`
                : ""
            }`,
          },
        ]
      : []),
    ...(isRupay
      ? [
          {
            q: `Can I use a RuPay credit card on UPI?`,
            a: `Yes. RuPay credit cards can be linked to UPI apps such as Google Pay, PhonePe and Paytm, and used to pay merchants by scanning their QR code. Paying another person (person-to-person transfers) with a credit card on UPI isn't allowed, and some cards give lower or no rewards on UPI spends, so check the card's own rules.`,
          },
        ]
      : []),
    {
      q: `How does CardWiz rank ${cat.label} credit cards?`,
      a: isRupay
        ? `We list credit cards that run on the RuPay network (including dual-network cards with a RuPay variant) and rank them by their highest effective reward rate, from each card's terms as last verified${verified ? ` (latest check ${verified})` : ""}.`
        : isLtf
        ? `We list credit cards with a ₹0 annual fee and rank them by their highest effective reward rate, from each card's terms as last verified${verified ? ` (latest check ${verified})` : ""}.`
        : `We take credit cards that have a specific reward rule for ${cat.label}, work out what each pays on ${spendLabel} a month after its monthly cap, and rank by that ₹ figure (then by rate and lower fee). Rules are from issuer terms${verified ? `, latest check ${verified}` : ""}.`,
    },
  ];

  const itemListLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: flat ? bestHeadline(cat, YEAR) : `Best Credit Cards for ${cat.label} (${YEAR})`,
    itemListOrder: "https://schema.org/ItemListOrderDescending",
    numberOfItems: ranked.length,
    itemListElement: ranked.map((r, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: r.card.name,
      url: `https://cardwiz.in/cards/${r.card.id}`,
    })),
  };

  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://cardwiz.in/" },
      { "@type": "ListItem", position: 2, name: "Cards", item: "https://cardwiz.in/cards" },
      {
        "@type": "ListItem",
        position: 3,
        name: `Best for ${cat.label}`,
        item: `https://cardwiz.in/best-card-for/${cat.slug}`,
      },
    ],
  };

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListLd) }} />

      {/* Breadcrumb */}
      <nav className="text-xs text-muted">
        <Link href="/" className="hover:text-subtle">Home</Link> ·{" "}
        <Link href="/cards" className="hover:text-subtle">Cards</Link> ·{" "}
        <span className="text-subtle">Best for {cat.label}</span>
      </nav>

      <h1 className="mt-4 text-3xl font-black sm:text-4xl">
        {bestHeadline(cat, YEAR)}
      </h1>
      <p className="mt-3 max-w-2xl text-base leading-relaxed">{answer}</p>
      <p className="mt-2 max-w-2xl text-xs text-muted">
        {isRupay
          ? `Top ${ranked.length} RuPay credit cards, ranked by highest reward rate.`
          : isLtf
          ? `Top ${ranked.length} lifetime-free credit cards, ranked by highest reward rate.`
          : `Top ${ranked.length} credit cards for ${cat.blurb} with an annual fee up to ${inr(MAIN_LIST_MAX_FEE)}, ranked by ₹ earned on ${spendLabel} a month after monthly caps.`}
        {verified ? ` Rules last verified ${verified}.` : ""}{" "}
        <Link href="/best-credit-cards" className="underline hover:text-subtle">All best-card picks</Link>
      </p>

      <PartnerOffers placement={`best_for_${cat.slug}`} className="mt-6" />

      {/* Ranked list */}
      <ol className="mt-8 space-y-3">
        {ranked.map((r, i) => {
          const applyUrl = cardApplyUrl(r.card.bank, r.card.id);
          return (
            <li
              key={r.card.id}
              className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface2 p-4 transition-colors hover:border-accent sm:flex-nowrap"
            >
              <Link href={`/cards/${r.card.id}`} className="flex min-w-0 flex-1 items-center gap-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-accent text-sm font-black text-accent">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-bold">{r.card.name}</div>
                  <div className="text-xs text-muted">
                    {r.card.bank} · {TYPE_LABEL[r.card.type]} · {formatFee(r.card)}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-lg font-black text-green">{r.rate}%</div>
                  <div className="text-[10px] text-muted">
                    {flat ? "top reward" : `≈ ${inr(r.monthlyEarn)}/mo on ${spendLabel}`}
                  </div>
                </div>
              </Link>
              {applyUrl && (
                <TrackedLink
                  href={applyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  event="affiliate_outbound_click"
                  data={{ partner: "inrdeals", placement: `best_${cat.slug}`, cardId: r.card.id }}
                  className="shrink-0 rounded-xl bg-accent px-3.5 py-2 text-xs font-bold text-onaccent transition-colors hover:bg-blue"
                >
                  Apply ↗
                </TrackedLink>
              )}
            </li>
          );
        })}
      </ol>
      {premium.length > 0 && (
        <p className="mt-3 text-xs text-muted">
          Premium cards (annual fee over {inr(MAIN_LIST_MAX_FEE)}, often invite-only):{" "}
          {premium.map((r, i) => (
            <span key={r.card.id}>
              {i > 0 && ", "}
              <Link href={`/cards/${r.card.id}`} className="underline hover:text-subtle">
                {r.card.name}
              </Link>{" "}
              ({r.rate}%, {formatFee(r.card)})
            </span>
          ))}
          .
        </p>
      )}

      {/* Cap math (AEO/GEO: the numbers behind the ranking, in a plain table) */}
      {!flat && (
        <section className="mt-10">
          <h2 className="text-xl font-extrabold">Cap math: what each card really pays on {cat.label}</h2>
          <p className="mt-2 text-sm text-subtle">
            Reward on {spendLabel} of {cat.label} spend in a month, after the card&apos;s monthly cap. Points and miles are
            valued at the ₹ rate in our card data.
          </p>
          <div className="mt-4 overflow-x-auto rounded-2xl border border-border">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-surface2 text-xs text-muted">
                <tr>
                  <th className="px-3 py-2 font-semibold">Card</th>
                  <th className="px-3 py-2 font-semibold">Rate</th>
                  <th className="px-3 py-2 font-semibold">Monthly cap</th>
                  <th className="px-3 py-2 font-semibold">On {spendLabel}/mo</th>
                  <th className="px-3 py-2 font-semibold">Annual fee</th>
                </tr>
              </thead>
              <tbody>
                {ranked.map((r) => (
                  <tr key={r.card.id} className="border-t border-border">
                    <td className="px-3 py-2">
                      <Link href={`/cards/${r.card.id}`} className="font-semibold hover:text-accent">
                        {r.card.name}
                      </Link>
                      {r.rawRate && <div className="text-[11px] text-muted">{r.rawRate}</div>}
                    </td>
                    <td className="px-3 py-2">{r.rate}%</td>
                    <td className="px-3 py-2">{r.capValue != null && r.capValue > 0 ? inr(r.capValue) : "None listed"}</td>
                    <td className="px-3 py-2 font-bold text-green">{inr(r.monthlyEarn)}</td>
                    <td className="px-3 py-2">{formatFee(r.card)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-muted">
            Rates and caps change; confirm on the issuer&apos;s site before you apply. Not financial advice.
          </p>
        </section>
      )}

      {/* CTA */}
      <div className="mt-10 grid gap-3 sm:grid-cols-2">
        <Link
          href="/ai"
          className="rounded-2xl border border-accent bg-surface2 p-5 transition-colors hover:bg-surface"
        >
          <IconTile icon={Bot} size="sm" className="" />
          <div className="mt-2 font-bold">Unsure? Ask CardWiz AI</div>
          <p className="mt-1 text-xs text-subtle">
            Share your exact spending mix and get the top card recommendation for {cat.label}.
          </p>
        </Link>
        <Link
          href="/find-my-card"
          className="rounded-2xl border border-border bg-surface2 p-5 transition-colors hover:border-accent"
        >
          <IconTile icon={Target} size="sm" className="" />
          <div className="mt-2 font-bold">Best Card Finder</div>
          <p className="mt-1 text-xs text-subtle">Answer 8 quick questions to find your ideal card.</p>
        </Link>
      </div>

      {/* FAQ */}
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

      {/* Other categories — internal links */}
      <section className="mt-12">
        <h2 className="text-lg font-extrabold">Other Categories</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {BEST_CARD_CATEGORIES.filter((c) => c.slug !== cat.slug).map((c) => (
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
