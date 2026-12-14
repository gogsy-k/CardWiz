"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { track } from "@/lib/analytics";
import { type Card, TYPE_LABEL, getCards } from "@/lib/cards";
import ApplyLink from "@/components/ApplyLink";
import { MERCHANTS, rewardFor, isEverydayCard } from "@/lib/which-card";
import { useLang } from "@/contexts/LangContext";
import AnimatedNumber from "@/components/motion/AnimatedNumber";
import BankLogo from "@/components/BankLogo";
import { ShoppingBag, Utensils, Fuel, Train, Globe, ShoppingBasket, ArrowRight } from "lucide-react";

// Merchant pills: ids from lib/which-card's MERCHANTS (brand-aware rates).
const PLATFORMS: { id: string; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "amazon", label: "Amazon", Icon: ShoppingBag },
  { id: "flipkart", label: "Flipkart", Icon: ShoppingBag },
  { id: "swiggy", label: "Swiggy", Icon: Utensils },
  { id: "zomato", label: "Zomato", Icon: Utensils },
  { id: "blinkit", label: "Blinkit", Icon: ShoppingBasket },
  { id: "fuel", label: "Fuel", Icon: Fuel },
  { id: "irctc", label: "IRCTC", Icon: Train },
  { id: "online", label: "Online", Icon: Globe },
];

const MIN = 500;
const MAX = 50000;
const fmt = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
const shortCardName = (name: string) =>
  name.replace(/\s*(Credit|Debit)\s*Card$/i, "").replace(/\s*Card$/i, "").trim();

export default function SavingsCalculator({ cards }: { cards: Card[] }) {
  const { t } = useLang();
  const [merchantId, setMerchantId] = useState("amazon");
  const [amount, setAmount] = useState(10000);
  // Start with the curated cards baked into the page, then rank the whole
  // catalog once it loads in the browser.
  const [catalog, setCatalog] = useState<Card[]>([]);
  useEffect(() => {
    getCards().then(setCatalog).catch(() => {});
  }, []);

  const merchant = MERCHANTS.find((m) => m.id === merchantId) ?? MERCHANTS[0];
  const pool = useMemo(() => (catalog.length ? catalog : cards).filter(isEverydayCard), [catalog, cards]);

  const ranked = pool
    .map((c) => {
      const r = rewardFor(c, merchant, amount);
      return { card: c, rate: r.rate, reward: r.reward, capped: r.capped };
    })
    .sort((a, b) => b.reward - a.reward || (a.card.annualFee ?? 0) - (b.card.annualFee ?? 0))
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
        {PLATFORMS.map(({ id, label, Icon }) => {
          const active = merchantId === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setMerchantId(id);
                track("calc_platform", { platform: id });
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
                    {r.capped ? " · capped" : ""}
                    {(r.card.annualFee ?? 0) > 0 ? ` · fee ₹${r.card.annualFee.toLocaleString("en-IN")}/yr` : " · no annual fee"}
                  </div>
                </div>
              </div>
              <div className="flex shrink-0 flex-col items-end">
                <AnimatedNumber
                  value={r.reward}
                  format={fmt}
                  className={`font-mono text-sm font-extrabold tabular-nums ${i === 0 ? "text-green" : "text-fg"}`}
                />
                <ApplyLink
                  bank={r.card.bank}
                  cardId={r.card.id}
                  placement="home_calculator"
                  className="mt-0.5 text-[10px] font-bold text-accent hover:underline"
                />
              </div>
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
          href="/which-card"
          onClick={() => track("calc_to_which_card", { merchant: merchantId })}
          className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-accent hover:underline"
        >
          <span>{t("sc_mine")}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
