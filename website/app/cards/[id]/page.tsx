import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getCard,
  getCards,
  topRate,
  formatFee,
  debitFeeNotListed,
  TYPE_LABEL,
  prettyCategory,
} from "@/lib/cards";
import CardReviews from "@/components/CardReviews";
import CardOffers from "@/components/CardOffers";
import NotifyCTA from "@/components/NotifyCTA";
import CardDetailHeader from "@/components/CardDetailHeader";
import Reveal from "@/components/motion/Reveal";
import JsonLd from "@/components/JsonLd";
import TrackedLink from "@/components/TrackedLink";
import { cardApplyUrl } from "@/lib/affiliate";
import { COMPARE_PAIRS, pairToSlug } from "@/lib/compare";
import { STATEMENT_BANKS } from "@/lib/statement-banks";
import { cardSummary, cardRanks, cardTitle, cardRivals, cardFit } from "@/lib/card-answers";
import CardSpendCheck from "@/components/CardSpendCheck";
import ApplyLink from "@/components/ApplyLink";

export async function generateStaticParams() {
  const cards = await getCards();
  return cards.map((c) => ({ id: c.id }));
}

export async function generateMetadata(props: PageProps<"/cards/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const card = await getCard(id);
  if (!card) return { title: "Card not found" };
  const title = cardTitle(card);
  return {
    title,
    description: `Full details for ${card.name} (${card.bank}) — up to ${topRate(card)}% reward rate, annual fee ${formatFee(card).toLowerCase()}, ${TYPE_LABEL[card.type]}. Compare reward categories and rates on CardWiz.`,
    alternates: { canonical: `/cards/${id}` },
  };
}

