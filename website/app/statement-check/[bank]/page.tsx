import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ShieldCheck, Trash2, Lock, ArrowRight } from "lucide-react";
import { getCards, topRate, formatFee, TYPE_LABEL, prettyCategory } from "@/lib/cards";
import { STATEMENT_BANKS, getStatementBank, statementBankTitle } from "@/lib/statement-banks";
import { COMPARE_PAIRS, pairToSlug } from "@/lib/compare";
import StatementCheckBox from "@/components/StatementCheckBox";
import ApplyLink from "@/components/ApplyLink";
import JsonLd from "@/components/JsonLd";

const YEAR = 2026;

export function generateStaticParams() {
  return STATEMENT_BANKS.map((b) => ({ bank: b.slug }));
}

export async function generateMetadata(props: {
  params: Promise<{ bank: string }>;
}): Promise<Metadata> {
  const { bank } = await props.params;
  const b = getStatementBank(bank);
  if (!b) return { title: "Not found" };
  const title = statementBankTitle(b, YEAR);
  const description = `Upload your ${b.displayName} credit card statement PDF to check how much your card earned vs the highest-paying card for your real spends after caps and fees. Free, no card number or bank login needed.`;
  return {
    title,
    description,
    alternates: { canonical: `/statement-check/${b.slug}` },
    openGraph: { title: `${title} · CardWiz`, description, url: `/statement-check/${b.slug}` },
  };
}

