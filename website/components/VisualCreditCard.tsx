import React from "react";

export type CardFinish = "obsidian" | "emerald" | "sapphire" | "gold" | "crimson";

function resolveFinish(bank: string, name: string): CardFinish {
  const s = `${bank} ${name}`.toLowerCase();
  if (s.includes("swiggy") || s.includes("zomato") || s.includes("airtel") || s.includes("axis")) return "crimson";
  if (s.includes("cashback") || s.includes("emerald") || s.includes("scapia")) return "emerald";
  if (s.includes("gold") || s.includes("infinia") || s.includes("regalia") || s.includes("magnus")) return "gold";
  if (s.includes("icici") || s.includes("hdfc") || s.includes("sbi") || s.includes("idfc")) return "sapphire";
  return "obsidian";
}

const FINISH_GRADIENT: Record<CardFinish, string> = {
  obsidian: "bg-[linear-gradient(135deg,#0B0F17_0%,#1E293B_55%,#0F172A_100%)] text-white",
  sapphire: "bg-[linear-gradient(135deg,#0F172A_0%,#1E3A8A_55%,#1D4ED8_100%)] text-white",
  emerald: "bg-[linear-gradient(135deg,#064E3B_0%,#047857_55%,#065F46_100%)] text-white",
  gold: "bg-[linear-gradient(135deg,#1C1917_0%,#451A03_50%,#92400E_100%)] text-amber-50",
  crimson: "bg-[linear-gradient(135deg,#18181B_0%,#4C0519_55%,#881337_100%)] text-white",
};

/**
 * Architectural metallic credit card renderer — replaces raw emoji boxes with
 * bank-matched physical card aesthetics (EMV chip, contactless waves, network badge).
 */
export default function VisualCreditCard({
  name,
  bank,
  network,
  rateText,
  feeText,
  finish,
  compact = false,
  className = "",
}: {
  name: string;
  bank: string;
  network?: string;
  rateText?: string;
  feeText?: string;
  finish?: CardFinish;
  compact?: boolean;
  className?: string;
}) {
  const tone = finish ?? resolveFinish(bank, name);
  const net = (network || "VISA").split("/")[0].trim().toUpperCase();

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-white/15 shadow-xl ${FINISH_GRADIENT[tone]} ${
        compact ? "p-4" : "aspect-[1.586/1] p-5 sm:p-6 flex flex-col justify-between"
      } ${className}`}
    >
      {/* Metallic specular reflection */}
      <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/10 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-10 -left-10 h-36 w-36 rounded-full bg-emerald-400/10 blur-2xl" />

      {/* Top Row: Bank + Reward Pill */}
      <div className="relative flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/70 truncate">{bank}</div>
          {compact && <div className="mt-0.5 text-sm font-extrabold leading-snug text-white truncate">{name}</div>}
        </div>
        {rateText && (
          <span className="shrink-0 rounded-full border border-emerald-300/30 bg-emerald-400/15 px-2.5 py-0.5 tabular-nums text-[11px] font-bold text-emerald-200">
            {rateText}
          </span>
        )}
      </div>

      {/* Middle Row: Brushed EMV Chip + Contactless NFC */}
      {!compact && (
        <div className="relative my-2 flex items-center gap-3">
          <div className="h-8 w-11 rounded-md border border-amber-200/40 bg-[linear-gradient(135deg,#FDE68A_0%,#D97706_100%)] shadow-inner">
            <div className="grid h-full w-full grid-cols-3 grid-rows-2 opacity-35">
              <div className="border-r border-b border-amber-950" />
              <div className="border-r border-b border-amber-950" />
              <div className="border-b border-amber-950" />
              <div className="border-r border-amber-950" />
              <div className="border-r border-amber-950" />
              <div />
            </div>
          </div>
          <svg className="h-5 w-5 text-white/60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M8.5 16.5a6.5 6.5 0 0 1 0-9" strokeLinecap="round" />
            <path d="M12 19a10 10 0 0 1 0-14" strokeLinecap="round" />
            <path d="M15.5 21.5a13.5 13.5 0 0 1 0-19" strokeLinecap="round" />
          </svg>
        </div>
      )}

      {/* Bottom Row: Cardholder title + Network mark */}
      <div className={`relative flex items-end justify-between gap-2 ${compact ? "mt-3" : ""}`}>
        <div className="min-w-0">
          {!compact && <div className="text-sm sm:text-base font-extrabold leading-tight text-white truncate">{name}</div>}
          <div className="mt-1 tabular-nums text-[10px] sm:text-[11px] tracking-wider text-white/65 truncate">
            {compact ? "•••• 4820" : "•••• •••• •••• 4820"}
            {feeText ? ` · ${feeText}` : ""}
          </div>
        </div>
        <span className="shrink-0 tabular-nums text-xs font-black tracking-wider text-white/90">{net}</span>
      </div>
    </div>
  );
}