export default async function CardDetail(props: PageProps<"/cards/[id]">) {
  const { id } = await props.params;
  const card = await getCard(id);
  if (!card) notFound();

  const all = await getCards();
  const byId = new Map(all.map((c) => [c.id, c]));
  const related = all
    .filter((c) => c.bank === card.bank && c.id !== card.id)
    .slice(0, 3);
  const compareLinks = COMPARE_PAIRS.filter(([a, b]) => a === card.id || b === card.id)
    .map(([a, b]) => {
      const other = byId.get(a === card.id ? b : a);
      return other ? { slug: pairToSlug(a, b), otherName: other.name } : null;
    })
    .filter((x): x is { slug: string; otherName: string } => Boolean(x))
    .slice(0, 4);

  const topCategories = card.rules
    .flatMap((r) => r.categories.map((c) => prettyCategory(c)))
    .filter((v, i, a) => a.indexOf(v) === i)
    .slice(0, 4);

  const summary = cardSummary(card);
  const statementBank = card.cardType !== "debit" ? STATEMENT_BANKS.find((b) => b.bankName === card.bank) : undefined;
  const ranks = cardRanks(card, all);
  const rivals = cardRivals(card, all);
  const fit = cardFit(card);
  const pairSlug = (a: string, b: string) => {
    const hit = COMPARE_PAIRS.find(([x, y]) => (x === a && y === b) || (x === b && y === a));
    return hit ? pairToSlug(hit[0], hit[1]) : null;
  };
  const inrFmt = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

  const cardFaqs = [
    {
      q: `What is the annual fee and waiver spend for ${card.name}?`,
      a:
        debitFeeNotListed(card)
          ? `${card.bank} sets the yearly maintenance charge for ${card.name}, and it can change with your account type, so check ${card.bank}'s current charges before you apply. CardWiz doesn't list it yet.`
          : !card.annualFee || card.annualFee === 0
          ? `${card.name} (${card.bank}) has ₹0 annual fee (lifetime-free).`
          : card.feeWaiverSpend
            ? `${card.name} carries an annual fee of ${formatFee(card)}, waived on ₹${card.feeWaiverSpend.toLocaleString("en-IN")} annual spend.`
            : `${card.name} carries an annual fee of ${formatFee(card)}. Check official ${card.bank} terms for milestone waivers.`,
    },
    {
      q: `Which spends give the highest rewards on ${card.name}?`,
      a:
        topCategories.length > 0
          ? `${card.name} earns up to ${topRate(card)}% effective ${TYPE_LABEL[card.type].toLowerCase()} across ${topCategories.join(", ")}, and ${card.baseRate}% base rate on other eligible spends.`
          : `${card.name} earns ${card.baseRate}% base ${TYPE_LABEL[card.type].toLowerCase()} on eligible spends.`,
    },
    {
      q: `Which transactions are excluded from rewards on ${card.name}?`,
      a:
        card.exclusions.length > 0
          ? `Rewards generally exclude ${card.exclusions.map((e) => prettyCategory(e)).join(", ")}. Check category caps before large payments.`
          : `Standard bank exclusions (such as cash advances, EMI conversion fees, and wallet loads where applicable) follow ${card.bank} policy.`,
    },
    ...(summary.worth ? [{ q: `Is ${card.name} worth it?`, a: summary.worth }] : []),
    ...(summary.caps ? [{ q: `Is there a monthly cap on ${card.name} rewards?`, a: summary.caps }] : []),
    ...(rivals && rivals.rivals[0]
      ? [
          {
            q: `Which is better, ${card.name} or ${rivals.rivals[0].card.name}?`,
            a: `On ₹5,000 a month of ${rivals.label} spend, ${card.name} earns about ${inrFmt(rivals.ownEarn)} a month and ${rivals.rivals[0].card.name} about ${inrFmt(rivals.rivals[0].monthlyEarn)}, after monthly caps. Annual fees: ${formatFee(card)} and ${formatFee(rivals.rivals[0].card)}. The better card depends on where the rest of your spending goes.`,
          },
        ]
      : []),
    ...(ranks.length > 0
      ? [
          {
            q: `Where does ${card.name} rank among Indian credit cards?`,
            a: `On CardWiz's spend-category rankings (credit cards with an annual fee up to ₹10,000, ranked by rewards earned on ₹5,000 a month after caps), ${card.name} is ${ranks
              .slice(0, 4)
              .map((r) => `#${r.position} for ${r.label}`)
              .join(", ")}.`,
          },
        ]
      : []),
  ];

  const stats = [
    { value: `${topRate(card)}%`, label: "Top reward rate", countTo: topRate(card), suffix: "%" },
    { value: formatFee(card), label: "Annual fee" },
    { value: TYPE_LABEL[card.type], label: "Reward type" },
    { value: card.network, label: "Network" },
  ];

  const applyHref = cardApplyUrl(card.bank, card.id);

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CreditCard",
          name: card.name,
          url: `https://cardwiz.in/cards/${card.id}`,
          provider: { "@type": "BankOrCreditUnion", name: card.bank },
          description: `${card.name} by ${card.bank} — top ${topRate(card)}% reward rate, annual fee ${formatFee(card).toLowerCase()}. ${TYPE_LABEL[card.type]} card on ${card.network}.`,
          feesAndCommissionsSpecification: `Annual fee: ${formatFee(card)}`,
          category: TYPE_LABEL[card.type],
          areaServed: "IN",
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://cardwiz.in/" },
            { "@type": "ListItem", position: 2, name: "Cards", item: "https://cardwiz.in/cards" },
            { "@type": "ListItem", position: 3, name: card.name, item: `https://cardwiz.in/cards/${card.id}` },
          ],
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: cardFaqs.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }}
      />
      <Link href="/cards" className="text-sm text-muted hover:text-subtle">
        ← All cards
      </Link>

      {/* Header */}
      <CardDetailHeader
        cardType={card.cardType}
        bank={card.bank}
        network={card.network}
        name={card.name}
        stats={stats}
        feeWaiverSpend={card.feeWaiverSpend}
        cardId={card.id}
        applyHref={applyHref}
      />

      {/* Answer-first summary: the short answer search engines and AI answers quote. */}
      <section aria-label={`${card.name} in short`} className="mt-6 rounded-2xl border border-border bg-surface2 p-5">
        <h2 className="text-sm font-bold uppercase tracking-wide text-muted">{card.name} in short</h2>
        <p className="mt-2 text-sm leading-relaxed text-fg">{summary.answer}</p>
        {summary.bestFor.length > 0 && (
          <p className="mt-2 text-sm text-subtle">
            <span className="font-semibold text-fg">Best for:</span> {summary.bestFor.join(", ")}
          </p>
        )}
        {statementBank && (
          <p className="mt-2 text-xs text-subtle">
            Have a {statementBank.shortName} card?{" "}
            <Link href={`/statement-check/${statementBank.slug}`} className="font-bold text-accent hover:underline">
              Check your {statementBank.shortName} statement PDF →
            </Link>
          </p>
        )}
      </section>

      <CardSpendCheck card={card} />

      {(fit.getIf.length > 0 || fit.skipIf.length > 0) && (
        <section aria-label={`Who ${card.name} suits`} className="mt-6 grid gap-3 sm:grid-cols-2">
          {fit.getIf.length > 0 && (
            <div className="rounded-2xl border border-green/30 bg-green/5 p-4">
              <h2 className="text-sm font-extrabold text-fg">Get it if</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-subtle">
                {fit.getIf.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          )}
          {fit.skipIf.length > 0 && (
            <div className="rounded-2xl border border-pink/30 bg-pink/5 p-4">
              <h2 className="text-sm font-extrabold text-fg">Skip it if</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-subtle">
                {fit.skipIf.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {ranks.length > 0 && (
        <section className="mt-6">
          <h2 className="text-xl font-extrabold">Where {card.name} ranks</h2>
          <p className="mt-1 text-sm text-muted">
            Position among credit cards up to ₹10,000 a year, ranked by rewards on ₹5,000 a month after caps.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {ranks.map((r) => (
              <Link
                key={r.slug}
                href={`/best-card-for/${r.slug}`}
                className="rounded-full border border-border bg-surface2 px-4 py-2 text-xs font-medium text-subtle transition-colors hover:border-accent hover:text-fg"
              >
                #{r.position} for {r.label} →
              </Link>
            ))}
          </div>
        </section>
      )}

      {rivals && rivals.rivals.length > 0 && (
        <section aria-label={`${card.name} vs its closest rivals`} className="mt-8">
          <h2 className="text-xl font-extrabold">{card.name} vs its closest rivals</h2>
          <p className="mt-1 text-sm text-muted">
            For {rivals.label}, on ₹5,000 a month after monthly caps. Same math for every card, whether or not we earn on it.
          </p>
          <div className="mt-3 overflow-hidden rounded-2xl border border-border">
            <table className="w-full text-sm">
              <thead className="bg-surface2 text-left text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-3 py-2 font-semibold">Card</th>
                  <th className="px-3 py-2 text-right font-semibold">A month</th>
                  <th className="px-3 py-2 text-right font-semibold">Fee a year</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-t border-border bg-accent/5">
                  <td className="px-3 py-2.5 font-semibold text-fg">{card.name}</td>
                  <td className="px-3 py-2.5 text-right font-bold tabular-nums text-green">{inrFmt(rivals.ownEarn)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-subtle">{formatFee(card)}</td>
                </tr>
                {rivals.rivals.map((r) => {
                  const slug = pairSlug(card.id, r.card.id);
                  return (
                    <tr key={r.card.id} className="border-t border-border">
                      <td className="px-3 py-2.5">
                        <Link href={slug ? `/compare/${slug}` : `/cards/${r.card.id}`} className="font-semibold text-fg hover:text-accent">
                          {r.card.name}
                        </Link>
                        <span className="ml-2 text-xs">
                          <ApplyLink bank={r.card.bank} cardId={r.card.id} placement="card_rivals" className="font-bold text-accent hover:underline" />
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right font-bold tabular-nums text-fg">{inrFmt(r.monthlyEarn)}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-subtle">{formatFee(r.card)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Apply CTA — links to the bank's official page; affiliate-tracked once a
          network link-wrap base is configured in lib/affiliate.ts. */}
      {applyHref && (
        <TrackedLink
          event="card_apply_click"
          data={{ cardId: card.id, bank: card.bank }}
          href={applyHref}
          target="_blank"
          rel="sponsored noopener noreferrer"
          className="mt-6 flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-bold text-onaccent transition-colors hover:bg-blue"
        >
          Apply for this card ↗
        </TrackedLink>
      )}
      {applyHref && (
        <p className="mt-2 text-center text-xs text-muted">
          Annual fee {formatFee(card)}
          {card.annualFee > 0 && card.feeWaiverSpend > 0 ? `, waived on ₹${card.feeWaiverSpend.toLocaleString("en-IN")} a year` : ""}. We may earn a fee if you&apos;re approved. It never changes our rankings.{" "}
          <Link href="/how-we-make-money" className="font-semibold text-accent hover:underline">
            How we make money
          </Link>
        </p>
      )}

      {/* Reward rules */}
      <h2 className="mt-10 text-xl font-extrabold">Reward rates</h2>
      <div className="mt-4 space-y-3">
        {card.rules.map((rule, i) => (
          <Reveal key={i} delay={i * 0.04}>
            <div className="rounded-xl border border-border bg-surface2 p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex flex-wrap gap-1.5">
                  {rule.categories.map((c) => (
                    <span
                      key={c}
                      className="rounded-full border border-border bg-surface px-2.5 py-0.5 text-[11px] text-subtle"
                    >
                      {prettyCategory(c)}
                    </span>
                  ))}
                </div>
                <span className="shrink-0 text-lg font-black text-green tabular-nums">
                  {rule.effectiveRate}%
                </span>
              </div>
              <p className="mt-2 text-sm text-muted">{rule.rawRate}</p>
              {rule.monthlyCapValue && (
                <p className="mt-1 text-xs text-yellow">
                  Monthly cap: ₹{rule.monthlyCapValue.toLocaleString("en-IN")} reward
                </p>
              )}
            </div>
          </Reveal>
        ))}
        {/* Base rate */}
        <div className="rounded-xl border border-dashed border-border p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-subtle">All other spends (base rate)</span>
            <span className="text-lg font-black text-subtle tabular-nums">{card.baseRate}%</span>
          </div>
        </div>
      </div>

      {/* Exclusions */}
      {card.exclusions.length > 0 && (
        <>
          <h2 className="mt-10 text-xl font-extrabold">Excluded categories (no rewards)</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {card.exclusions.map((e) => (
              <span
                key={e}
                className="rounded-full border border-pink/40 bg-surface px-3 py-1 text-xs text-pink"
              >
                {prettyCategory(e)}
              </span>
            ))}
          </div>
        </>
      )}

      {/* CTA */}
      <div className="mt-10 rounded-2xl border border-border bg-surface2 p-6 text-center">
        <p className="text-sm text-subtle">
          Already have this card? CardWiz automatically highlights at checkout when it saves you the most.
        </p>
        <div className="mt-4 flex justify-center">
          <NotifyCTA variant="primary" />
        </div>
      </div>

      {/* Related */}
      {related.length > 0 && (
        <>
          <h2 className="mt-12 text-xl font-extrabold">More {card.bank} cards</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {related.map((c) => (
              <Link
                key={c.id}
                href={`/cards/${c.id}`}
                className="rounded-xl border border-border bg-surface2 p-4 transition-colors hover:border-accent"
              >
                <div className="text-sm font-bold">{c.name}</div>
                <div className="mt-2 text-green">{topRate(c)}% top reward</div>
              </Link>
            ))}
          </div>
        </>
      )}

      {/* Bank Offers */}
      <div className="mt-12">
        <CardOffers cardId={id} bank={card.bank} />
      </div>

      {/* Reviews */}
      <div className="mt-12">
        <CardReviews cardId={id} />
      </div>

      {/* Head-to-head Comparisons */}
      {compareLinks.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xl font-extrabold">Compare {card.name}</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {compareLinks.map((c) => (
              <Link
                key={c.slug}
                href={`/compare/${c.slug}`}
                className="rounded-full border border-border bg-surface2 px-4 py-2 text-xs font-medium text-subtle transition-colors hover:border-accent hover:text-fg"
              >
                {card.name} vs {c.otherName} →
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* FAQs */}
      <section className="mt-12 space-y-3">
        <h2 className="text-xl font-extrabold">Frequently Asked Questions</h2>
        {cardFaqs.map((f) => (
          <div key={f.q} className="rounded-2xl border border-border bg-surface2 p-5">
            <h3 className="font-bold">{f.q}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-subtle">{f.a}</p>
          </div>
        ))}
      </section>

      {card.lastVerified && (
        <p className="mt-10 text-center text-xs text-muted">
          Data last verified: {card.lastVerified} · Terms &amp; caps depend on issuer policy; please verify with your bank.
        </p>
      )}
    </div>
  );
}
