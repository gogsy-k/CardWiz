import type { Metadata } from "next";
import Link from "next/link";
import ApplyLink from "@/components/ApplyLink";
import { notFound } from "next/navigation";
import {
  getCards,
  getCard,
  topRate,
  formatFee,
  TYPE_LABEL,
  cardCategories,
  prettyCategory,
  type Card,
} from "@/lib/cards";
import { COMPARE_PAIRS, pairToSlug, parsePair } from "@/lib/compare";

const YEAR = 2026;

export function generateStaticParams() {
  return COMPARE_PAIRS.map(([a, b]) => ({ pair: pairToSlug(a, b) }));
}

function shortCardName(name: string): string {
  return name.replace(/\s+(Credit|Debit)\s+Card$/i, "").replace(/\s+Card$/i, "");
}

export async function generateMetadata(props: {
  params: Promise<{ pair: string }>;
}): Promise<Metadata> {
  const { pair } = await props.params;
  const ids = parsePair(pair);
  if (!ids) return { title: "Not found" };
  const [a, b] = await Promise.all([getCard(ids[0]), getCard(ids[1])]);
  if (!a || !b) return { title: "Not found" };
  const shortTitle = `${shortCardName(a.name)} vs ${shortCardName(b.name)} (${YEAR})`;
  const title = shortTitle.length <= 50 ? shortTitle : `${shortCardName(a.name)} vs ${shortCardName(b.name)}`;
  const description = `Side-by-side comparison of ${a.name} vs ${b.name} — reward rate, annual fee, fee waiver, and bonus categories for ${YEAR}.`;
  return {
    title,
    description,
    alternates: { canonical: `/compare/${pair}` },
    openGraph: { title: `${title} · CardWiz`, description, url: `/compare/${pair}` },
  };
}

function Cell({ a, b, winner }: { a: string; b: string; winner?: "a" | "b" | "tie" }) {
  return (
    <>
      <td className={`px-2.5 sm:px-4 py-3 text-xs sm:text-sm tabular-nums ${winner === "a" ? "font-bold text-green" : "text-subtle"}`}>{a}</td>
      <td className={`px-2.5 sm:px-4 py-3 text-xs sm:text-sm tabular-nums ${winner === "b" ? "font-bold text-green" : "text-subtle"}`}>{b}</td>
    </>
  );
}

