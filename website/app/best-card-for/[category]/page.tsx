import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCards, formatFee, TYPE_LABEL } from "@/lib/cards";
import { BEST_CARD_CATEGORIES, getBestCategory, rankCardsForCategory } from "@/lib/best-cards";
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
  const title = `Best Credit Cards for ${cat.label} (${YEAR})`;
  const description = `Top Indian credit cards for ${cat.blurb} ranked by verified effective reward rate and annual fee (${YEAR}).`;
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
  const ranked = rankCardsForCategory(cards, cat.category, 8);

  if (ranked.length === 0) notFound();

  const top = ranked[0];
  const freeCard = ranked.find((r) => !r.card.annualFee || r.card.annualFee === 0);

  const faqs: { q: string; a: string }[] = [
    {
      q: `Which is the best credit card for ${cat.label}?`,
      a: `${top.card.name} (${top.card.bank}) currently leads for ${cat.label} with up to ${top.rate}% effective reward rate and ${formatFee(top.card)} annual fee.`,
    },
    {
      q: cat.category === "lifetime_free"
        ? `Which lifetime-free credit card gives the highest rewards?`
        : `Is there any lifetime-free credit card for ${cat.label}?`,
      a: freeCard
        ? `Yes — ${freeCard.card.name} (${freeCard.card.bank}) is lifetime-free (₹0 annual fee) and earns ${cat.category === "lifetime_free" ? `up to ${freeCard.rate}% reward` : `${freeCard.rate}% on ${cat.label}`}.`
        : `Most top cards in this list carry an annual fee, though several offer spend-based fee waivers. Check each card's detail page for exact waiver milestones.`,
    },
    {
      q: `How does CardWiz rank ${cat.label} credit cards?`,
      a: `We filter cards with verified reward rules for ${cat.label} and rank them by effective ₹ reward rate (ties broken by lowest annual fee), cross-checked against official issuer terms.`,
    },
  ];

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

      {/* Breadcrumb */}
      <nav className="text-xs text-muted">
        <Link href="/" className="hover:text-subtle">Home</Link> ·{" "}
        <Link href="/cards" className="hover:text-subtle">Cards</Link> ·{" "}
        <span className="text-subtle">Best for {cat.label}</span>
      </nav>

      <h1 className="mt-4 text-3xl font-black sm:text-4xl">
        Best Credit Cards for {cat.label} ({YEAR})
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-subtle">
        Top {ranked.length} cards for {cat.blurb} ranked by effective reward rate, alongside annual fees and reward types verified from official terms.
      </p>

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
                    {cat.category === "lifetime_free" ? "top reward" : `on ${cat.label.toLowerCase()}`}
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

      {/* CTA */}
      <div className="mt-10 grid gap-3 sm:grid-cols-2">
        <Link
          href="/ai"
          className="rounded-2xl border border-accent bg-surface2 p-5 transition-colors hover:bg-surface"
        >
          <div className="text-2xl">🤖</div>
          <div className="mt-2 font-bold">Unsure? Ask CardWiz AI</div>
          <p className="mt-1 text-xs text-subtle">
            Share your exact spending mix and get the top card recommendation for {cat.label}.
          </p>
        </Link>
        <Link
          href="/find-my-card"
          className="rounded-2xl border border-border bg-surface2 p-5 transition-colors hover:border-accent"
        >
          <div className="text-2xl">🎯</div>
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
