"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Card } from "@/lib/cards";
import { rateForCategory } from "@/lib/best-cards";
import { cardApplyUrl } from "@/lib/affiliate";
import { track } from "@/lib/analytics";
import ShareResultBar from "@/components/ShareResultBar";

type Bucket = {
  key: string;
  label: string;
  defaultSpend: number;
  max: number;
  step: number;
};

const BUCKETS: Bucket[] = [
  { key: "amazon", label: "Amazon Shopping", defaultSpend: 6000, max: 50000, step: 500 },
  { key: "flipkart", label: "Flipkart / Myntra", defaultSpend: 4000, max: 50000, step: 500 },
  { key: "food_delivery", label: "Swiggy / Zomato / Dining", defaultSpend: 5000, max: 40000, step: 500 },
  { key: "grocery", label: "Groceries (Blinkit / Zepto)", defaultSpend: 6000, max: 40000, step: 500 },
  { key: "utilities", label: "Bills / Recharge / UPI", defaultSpend: 5000, max: 40000, step: 500 },
  { key: "fuel", label: "Petrol / Fuel", defaultSpend: 3500, max: 25000, step: 500 },
];

const POPULAR_WALLET_IDS = [
  "amazon-pay-icici",
  "hdfc-millennia",
  "sbi-cashback",
  "axis-ace",
  "flipkart-axis",
  "hdfc-swiggy",
  "tataneu-infinity-hdfc",
  "icici-coral",
];

const fmtINR = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

// Invite-only / super-premium HNI cards shouldn't crowd everyday recommendation slots.
const isEverydayRecommendable = (c: Card) =>
  (c.annualFee ?? 0) < 15000 && !/burgundy|private|aurum|reserve/i.test(c.name);

// Monthly caps belong to a reward rule, not to a spend bucket: HDFC Millennia's
// ₹1,000 cap is shared by Amazon, Flipkart and Swiggy together. `budget` tracks
// what is left of each rule's cap so a card can't earn its cap twice.
type CapBudget = Map<string, number>;

function monthlyRewardFor(
  card: Card,
  category: string,
  monthlySpend: number,
  budget?: CapBudget,
): { rate: number; reward: number; capped: boolean; capKey: string } {
  const ruleIdx = (card.rules ?? []).findIndex((r) => r.categories?.includes(category));
  const rule = ruleIdx >= 0 ? card.rules[ruleIdx] : null;
  const capKey = `${card.id}:${ruleIdx >= 0 ? ruleIdx : "base"}`;
  const rate = rule ? rule.effectiveRate : (card.baseRate ?? 0);
  if (monthlySpend <= 0) return { rate: rate || rateForCategory(card, category), reward: 0, capped: false, capKey };
  const raw = (monthlySpend * rate) / 100;
  const cap = rule ? rule.monthlyCapValue : card.baseMonthlyCapValue;
  if (cap != null && cap > 0) {
    const left = budget?.get(capKey) ?? cap;
    if (raw > left) return { rate, reward: Math.max(0, left), capped: true, capKey };
  }
  return { rate, reward: raw, capped: false, capKey };
}

function spend(budget: CapBudget, card: Card, capKey: string, reward: number) {
  const ruleIdx = capKey.split(":").pop();
  const rule = ruleIdx === "base" ? null : card.rules[Number(ruleIdx)];
  const cap = rule ? rule.monthlyCapValue : card.baseMonthlyCapValue;
  if (cap == null || cap <= 0) return;
  budget.set(capKey, (budget.get(capKey) ?? cap) - reward);
}

