"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { track } from "@/lib/analytics";
import { type Card, TYPE_LABEL } from "@/lib/cards";
import { rateForCategory } from "@/lib/best-cards";
import { useLang } from "@/contexts/LangContext";
import AnimatedNumber from "@/components/motion/AnimatedNumber";
import BankLogo from "@/components/BankLogo";
import { ShoppingBag, Utensils, Fuel, Plane, Globe, ArrowRight } from "lucide-react";

const PLATFORMS: { category: string; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
  { category: "amazon", label: "Amazon", Icon: ShoppingBag },
  { category: "flipkart", label: "Flipkart", Icon: ShoppingBag },
  { category: "food_delivery", label: "Swiggy / Zomato", Icon: Utensils },
  { category: "dining", label: "Dining", Icon: Utensils },
  { category: "fuel", label: "Fuel", Icon: Fuel },
  { category: "travel", label: "Travel", Icon: Plane },
  { category: "online_shopping", label: "Online", Icon: Globe },
];

const MIN = 500;
const MAX = 50000;
const fmt = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
const shortCardName = (name: string) =>
  name.replace(/\s*(Credit|Debit)\s*Card$/i, "").replace(/\s*Card$/i, "").trim();

export default function SavingsCalculator({ cards }: { cards: Card[] }) {
  const { t } = useLang();
  const [category, setCategory] = useState("amazon");
  const [amount, setAmount] = useState(10000);

  const ranked = cards
    .map((c) => {
      const rate = rateForCategory(c, category);
      return { card: c, rate, reward: (amount * rate) / 100 };
    })
    .sort((a, b) => b.reward - a.reward)
    .slice(0, 4);

  const top = ranked[0];
  const second = ranked[1];
  const delta = top && second ? top.reward - second.reward : 0;

  return (
    <div className="cw-card w-full rounded-3xl p-5 sm:p-6 text-left">
      <div className="flex items-center justify-between border-b border-border pb-3.5">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted">Instant Estimator</span>
          <h2 className="text-base font-extrabold text-fg">{t("sc_h").replace("💳 ", "")}</h2>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-green/25 bg-green/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-green">
          <span className="h-1.5 w-1.5 rounded-full bg-green animate-pulse motion-reduce:animate-none" />
          {t("sc_live")}
        </span>
      </div>

      {/* Platform pills */}
      <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="Platform">
        {PLATFORMS.map(({ category: cat, label, Icon }) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategory(cat);
                track("calc_platform", { platform: cat });
              }}
              aria-pressed={active}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
                active
                  ? "bg-obsidian text-white shadow-xs"
                  : "border border-border bg-bg text-subtle hover:border-fg/30 hover:text-fg"
              }`}
            >
              <Icon className="h-3 w-3" />
              {label}
            </button>
          );
        })}
      </div>

      {/* Spend Slider */}
      <div className="mt-5 rounded-2xl border border-border bg-bg/70 px-4 py-3">
        <div className="flex items-center justify-between text-xs">
          <label htmlFor="calc-amount" className="font-semibold text-subtle">
            {t("sc_how_much")}
          </label>
          <span className="font-mono text-base font-extrabold text-fg tabular-nums">{fmt(amount)}</span>
        </div>
        <input
          id="calc-amount"
          type="range"
          min={MIN}
          max={MAX}
          step={500}
          value={amount}
          onChange={(e) => setAmount(Number(e.target.value))}
          aria-valuetext={fmt(amount)}
          className="mt-2.5 w-full cursor-pointer accent-[#0B0F17]"
        />
      </div>

      {/* Ranked Cards */}
      <div className="mt-4 space-y-2">
        <AnimatePresence initial={false}>
          {ranked.map((r, i) => (
            <motion.div
              key={r.card.id}
              layout
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.22 }}
              className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 transition-colors ${
                i === 0
                  ? "border-green/40 bg-green/[0.06] ring-1 ring-green/15"
                  : "border-border bg-surface"
              }`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <BankLogo bank={r.card.bank} name={r.card.name} size={30} />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    {i === 0 && (
                      <span className="rounded bg-green px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-white">
                        Best
                      </span>
                    )}
                    <span className="truncate text-xs font-bold text-fg">{r.card.name}</span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-muted">
                    {r.rate}% · {TYPE_LABEL[r.card.type]}
                  </div>
                </div>
              </div>
              <AnimatedNumber
                value={r.reward}
                format={fmt}
                className={`shrink-0 font-mono text-sm font-extrabold tabular-nums ${i === 0 ? "text-green" : "text-fg"}`}
              />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {top && delta > 0 && (
        <p className="mt-3 text-xs font-medium text-subtle">
          {t("sc_more", {
            card: shortCardName(top.card.name),
            amt: fmt(delta),
            spend: fmt(amount),
          })}
        </p>
      )}

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-3.5">
        <p className="text-[11px] text-muted">{t("sc_estimate")}</p>
        <Link
          href="/cards"
          className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-accent hover:underline"
        >
          <span>All {cards.length > 0 ? "195+" : ""} cards</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
