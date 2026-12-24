"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Card } from "@/lib/cards";
import { prettyCategory } from "@/lib/cards";
import { track } from "@/lib/analytics";

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

type Row = { key: string; label: string; rate: number; cap: number | null; note?: string };

/** Up to 4 of the card's reward rules (highest rate first) plus "everything else" at the base rate. */
function rowsFor(card: Card): Row[] {
  const rules = (card.rules ?? [])
    .filter((r) => r.effectiveRate > 0)
    .sort((a, b) => b.effectiveRate - a.effectiveRate)
    .slice(0, 4);
  const rows: Row[] = rules.map((r, i) => {
    const cats = r.categories.map((c) => prettyCategory(c));
    const label = cats.length > 3 ? `${cats.slice(0, 3).join(", ")} +${cats.length - 3}` : cats.join(", ");
    return {
      key: `r${i}`,
      label: label || "Bonus spends",
      rate: r.effectiveRate,
      cap: r.monthlyCapValue && r.monthlyCapValue > 0 ? r.monthlyCapValue : null,
      note: /top\s+\d+/i.test(r.rawRate || "") ? "Applies to your top categories each month" : undefined,
    };
  });
  rows.push({
    key: "base",
    label: "Everything else",
    rate: card.baseRate ?? 0,
    cap: card.baseMonthlyCapValue && card.baseMonthlyCapValue > 0 ? card.baseMonthlyCapValue : null,
  });
  return rows;
}

/**
 * "What it pays on your spends": the reader types a monthly spend for each of the
 * card's reward groups and sees the monthly reward after caps, the yearly total,
 * and what is left after the annual fee (or the fee waiver).
 */
export default function CardSpendCheck({ card }: { card: Card }) {
  const rows = useMemo(() => rowsFor(card), [card]);
  const [spend, setSpend] = useState<Record<string, number>>(() =>
    Object.fromEntries(rows.map((r, i) => [r.key, i === 0 && r.key !== "base" ? 5000 : r.key === "base" ? 10000 : 0])),
  );
  const [touched, setTouched] = useState(false);

  const perRow = rows.map((r) => {
    const s = Math.max(0, spend[r.key] || 0);
    const raw = (s * r.rate) / 100;
    const earn = r.cap != null ? Math.min(raw, r.cap) : raw;
    return { ...r, spend: s, earn, capped: r.cap != null && raw > r.cap };
  });
  const monthly = perRow.reduce((a, r) => a + r.earn, 0);
  const monthlySpend = perRow.reduce((a, r) => a + r.spend, 0);
  const yearly = monthly * 12;
  const fee = card.annualFee ?? 0;
  // Debit cards with no fee in our data: the bank sets a yearly charge we don't track.
  const feeUnlisted = card.cardType === "debit" && !card.annualFee;
  const waived = fee > 0 && card.feeWaiverSpend > 0 && monthlySpend * 12 >= card.feeWaiverSpend;
  const feePaid = waived ? 0 : fee;
  const net = yearly - feePaid;

  const onChange = (key: string, value: string) => {
    const n = Number(value.replace(/[^0-9]/g, ""));
    setSpend((s) => ({ ...s, [key]: Number.isFinite(n) ? Math.min(n, 10000000) : 0 }));
    if (!touched) {
      setTouched(true);
      track("card_spend_check_used", { cardId: card.id });
    }
  };

  return (
    <section aria-label={`What ${card.name} pays on your spends`} className="cw-card mt-6 rounded-2xl p-5">
      <h2 className="text-xl font-extrabold">What it pays on your spends</h2>
      <p className="mt-1 text-sm text-muted">Type what you spend in a month. Rewards are worked out after each monthly cap.</p>

      <div className="mt-4 space-y-2.5">
        {perRow.map((r) => (
          <label key={r.key} className="flex items-center gap-3 rounded-xl border border-border bg-surface2 p-3">
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-fg">{r.label}</span>
              <span className="block text-xs text-muted">
                {r.rate}%{r.cap != null ? ` · cap ${inr(r.cap)} a month` : ""}
                {r.note ? ` · ${r.note}` : ""}
              </span>
            </span>
            <span className="flex items-center rounded-lg border border-border bg-surface px-2.5 focus-within:border-accent">
              <span className="text-sm text-muted">₹</span>
              <input
                inputMode="numeric"
                aria-label={`Monthly spend on ${r.label}`}
                value={r.spend ? r.spend.toLocaleString("en-IN") : ""}
                placeholder="0"
                onChange={(e) => onChange(r.key, e.target.value)}
                className="w-24 bg-transparent py-2 pl-1 text-right text-sm font-semibold text-fg outline-none tabular-nums"
              />
            </span>
            <span className="w-20 shrink-0 text-right text-sm font-bold tabular-nums text-green">
              {inr(r.earn)}
              {r.capped && <span className="block text-[10px] font-semibold text-yellow">capped</span>}
            </span>
          </label>
        ))}
      </div>

      <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-surface2 p-3">
          <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">A month</dt>
          <dd className="mt-0.5 text-lg font-black tabular-nums text-fg">{inr(monthly)}</dd>
        </div>
        <div className="rounded-xl bg-surface2 p-3">
          <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">A year</dt>
          <dd className="mt-0.5 text-lg font-black tabular-nums text-fg">{inr(yearly)}</dd>
        </div>
        <div className="rounded-xl bg-surface2 p-3">
          <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">{feeUnlisted ? "Before bank fee" : "After fee"}</dt>
          <dd className={`mt-0.5 text-lg font-black tabular-nums ${net >= 0 ? "text-green" : "text-pink"}`}>{inr(net)}</dd>
        </div>
      </dl>
      <p className="mt-3 text-sm text-subtle">
        {feeUnlisted
          ? `This is before ${card.bank}'s yearly maintenance charge, which the bank sets.`
          : fee === 0
          ? "No annual fee, so you keep all of it."
          : waived
            ? `The ${inr(fee)} fee is waived at this spend (${inr(card.feeWaiverSpend)} a year).`
            : `Includes the ${inr(fee)} annual fee${card.feeWaiverSpend ? `, which is waived if you spend ${inr(card.feeWaiverSpend)} in a year` : ""}.`}{" "}
        <Link href="/statement-check" className="font-semibold text-accent hover:underline">
          Check against your real statement
        </Link>
      </p>
    </section>
  );
}