export default async function ComparePage(props: { params: Promise<{ pair: string }> }) {
  const { pair } = await props.params;
  const ids = parsePair(pair);
  if (!ids) notFound();

  const [a, b] = await Promise.all([getCard(ids[0]), getCard(ids[1])]);
  if (!a || !b || a.id === b.id) notFound();

  const rateA = topRate(a), rateB = topRate(b);
  const feeA = a.annualFee ?? 0, feeB = b.annualFee ?? 0;
  const catsA = cardCategories(a), catsB = cardCategories(b);

  const rateWin = rateA === rateB ? "tie" : rateA > rateB ? "a" : "b";
  // Lower fee is better.
  const feeWin = feeA === feeB ? "tie" : feeA < feeB ? "a" : "b";

  const rows: { label: string; a: string; b: string; winner?: "a" | "b" | "tie" }[] = [
    { label: "Top reward rate", a: `${rateA}%`, b: `${rateB}%`, winner: rateWin },
    { label: "Annual fee", a: formatFee(a), b: formatFee(b), winner: feeWin },
    {
      label: "Fee waiver spend",
      a: a.feeWaiverSpend ? `₹${a.feeWaiverSpend.toLocaleString("en-IN")}/yr` : "—",
      b: b.feeWaiverSpend ? `₹${b.feeWaiverSpend.toLocaleString("en-IN")}/yr` : "—",
    },
    { label: "Reward type", a: TYPE_LABEL[a.type], b: TYPE_LABEL[b.type] },
    { label: "Network", a: a.network, b: b.network },
    { label: "Base rate", a: `${a.baseRate}%`, b: `${b.baseRate}%` },
    {
      label: "Bonus categories",
      a: catsA.length ? `${catsA.length}` : "—",
      b: catsB.length ? `${catsB.length}` : "—",
    },
    {
      label: "Fuel surcharge waiver",
      a: a.fuelSurchargeWaiver ? "✅ Yes" : "—",
      b: b.fuelSurchargeWaiver ? "✅ Yes" : "—",
    },
  ];

  // Verdict
  const verdict =
    rateWin === "tie"
      ? `Both cards offer the same top reward rate (${rateA}%). Choose based on annual fee, fee waiver spend, and your main spending categories.`
      : `${(rateWin === "a" ? a : b).name} offers the higher top reward (${Math.max(rateA, rateB)}%), while ${(feeWin === "a" ? a : b).name} has the lower annual fee. Pick whichever matches your highest monthly spend.`;

  const faqs = [
    {
      q: `${a.name} vs ${b.name} — which is better?`,
      a: verdict,
    },
    {
      q: `What are the annual fees of ${a.name} and ${b.name}?`,
      a: `${a.name} has an annual fee of ${formatFee(a)}, while ${b.name} charges ${formatFee(b)}.`,
    },
    {
      q: `Which card earns higher rewards?`,
      a:
        rateWin === "tie"
          ? `Both cards tie with a top reward rate of ${rateA}%.`
          : `${(rateWin === "a" ? a : b).name} leads with a ${Math.max(rateA, rateB)}% top reward rate compared to ${Math.min(rateA, rateB)}% on ${(rateWin === "a" ? b : a).name}.`,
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
        name: `${a.name} vs ${b.name}`,
        item: `https://cardwiz.in/compare/${pair}`,
      },
    ],
  };

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />

      <nav className="text-xs text-muted">
        <Link href="/" className="hover:text-subtle">Home</Link> ·{" "}
        <Link href="/cards" className="hover:text-subtle">Cards</Link> ·{" "}
        <span className="text-subtle">{a.name} vs {b.name}</span>
      </nav>

      <h1 className="mt-4 text-2xl font-black sm:text-3xl">
        {a.name} <span className="text-muted">vs</span> {b.name}
      </h1>
      <p className="mt-2 text-sm text-subtle">{a.bank} vs {b.bank} · {YEAR} comparison</p>

      {/* Comparison table */}
      <div className="mt-8 overflow-x-auto rounded-2xl border border-border">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-border bg-surface2">
              <th className="px-2.5 sm:px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-muted"> </th>
              <th className="px-2.5 sm:px-4 py-3 text-left text-xs sm:text-sm font-black">{a.name}</th>
              <th className="px-2.5 sm:px-4 py-3 text-left text-xs sm:text-sm font-black">{b.name}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.label} className={i % 2 ? "bg-surface2/40" : ""}>
                <td className="px-2.5 sm:px-4 py-3 text-[11px] sm:text-xs font-semibold text-muted">{r.label}</td>
                <Cell a={r.a} b={r.b} winner={r.winner} />
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Verdict */}
      <div className="mt-6 rounded-2xl border border-accent bg-surface2 p-5">
        <h2 className="font-extrabold">Verdict</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-subtle">{verdict}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href={`/cards/${a.id}`} className="rounded-lg border border-border px-4 py-2 text-sm font-bold text-accent hover:border-accent">
            {a.name} detail →
          </Link>
          <Link href={`/cards/${b.id}`} className="rounded-lg border border-border px-4 py-2 text-sm font-bold text-accent hover:border-accent">
            {b.name} detail →
          </Link>
          {[a, b].map((c) => (
            <ApplyLink
              key={c.id}
              bank={c.bank}
              cardId={c.id}
              placement="compare_pair"
              className="rounded-lg bg-accent px-4 py-2 text-sm font-bold text-onaccent hover:bg-blue"
            >
              Apply for {c.name} ↗
            </ApplyLink>
          ))}
        </div>
      </div>

      {/* Category breakdown */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {[a, b].map((c) => (
          <div key={c.id} className="rounded-2xl border border-border bg-surface2 p-5">
            <div className="font-bold">{c.name}</div>
            <div className="mt-1 text-xs text-muted">Bonus categories</div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {cardCategories(c).slice(0, 10).map((cat) => (
                <span key={cat} className="rounded-full border border-border bg-surface px-2.5 py-0.5 text-[11px] text-subtle">
                  {prettyCategory(cat)}
                </span>
              ))}
              {cardCategories(c).length === 0 && <span className="text-xs text-muted">Base rate only</span>}
            </div>
          </div>
        ))}
      </div>

      {/* CTA */}
      <div className="mt-10 rounded-2xl border border-border bg-surface2 p-5 text-center">
        <p className="text-sm text-subtle">Still undecided? Share your spending and CardWiz AI will pick the winner for you.</p>
        <Link href="/ai" className="mt-3 inline-block rounded-xl bg-accent px-6 py-3 text-sm font-bold text-onaccent hover:bg-blue">
          🤖 Ask CardWiz AI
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

      {/* Other comparisons */}
      <section className="mt-12">
        <h2 className="text-lg font-extrabold">More Comparisons</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          <OtherPairs cards={await getCards()} current={pair} />
        </div>
      </section>
    </div>
  );
}

async function OtherPairs({ cards, current }: { cards: Card[]; current: string }) {
  const byId = new Map(cards.map((c) => [c.id, c]));
  return (
    <>
      {COMPARE_PAIRS.filter((p) => pairToSlug(p[0], p[1]) !== current)
        .slice(0, 8)
        .map(([x, y]) => {
          const cx = byId.get(x), cy = byId.get(y);
          if (!cx || !cy) return null;
          return (
            <Link
              key={`${x}-${y}`}
              href={`/compare/${pairToSlug(x, y)}`}
              className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs text-subtle transition-colors hover:border-accent hover:text-fg"
            >
              {cx.name} vs {cy.name}
            </Link>
          );
        })}
    </>
  );
}
