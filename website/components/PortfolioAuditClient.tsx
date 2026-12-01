"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Card } from "@/lib/cards";
import { rateForCategory } from "@/lib/best-cards";
import { cardApplyUrl } from "@/lib/affiliate";
import { track } from "@/lib/analytics";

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

export default function PortfolioAuditClient({ cards }: { cards: Card[] }) {
  const [selectedIds, setSelectedIds] = useState<string[]>(["hdfc-millennia", "icici-coral"]);
  const [query, setQuery] = useState("");
  const [spends, setSpends] = useState<Record<string, number>>(() =>
    Object.fromEntries(BUCKETS.map((b) => [b.key, b.defaultSpend])),
  );
  const [audited, setAudited] = useState(false);

  const creditCards = useMemo(
    () => cards.filter((c) => c.cardType !== "debit"),
    [cards],
  );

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
    const rows = BUCKETS.map((b) => {
      const monthly = spends[b.key] ?? 0;
      const annualSpend = monthly * 12;

      let bestOwned: Card | null = null;
      let ownedRate = 0;
      for (const c of selectedCards) {
        const r = rateForCategory(c, b.key);
        if (r > ownedRate) {
          ownedRate = r;
          bestOwned = c;
        }
      }

      let bestMarket: Card | null = null;
      let marketRate = 0;
      for (const c of creditCards) {
        const r = rateForCategory(c, b.key);
        if (r > marketRate || (r === marketRate && bestMarket && (c.annualFee ?? 0) < (bestMarket.annualFee ?? 0))) {
          marketRate = r;
          bestMarket = c;
        }
      }

      const earnedYr = (annualSpend * ownedRate) / 100;
      const maxYr = (annualSpend * marketRate) / 100;

      return {
        bucket: b,
        monthly,
        bestOwned,
        ownedRate,
        bestMarket,
        marketRate,
        earnedYr,
        maxYr,
        missedYr: Math.max(0, maxYr - earnedYr),
      };
    });

    const currentAnnual = rows.reduce((s, r) => s + r.earnedYr, 0);
    const optimalAnnual = rows.reduce((s, r) => s + r.maxYr, 0);

    // Find single best missing card maximizing net annual gain after annual fee
    let topMissing: { card: Card; grossGain: number; netGain: number; applyUrl: string | null } | null = null;
    for (const c of creditCards) {
      if (selectedIds.includes(c.id)) continue;
      let extra = 0;
      for (const row of rows) {
        const candRate = rateForCategory(c, row.bucket.key);
        if (candRate > row.ownedRate) {
          extra += ((row.monthly * 12) * (candRate - row.ownedRate)) / 100;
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

    const totalMonthlySpend = BUCKETS.reduce((s, b) => s + (spends[b.key] ?? 0), 0);
    return {
      rows,
      totalMonthlySpend,
      currentAnnual,
      optimalAnnual,
      missedAnnual: Math.max(0, optimalAnnual - currentAnnual),
      topMissing,
    };
  }, [creditCards, selectedCards, selectedIds, spends]);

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
      <section className="rounded-2xl border border-border bg-surface2 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-accent">Step 1 · No Login Required</span>
            <h2 className="mt-1 text-xl font-extrabold">Apne wallet ke cards chuno (max 6)</h2>
          </div>
          <span className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold text-subtle">
            {selectedCards.length} / 6 selected
          </span>
        </div>

        {/* Popular quick chips */}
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

        {/* Search any card from 197-card catalog */}
        <div className="relative mt-4">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any other card (e.g. Infinia, Regalia, Scapia, Jupiter, Amex)…"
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
      <section className="rounded-2xl border border-border bg-surface2 p-6">
        <span className="text-xs font-bold uppercase tracking-wider text-accent">Step 2 · Monthly Spend</span>
        <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-extrabold">Har mahine kis category pe kitna kharch hota hai?</h2>
          <span className="text-sm font-bold text-subtle">
            Total: {fmtINR(audit.totalMonthlySpend)}/mo
          </span>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          {BUCKETS.map((b) => (
            <div key={b.key}>
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-subtle">{b.label}</span>
                <span className="font-bold text-fg">{fmtINR(spends[b.key] ?? 0)}</span>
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
          className="mt-6 w-full rounded-xl bg-accent px-6 py-3.5 text-sm font-extrabold text-onaccent transition-colors hover:bg-blue sm:w-auto"
        >
          Audit My Credit Card Portfolio →
        </button>
      </section>

      {/* Step 3: Live Results */}
      <section className="rounded-2xl border border-accent/50 bg-surface2 p-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-border bg-surface p-4">
            <div className="text-xs text-muted">Aapke current cards se earning</div>
            <div className="mt-1 text-2xl font-black text-fg">{fmtINR(audit.currentAnnual)}/yr</div>
            <div className="mt-1 text-[11px] text-subtle">
              {selectedCards.length === 0 ? "0 cards selected (0% cashback)" : `${selectedCards.length} cards optimized`}
            </div>
          </div>
          <div className="rounded-xl border border-border bg-surface p-4">
            <div className="text-xs text-muted">Market best possible earning</div>
            <div className="mt-1 text-2xl font-black text-green">{fmtINR(audit.optimalAnnual)}/yr</div>
            <div className="mt-1 text-[11px] text-subtle">Across verified Indian cards</div>
          </div>
          <div className="rounded-xl border border-pink/40 bg-pink/10 p-4">
            <div className="text-xs font-semibold text-pink">Aap har saal miss kar rahe ho</div>
            <div className="mt-1 text-2xl font-black text-pink">{fmtINR(audit.missedAnnual)}/yr</div>
            <div className="mt-1 text-[11px] text-subtle">
              {audited ? "Calculated from your exact spend split" : "Click Audit above or tweak sliders"}
            </div>
          </div>
        </div>

        {/* Category Swipe Map */}
        <div className="mt-6">
          <h3 className="text-base font-extrabold">Category-by-category Swipe Cheat Sheet</h3>
          <div className="mt-3 overflow-x-auto rounded-xl border border-border">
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
                          <span className="ml-1.5 font-bold text-green">({r.marketRate}%)</span>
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
                  ? ` (net +${fmtINR(audit.topMissing.netGain)}/yr after ₹${audit.topMissing.card.annualFee} fee)`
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
                  Apply & Save {fmtINR(audit.topMissing.netGain)}/yr ↗
                </a>
              )}
            </div>
          </div>
        )}

        {/* Pro Statement Upsell */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-5">
          <div>
            <div className="text-sm font-extrabold">Want an audit of your ACTUAL last 3 months bank statements?</div>
            <p className="mt-1 text-xs text-subtle">
              Upload HDFC / SBI / ICICI / Axis CSV or PDF — CardWiz checks every merchant txn, cap limit & hidden devaluations automatically.
            </p>
          </div>
          <Link
            href="/pricing"
            onClick={() => track("audit_pro_upsell_click", { missedAnnual: Math.round(audit.missedAnnual) })}
            className="shrink-0 rounded-xl border border-accent bg-accent/15 px-4 py-2.5 text-xs font-bold text-accent transition-colors hover:bg-accent hover:text-onaccent"
          >
            Unlock Statement Audit (₹49/mo) →
          </Link>
        </div>
      </section>
    </div>
  );
}