export default function PortfolioAuditClient({ cards }: { cards: Card[] }) {
  const [selectedIds, setSelectedIds] = useState<string[]>(["hdfc-millennia", "icici-coral"]);
  const [query, setQuery] = useState("");
  const [spends, setSpends] = useState<Record<string, number>>(() =>
    Object.fromEntries(BUCKETS.map((b) => [b.key, b.defaultSpend])),
  );
  const [audited, setAudited] = useState(false);

  const creditCards = useMemo(() => cards.filter((c) => c.cardType !== "debit"), [cards]);
  const marketPool = useMemo(() => creditCards.filter(isEverydayRecommendable), [creditCards]);

  const selectedCards = useMemo(
    () => creditCards.filter((c) => selectedIds.includes(c.id)),
    [creditCards, selectedIds],
  );

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return creditCards
      .filter((c) => c.name.toLowerCase().includes(q) || c.bank.toLowerCase().includes(q))
      .slice(0, 8);
  }, [creditCards, query]);

  function toggleCard(id: string) {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 6) return prev;
      return [...prev, id];
    });
  }

  const audit = useMemo(() => {
    // Fill the biggest spends first so shared caps go where they earn most.
    const order = [...BUCKETS].sort((a, b) => (spends[b.key] ?? 0) - (spends[a.key] ?? 0));
    const ownedBudget: CapBudget = new Map();
    const marketBudgets = new Map<string, CapBudget>(); // per market card
    const byKey = new Map<string, ReturnType<typeof buildRow>>();

    function buildRow(b: Bucket) {
      const monthly = spends[b.key] ?? 0;

      let bestOwned: Card | null = null;
      let ownedRate = 0;
      let ownedMonthly = 0;
      let ownedCapKey = "";
      for (const c of selectedCards) {
        const res = monthlyRewardFor(c, b.key, monthly, ownedBudget);
        if (res.reward > ownedMonthly || (res.reward === ownedMonthly && res.rate > ownedRate)) {
          ownedMonthly = res.reward;
          ownedRate = res.rate;
          bestOwned = c;
          ownedCapKey = res.capKey;
        }
      }
      if (bestOwned) spend(ownedBudget, bestOwned, ownedCapKey, ownedMonthly);

      let bestMarket: Card | null = null;
      let marketRate = 0;
      let marketMonthly = 0;
      let marketCapped = false;
      let marketCapKey = "";
      for (const c of marketPool) {
        const budget = marketBudgets.get(c.id);
        const res = monthlyRewardFor(c, b.key, monthly, budget);
        if (
          res.reward > marketMonthly ||
          (res.reward === marketMonthly && bestMarket && (c.annualFee ?? 0) < (bestMarket.annualFee ?? 0))
        ) {
          marketMonthly = res.reward;
          marketRate = res.rate;
          marketCapped = res.capped;
          bestMarket = c;
          marketCapKey = res.capKey;
        }
      }
      if (bestMarket) {
        const budget = marketBudgets.get(bestMarket.id) ?? new Map();
        spend(budget, bestMarket, marketCapKey, marketMonthly);
        marketBudgets.set(bestMarket.id, budget);
      }

      // Your best card is always one of the market's options.
      if (ownedMonthly > marketMonthly) {
        marketMonthly = ownedMonthly;
        marketRate = ownedRate;
        bestMarket = bestOwned;
      }

      const earnedYr = ownedMonthly * 12;
      const maxYr = marketMonthly * 12;

      return {
        bucket: b,
        monthly,
        bestOwned,
        ownedRate,
        bestMarket,
        marketRate,
        marketCapped,
        earnedYr,
        maxYr,
        missedYr: Math.max(0, maxYr - earnedYr),
      };
    }

    for (const b of order) byKey.set(b.key, buildRow(b));
    const rows = BUCKETS.map((b) => byKey.get(b.key)!);

    const currentAnnual = rows.reduce((s, r) => s + r.earnedYr, 0);
    const optimalAnnual = rows.reduce((s, r) => s + r.maxYr, 0);

    // Best single missing everyday card by net annual gain after annual fee
    let topMissing: { card: Card; grossGain: number; netGain: number; applyUrl: string | null } | null = null;
    const rowsBySpend = [...rows].sort((a, b) => b.monthly - a.monthly);
    for (const c of marketPool) {
      if (selectedIds.includes(c.id)) continue;
      const budget: CapBudget = new Map();
      let extra = 0;
      for (const row of rowsBySpend) {
        const cand = monthlyRewardFor(c, row.bucket.key, row.monthly, budget);
        const ownedMonthly = row.earnedYr / 12;
        if (cand.reward > ownedMonthly) {
          extra += (cand.reward - ownedMonthly) * 12;
          spend(budget, c, cand.capKey, cand.reward);
        }
      }
      const net = extra - (c.annualFee ?? 0);
      if (!topMissing || net > topMissing.netGain) {
        topMissing = {
          card: c,
          grossGain: extra,
          netGain: net,
          applyUrl: cardApplyUrl(c.bank, c.id),
        };
      }
    }

    // Wallet cards that don't win any category (ties go to the card added first).
    const usedIds = new Set(rows.map((r) => r.bestOwned?.id).filter(Boolean));
    const idleCards = selectedCards.filter((c) => !usedIds.has(c.id));

    const totalMonthlySpend = BUCKETS.reduce((s, b) => s + (spends[b.key] ?? 0), 0);
    return {
      rows,
      totalMonthlySpend,
      currentAnnual,
      optimalAnnual,
      missedAnnual: Math.max(0, optimalAnnual - currentAnnual),
      topMissing,
      idleCards,
    };
  }, [marketPool, selectedCards, selectedIds, spends]);

  function onRunAudit() {
    setAudited(true);
    track("audit_run", {
      walletCount: selectedCards.length,
      monthlySpend: audit.totalMonthlySpend,
      missedAnnual: Math.round(audit.missedAnnual),
      topMissingId: audit.topMissing?.card.id || "none",
    });
  }

  return (
    <div className="space-y-8">
      {/* Step 1: Select current cards */}
      <section className="cw-card rounded-3xl p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-accent">Step 1 · No Login Required</span>
            <h2 className="mt-1 text-xl font-extrabold">Select cards currently in your wallet (up to 6)</h2>
          </div>
          <span className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold text-subtle">
            {selectedCards.length} / 6 selected
          </span>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {POPULAR_WALLET_IDS.map((id) => {
            const card = creditCards.find((c) => c.id === id);
            if (!card) return null;
            const active = selectedIds.includes(id);
            return (
              <button
                key={id}
                type="button"
                onClick={() => toggleCard(id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-accent text-onaccent"
                    : "border border-border bg-surface text-subtle hover:border-accent"
                }`}
              >
                {active ? "✓ " : "+ "}
                {card.name}
              </button>
            );
          })}
        </div>

        <div className="relative mt-4">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any other card (e.g. Infinia, Regalia, Scapia, Airtel, Amex)…"
            className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-fg placeholder:text-muted focus:border-accent focus:outline-none"
          />
          {searchResults.length > 0 && (
            <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
              {searchResults.map((c) => {
                const active = selectedIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      toggleCard(c.id);
                      setQuery("");
                    }}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                      active
                        ? "border-accent bg-accent/15 text-fg"
                        : "border-border bg-surface text-subtle hover:border-accent"
                    }`}
                  >
                    <span className="truncate font-semibold">{c.name}</span>
                    <span className="ml-2 shrink-0 text-[10px] text-muted">{c.bank}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {selectedCards.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
            {selectedCards.map((c) => (
              <span
                key={c.id}
                className="inline-flex items-center gap-1.5 rounded-lg border border-accent/40 bg-accent/10 px-2.5 py-1 text-xs font-semibold text-fg"
              >
                {c.name}
                <button
                  type="button"
                  onClick={() => toggleCard(c.id)}
                  className="text-muted hover:text-pink"
                  aria-label={`Remove ${c.name}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Step 2: Monthly spend sliders */}
      <section className="cw-card rounded-3xl p-6 sm:p-7">
        <span className="text-xs font-bold uppercase tracking-wider text-accent">Step 2 · Monthly Spend</span>
        <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-extrabold">Estimate your monthly spend by category</h2>
          <span className="text-sm font-bold text-subtle">
            Total: {fmtINR(audit.totalMonthlySpend)}/mo
          </span>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          {BUCKETS.map((b) => (
            <div key={b.key}>
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-subtle">{b.label}</span>
                <span className="font-bold text-fg tabular-nums">{fmtINR(spends[b.key] ?? 0)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={b.max}
                step={b.step}
                value={spends[b.key] ?? 0}
                onChange={(e) => setSpends((prev) => ({ ...prev, [b.key]: Number(e.target.value) }))}
                className="mt-2 w-full accent-[var(--accent)]"
              />
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={onRunAudit}
          className="cw-btn-primary mt-6 w-full px-7 py-3.5 text-sm sm:w-auto"
        >
          Audit My Credit Card Portfolio →
        </button>
      </section>

      {/* Step 3: Live Results */}
      <section className="cw-card rounded-3xl p-6 sm:p-7">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-border bg-surface p-4">
            <div className="text-xs text-muted">Estimated current earnings</div>
            <div className="mt-1 text-2xl font-black text-fg tabular-nums">{fmtINR(audit.currentAnnual)}/yr</div>
            <div className="mt-1 text-[11px] text-subtle">
              {selectedCards.length === 0 ? "0 cards selected (0% cashback)" : `${selectedCards.length} cards evaluated`}
            </div>
          </div>
          <div className="rounded-xl border border-border bg-surface p-4">
            <div className="text-xs text-muted">Optimal market potential</div>
            <div className="mt-1 text-2xl font-black text-green tabular-nums">{fmtINR(audit.optimalAnnual)}/yr</div>
            <div className="mt-1 text-[11px] text-subtle">Cap-adjusted across verified cards</div>
          </div>
          <div className="rounded-xl border border-pink/40 bg-pink/10 p-4">
            <div className="text-xs font-semibold text-pink">Rewards left on the table</div>
            <div className="mt-1 text-2xl font-black text-pink tabular-nums">{fmtINR(audit.missedAnnual)}/yr</div>
            <div className="mt-1 text-[11px] text-subtle">
              {audited ? "Calculated from your exact spend mix" : "Adjust sliders or click Audit above"}
            </div>
          </div>
        </div>

        {audit.idleCards.length > 0 && selectedCards.length > 1 && (
          <p className="mt-4 rounded-xl border border-border bg-surface p-3 text-xs text-subtle">
            {audit.idleCards.map((c) => c.name).join(", ")}{" "}
            {audit.idleCards.length === 1 ? "doesn't" : "don't"} beat your other cards in any of these categories at
            these spends, so {audit.idleCards.length === 1 ? "it doesn't" : "they don't"} change the totals.
          </p>
        )}

        {/* Category Swipe Cheat Sheet — cards on mobile, table on sm+ so nothing clips at 390px */}
        <div className="mt-6">
          <h3 className="text-base font-extrabold">Category-by-category Swipe Cheat Sheet</h3>

          <div className="mt-3 space-y-2.5 sm:hidden">
            {audit.rows.map((r) => (
              <div key={r.bucket.key} className="rounded-xl border border-border bg-surface p-3.5 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-fg">{r.bucket.label}</span>
                  <span className="font-bold text-pink">{r.missedYr > 50 ? `+${fmtINR(r.missedYr)}/yr missed` : "Optimal"}</span>
                </div>
                <div className="text-muted">Spend: {fmtINR(r.monthly)}/mo</div>
                <div className="flex justify-between gap-2 pt-1 border-t border-border/60">
                  <span className="text-subtle">Wallet: {r.bestOwned ? `${r.bestOwned.name} (${r.ownedRate}%)` : "None (0%)"}</span>
                </div>
                {r.bestMarket && (
                  <div className="text-subtle">
                    Best:{" "}
                    <Link href={`/cards/${r.bestMarket.id}`} className="font-semibold text-accent hover:underline">
                      {r.bestMarket.name}
                    </Link>{" "}
                    <span className="font-bold text-green">({r.marketRate}%{r.marketCapped ? " capped" : ""})</span>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="mt-3 hidden overflow-x-auto rounded-xl border border-border sm:block">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface text-muted">
                <tr>
                  <th className="px-3 py-2.5 font-semibold">Category</th>
                  <th className="px-3 py-2.5 font-semibold">Best in Your Wallet</th>
                  <th className="px-3 py-2.5 font-semibold">Market Best</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Missed / yr</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {audit.rows.map((r) => (
                  <tr key={r.bucket.key} className="hover:bg-surface/60">
                    <td className="px-3 py-2.5 font-semibold text-fg">
                      {r.bucket.label}
                      <div className="text-[10px] font-normal text-muted">{fmtINR(r.monthly)}/mo</div>
                    </td>
                    <td className="px-3 py-2.5">
                      {r.bestOwned ? (
                        <div>
                          <span className="font-semibold text-subtle">{r.bestOwned.name}</span>
                          <span className="ml-1.5 text-green font-bold">({r.ownedRate}%)</span>
                        </div>
                      ) : (
                        <span className="text-muted">No card (0%)</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      {r.bestMarket && (
                        <div>
                          <Link href={`/cards/${r.bestMarket.id}`} className="font-semibold text-accent hover:underline">
                            {r.bestMarket.name}
                          </Link>
                          <span className="ml-1.5 font-bold text-green">
                            ({r.marketRate}%{r.marketCapped ? " cap" : ""})
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right font-bold text-pink">
                      {r.missedYr > 50 ? `+${fmtINR(r.missedYr)}` : "Optimal"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* #1 Missing Card Recommendation with Affiliate CPA */}
        {audit.topMissing && audit.topMissing.netGain > 300 && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-green/40 bg-green/10 p-5">
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold uppercase tracking-wider text-green">
                #1 Gap-Filling Upgrade for Your Spends
              </div>
              <div className="mt-1 text-lg font-extrabold text-fg">
                {audit.topMissing.card.name} ({audit.topMissing.card.bank})
              </div>
              <p className="mt-1 text-xs text-subtle">
                Adds <b className="text-green">+{fmtINR(audit.topMissing.grossGain)}/yr</b> extra rewards
                {(audit.topMissing.card.annualFee ?? 0) > 0
                  ? ` (net +${fmtINR(audit.topMissing.netGain)}/yr after ₹${audit.topMissing.card.annualFee} annual fee)`
                  : " · Lifetime Free (₹0 annual fee)"}
                .
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/cards/${audit.topMissing.card.id}`}
                className="rounded-xl border border-border bg-surface px-4 py-2.5 text-xs font-bold text-fg hover:border-accent"
              >
                Full Review
              </Link>
              {audit.topMissing.applyUrl && (
                <a
                  href={audit.topMissing.applyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    track("affiliate_outbound_click", {
                      partner: "inrdeals",
                      placement: "audit_gap_card",
                      cardId: audit.topMissing!.card.id,
                      netGain: Math.round(audit.topMissing!.netGain),
                    })
                  }
                  className="rounded-xl bg-accent px-5 py-2.5 text-xs font-bold text-onaccent transition-colors hover:bg-blue"
                >
                  Apply &amp; Save {fmtINR(audit.topMissing.netGain)}/yr ↗
                </a>
              )}
            </div>
          </div>
        )}

        {/* Share Audit Result */}
        <div className="mt-6">
          <ShareResultBar
            tool="audit"
            title="Compare rewards with friends"
            path="/audit"
            text={
              audit.missedAnnual > 500
                ? `Just audited my Indian credit cards on CardWiz — I'm leaving ${fmtINR(audit.missedAnnual)}/yr in cashback on the table${audit.topMissing ? ` (${audit.topMissing.card.name} fixes it)` : ""}.`
                : `Just checked my Indian credit card setup on CardWiz — earning ${fmtINR(audit.currentAnnual)}/yr in rewards.`
            }
          />
        </div>

        {/* Premium Statement Upsell */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-5">
          <div>
            <div className="text-sm font-extrabold">Check your real spends: upload one statement PDF free</div>
            <p className="mt-1 text-xs text-subtle">
              Password-protected PDFs work too. See what your card earned, the best single card for those exact spends, and how much you&apos;re missing a year. Sign in with Google; your PDF is never stored.
            </p>
          </div>
          <Link
            href="/account/upload"
            onClick={() => track("audit_pro_upsell_click", { missedAnnual: Math.round(audit.missedAnnual), target: "statement_check" })}
            className="shrink-0 rounded-xl border border-accent bg-accent/15 px-4 py-2.5 text-xs font-bold text-accent transition-colors hover:bg-accent hover:text-onaccent"
          >
            Check a statement free →
          </Link>
        </div>
      </section>
    </div>
  );
}