export default async function BankStatementAnalyzerPage(props: {
  params: Promise<{ bank: string }>;
}) {
  const { bank } = await props.params;
  const b = getStatementBank(bank);
  if (!b) notFound();

  const allCards = await getCards();
  const bankCards = allCards
    .filter((c) => c.cardType !== "debit" && c.bank === b.bankName)
    .sort((a, bCard) => topRate(bCard) - topRate(a) || (a.annualFee ?? 0) - (bCard.annualFee ?? 0));

  const bankCardIds = new Set(bankCards.map((c) => c.id));
  const byId = new Map(allCards.map((c) => [c.id, c]));
  const compareLinks = COMPARE_PAIRS.filter(([a, bId]) => bankCardIds.has(a) || bankCardIds.has(bId))
    .map(([a, bId]) => {
      const ca = byId.get(a);
      const cb = byId.get(bId);
      return ca && cb ? { slug: pairToSlug(a, bId), label: `${ca.name} vs ${cb.name}` } : null;
    })
    .filter((x): x is { slug: string; label: string } => Boolean(x))
    .slice(0, 6);

  const otherBanks = STATEMENT_BANKS.filter((x) => x.slug !== b.slug);

  const faqs = [
    {
      q: `How do I analyze my ${b.displayName} credit card statement on CardWiz?`,
      a: `Download your monthly ${b.displayName} credit card statement PDF, sign in with Google above, select your ${b.shortName} card (optional), and upload the PDF. CardWiz calculates what your card earned by category and shows if another card would pay more on the same spends after monthly caps and annual fee.`,
    },
    {
      q: `Does CardWiz support password-protected ${b.shortName} statement PDFs?`,
      a: `Yes. ${b.passwordNote} Both the PDF bytes and your password are handled in memory once and are never saved or logged.`,
    },
    {
      q: `Do I have to enter my ${b.shortName} card number, CVV, or net-banking password?`,
      a: `Never. CardWiz does not ask for your card number, CVV, OTP, or ${b.displayName} net-banking login.`,
    },
    {
      q: `Is the ${b.shortName} statement check free?`,
      a: `Yes — you get 3 free statement checks per day. CardWiz Premium (₹49/month or ₹399/year) unlocks unlimited statement uploads and monthly missed-savings tracking.`,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-6 sm:py-14">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://cardwiz.in/" },
            { "@type": "ListItem", position: 2, name: "Statement Check", item: "https://cardwiz.in/statement-check" },
            {
              "@type": "ListItem",
              position: 3,
              name: `${b.shortName} Statement Analyzer`,
              item: `https://cardwiz.in/statement-check/${b.slug}`,
            },
          ],
        }}
      />

      <Link href="/statement-check" className="text-sm font-semibold text-muted hover:text-fg">
        ← All banks · Credit card statement check
      </Link>

      <div className="mt-5 grid items-start gap-10 lg:grid-cols-[1.08fr_0.92fr]">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold text-subtle">
            <span className="h-1.5 w-1.5 rounded-full bg-green" />
            {b.parserTuned ? `Tuned for ${b.displayName} PDF statements` : `Supports ${b.displayName} PDF statements`}
          </span>
          <h1 className="mt-4 text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl">
            {b.displayName} Credit Card Statement Analyzer
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-subtle sm:text-lg">
            Upload your {b.displayName} monthly PDF statement. See your spend breakdown by merchant category, what your{" "}
            {b.shortName} card actually earned, and whether another Indian card would pay more on those exact spends
            after caps and fees.
          </p>

          <div className="mt-7" id="check">
            <StatementCheckBox returnPath={`/statement-check/${b.slug}`} preferredBank={b.bankName} />
          </div>

          <ul className="mt-6 grid gap-2 text-sm text-subtle sm:grid-cols-3">
            <li className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-green" /> No card number or CVV
            </li>
            <li className="flex items-center gap-2">
              <Trash2 className="h-4 w-4 shrink-0 text-green" /> PDF not stored
            </li>
            <li className="flex items-center gap-2">
              <Lock className="h-4 w-4 shrink-0 text-green" /> Password used once
            </li>
          </ul>
        </div>

        <div className="cw-card rounded-2xl p-6">
          <div className="text-xs font-bold uppercase tracking-wide text-muted">Password-protected PDFs</div>
          <h2 className="mt-2 text-xl font-extrabold">Opening a locked {b.shortName} statement</h2>
          <p className="mt-2 text-sm leading-relaxed text-subtle">{b.passwordNote}</p>
          <ol className="mt-4 space-y-2 text-sm text-subtle">
            <li>1. Download the monthly statement PDF from your {b.shortName} email or app.</li>
            <li>2. Pick your {b.shortName} card in the dropdown so CardWiz compares your real earnings.</li>
            <li>3. Upload the PDF and enter its password once if prompted.</li>
          </ol>
          <div className="mt-5 border-t border-border pt-4">
            <div className="text-xs font-bold uppercase tracking-wide text-muted">No PDF handy?</div>
            <div className="mt-2 flex flex-wrap gap-2.5">
              <Link href="/audit" className="cw-btn-secondary px-3.5 py-2 text-xs font-bold">
                Free spend audit →
              </Link>
              <Link href="/find-my-card" className="cw-btn-secondary px-3.5 py-2 text-xs font-bold">
                Card finder quiz
              </Link>
            </div>
          </div>
        </div>
      </div>

      {bankCards.length > 0 && (
        <section className="mt-14">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight">{b.displayName} credit cards compared</h2>
              <p className="mt-1 text-sm text-subtle">
                {bankCards.length} {b.shortName} credit cards tracked in the CardWiz catalog with cap and fee math.
              </p>
            </div>
            <Link href="/cards" className="inline-flex items-center gap-1 text-sm font-bold text-accent hover:underline">
              Browse all cards <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {bankCards.slice(0, 9).map((c) => {
              const cats = Array.from(new Set(c.rules.flatMap((r) => r.categories))).slice(0, 3);
              return (
                <div key={c.id} className="cw-card flex flex-col justify-between rounded-2xl p-5">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <Link href={`/cards/${c.id}`} className="font-extrabold text-fg hover:text-accent hover:underline">
                        {c.name}
                      </Link>
                      <span className="shrink-0 rounded-full bg-green/10 px-2.5 py-0.5 text-xs font-bold text-green">
                        Up to {topRate(c)}%
                      </span>
                    </div>
                    <div className="mt-1.5 text-xs text-subtle">
                      {formatFee(c)} · {TYPE_LABEL[c.type]} · {c.network}
                    </div>
                    {cats.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {cats.map((cat) => (
                          <span key={cat} className="rounded-md bg-surface2 px-2 py-0.5 text-[11px] font-medium text-subtle">
                            {prettyCategory(cat)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3">
                    <Link href={`/cards/${c.id}`} className="text-xs font-bold text-accent hover:underline">
                      Reward rules →
                    </Link>
                    <ApplyLink
                      bank={c.bank}
                      cardId={c.id}
                      placement={`statement_bank_${b.slug}`}
                      className="rounded-lg bg-accent px-3 py-1.5 text-xs font-bold text-onaccent hover:bg-blue"
                    >
                      Apply ↗
                    </ApplyLink>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {compareLinks.length > 0 && (
        <section className="mt-14">
          <h2 className="text-xl font-extrabold tracking-tight">Popular {b.shortName} card comparisons</h2>
          <div className="mt-4 flex flex-wrap gap-2.5">
            {compareLinks.map((p) => (
              <Link
                key={p.slug}
                href={`/compare/${p.slug}`}
                className="rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-subtle hover:border-accent hover:text-fg"
              >
                {p.label}
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mt-14">
        <h2 className="text-xl font-extrabold tracking-tight">Analyze statements from other banks</h2>
        <div className="mt-4 flex flex-wrap gap-2.5">
          {otherBanks.map((ob) => (
            <Link
              key={ob.slug}
              href={`/statement-check/${ob.slug}`}
              className="rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-subtle hover:border-accent hover:text-fg"
            >
              {ob.displayName} statement analyzer
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-14 max-w-3xl">
        <h2 className="text-2xl font-extrabold tracking-tight">Questions</h2>
        <div className="mt-4 divide-y divide-border">
          {faqs.map((f) => (
            <div key={f.q} className="py-4">
              <h3 className="font-bold">{f.q}</h3>
              <p className="mt-1 text-sm leading-relaxed text-subtle">{f.a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
