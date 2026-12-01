"use client";

import Link from "next/link";
import { Card, topRate, formatFee, TYPE_LABEL, cardCategories, prettyCategory } from "@/lib/cards";
import { useLang } from "@/contexts/LangContext";
import BankLogo from "@/components/BankLogo";
import { ArrowUpRight } from "lucide-react";

const TYPE_BADGE: Record<Card["type"], string> = {
  cashback: "border border-green/25 bg-green/10 text-green",
  points: "border border-accent/25 bg-accent/10 text-accent",
  miles: "border border-yellow/25 bg-yellow/10 text-yellow",
};

function bestForCategory(card: Card): string | null {
  let best: { rate: number; cat: string } | null = null;
  for (const r of card.rules ?? []) {
    const cat = r.categories?.[0];
    if (cat && (r.effectiveRate ?? 0) > (best?.rate ?? 0)) best = { rate: r.effectiveRate, cat };
  }
  return best?.cat ?? null;
}

export default function CardItem({ card }: { card: Card }) {
  const { t } = useLang();
  const catLabel = (c: string) => {
    const v = t("cat_" + c);
    return v === "cat_" + c ? prettyCategory(c) : v;
  };
  const cats = cardCategories(card).slice(0, 3);
  const bestFor = bestForCategory(card);

  return (
    <Link
      href={`/cards/${card.id}`}
      className="cw-card group flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-fg/35 hover:shadow-lg"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <BankLogo bank={card.bank} name={card.name} size={38} className="mt-0.5 shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-wider text-muted truncate">
                {card.bank} · {card.network}
              </div>
              <h3 className="mt-0.5 text-[15px] font-extrabold leading-snug text-fg group-hover:text-accent">
                {card.name}
              </h3>
            </div>
          </div>
          <ArrowUpRight className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent" />
        </div>

        {/* Hero Metrics Row */}
        <div className="mt-5 flex items-end justify-between border-t border-border/70 pt-4">
          <div>
            <div className="font-mono text-2xl font-extrabold text-green tabular-nums">
              {topRate(card)}%
            </div>
            <div className="text-[11px] font-medium text-muted">
              {t("ci_top_reward")}
            </div>
          </div>
          <div className="text-right">
            <div className="font-mono text-sm font-bold text-fg tabular-nums">{formatFee(card)}</div>
            <div className="text-[11px] text-muted">{t("ci_annual_fee")}</div>
          </div>
        </div>
      </div>

      {/* Reward type + category pills */}
      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${TYPE_BADGE[card.type]}`}>
          {TYPE_LABEL[card.type]}
        </span>
        {bestFor && (
          <span className="rounded-full border border-border bg-bg px-2.5 py-0.5 text-[10px] font-semibold text-fg">
            Best for {catLabel(bestFor)}
          </span>
        )}
        {cats
          .filter((c) => c !== bestFor)
          .slice(0, 1)
          .map((c) => (
            <span
              key={c}
              className="rounded-full border border-border bg-bg px-2.5 py-0.5 text-[10px] text-subtle"
            >
              {prettyCategory(c)}
            </span>
          ))}
      </div>
    </Link>
  );
}
