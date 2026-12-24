"use client";

import { motion, useReducedMotion } from "motion/react";
import CountUp from "@/components/motion/CountUp";
import BankLogo from "@/components/BankLogo";
import VisualCreditCard from "@/components/VisualCreditCard";
import { track } from "@/lib/analytics";

type Stat = { value: string; label: string; countTo?: number; suffix?: string };

const container = { hidden: {}, show: { transition: { staggerChildren: 0.05, delayChildren: 0.02 } } };
const item = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] as const } },
};

/** 2-Column Executive Card Header with brushed metallic VisualCreditCard preview + KPI tiles. */
export default function CardDetailHeader({
  cardType,
  bank,
  network,
  name,
  stats,
  feeWaiverSpend,
  cardId,
  applyHref,
}: {
  cardType: string;
  bank: string;
  network: string;
  name: string;
  stats: Stat[];
  feeWaiverSpend: number;
  cardId?: string;
  applyHref?: string | null;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className="cw-card mt-4 rounded-3xl p-6 sm:p-8"
      variants={container}
      initial={reduce ? "show" : "hidden"}
      animate="show"
    >
      <div className="grid items-center gap-8 lg:grid-cols-12">
        {/* Left: Metallic Card Visual */}
        <motion.div variants={item} className="lg:col-span-5">
          <VisualCreditCard
            name={name}
            bank={bank}
            network={network}
            rateText={stats[0]?.value}
            feeText={stats[1]?.value}
          />
        </motion.div>

        {/* Right: Metadata & KPI Grid */}
        <div className="lg:col-span-7">
          <motion.div variants={item} className="flex flex-wrap items-center gap-2.5">
            <BankLogo bank={bank} name={name} size={36} />
            <span className="rounded-full bg-obsidian px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
              {cardType}
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-muted">
              {bank} · {network}
            </span>
          </motion.div>

          <motion.h1 variants={item} className="mt-3 text-2xl font-extrabold text-fg sm:text-3xl lg:text-4xl">
            {name}
          </motion.h1>

          <div className="mt-6 grid grid-cols-2 gap-3">
            {stats.map((s) => (
              <motion.div
                key={s.label}
                variants={item}
                className="min-w-0 rounded-2xl border border-border bg-bg/70 p-3.5"
              >
                {s.countTo != null ? (
                  <CountUp
                    to={s.countTo}
                    suffix={s.suffix ?? ""}
                    className="tabular-nums text-lg font-extrabold text-green sm:text-xl"
                  />
                ) : (
                  <div className="break-words tabular-nums text-base font-extrabold leading-snug text-fg sm:text-lg">
                    {s.value.replace(/\//g, "/\u200B")}
                  </div>
                )}
                <div className="mt-0.5 text-[11px] font-medium text-muted">{s.label}</div>
              </motion.div>
            ))}
          </div>

          {feeWaiverSpend > 0 && (
            <motion.div
              variants={item}
              className="mt-4 inline-flex items-center gap-2 rounded-full border border-green/25 bg-green/10 px-3.5 py-1.5 text-xs font-semibold text-green"
            >
              Annual fee waived on ₹{feeWaiverSpend.toLocaleString("en-IN")}/year spend
            </motion.div>
          )}

          {applyHref && (
            <motion.div variants={item} className="mt-5 flex flex-wrap items-center gap-3">
              <a
                href={applyHref}
                target="_blank"
                rel="sponsored noopener noreferrer"
                onClick={() => track("affiliate_outbound_click", { cardId, bank, placement: "card_header" })}
                className="inline-flex items-center gap-2 rounded-xl bg-accent px-6 py-3 text-sm font-bold text-onaccent transition-colors hover:bg-blue"
              >
                Apply on {bank}&apos;s site ↗
              </a>
              <a href="/statement-check" className="text-sm font-semibold text-subtle underline-offset-4 hover:text-fg hover:underline">
                Is it right for my spends?
              </a>
              <a href="/how-we-make-money" className="text-xs font-medium text-muted underline-offset-4 hover:text-fg hover:underline">
                How we earn
              </a>
            </motion.div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
