"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { cardApplyUrl } from "@/lib/affiliate";
import { track } from "@/lib/analytics";

type LoungeRule = {
  id: string;
  name: string;
  bank: string;
  quarterSpendReq: number;
  domesticPerQtr: string;
  intlSummary: string;
  notes: string;
};

const LOUNGE_RULES: LoungeRule[] = [
  {
    id: "hdfc-millennia",
    name: "HDFC Millennia",
    bank: "HDFC",
    quarterSpendReq: 100000,
    domesticPerQtr: "1 free / quarter (milestone)",
    intlSummary: "None",
    notes: "HDFC revised Millennia lounge to milestone voucher on ₹1,00,000 quarterly spend (no direct swipe free access).",
  },
  {
    id: "hdfc-regalia-gold",
    name: "HDFC Regalia Gold",
    bank: "HDFC",
    quarterSpendReq: 0,
    domesticPerQtr: "12 / calendar year (no spend lock)",
    intlSummary: "6 / year via Priority Pass",
    notes: "Zero quarterly spend condition on Regalia Gold (unlike older Regalia / Millennia cards).",
  },
  {
    id: "hdfc-infinia",
    name: "HDFC Infinia Metal",
    bank: "HDFC",
    quarterSpendReq: 0,
    domesticPerQtr: "Unlimited (no spend lock)",
    intlSummary: "Unlimited via Priority Pass",
    notes: "Complimentary unlimited domestic + international airport lounge access.",
  },
  {
    id: "icici-coral",
    name: "ICICI Coral / Platinum",
    bank: "ICICI",
    quarterSpendReq: 75000,
    domesticPerQtr: "1 / quarter",
    intlSummary: "None",
    notes: "ICICI requires ₹75,000 spend in the preceding calendar quarter to unlock next quarter domestic lounge.",
  },
  {
    id: "icici-sapphiro",
    name: "ICICI Sapphiro",
    bank: "ICICI",
    quarterSpendReq: 75000,
    domesticPerQtr: "4 / quarter",
    intlSummary: "2 / year via Priority Pass",
    notes: "Requires ₹75,000 previous-quarter spend for domestic lounge access.",
  },
  {
    id: "axis-atlas",
    name: "Axis Atlas",
    bank: "Axis",
    quarterSpendReq: 0,
    domesticPerQtr: "8 to 18 / year (by milestone tier)",
    intlSummary: "4 to 12 / year",
    notes: "Silver tier starts with 8 domestic + 4 international visits with no ₹50k quarterly block.",
  },
  {
    id: "flipkart-axis",
    name: "Flipkart Axis Bank / Axis ACE",
    bank: "Axis",
    quarterSpendReq: 50000,
    domesticPerQtr: "4 / year",
    intlSummary: "None",
    notes: "Axis spend-based criteria: ₹50,000 spend in the preceding 3 calendar months.",
  },
  {
    id: "sbi-cashback",
    name: "SBI Cashback",
    bank: "SBI",
    quarterSpendReq: 9999999,
    domesticPerQtr: "0 (discontinued)",
    intlSummary: "None",
    notes: "Domestic lounge access was removed on SBI Cashback; pair it with Scapia or AU Ixigo.",
  },
  {
    id: "tataneu-infinity-hdfc",
    name: "Tata Neu Infinity HDFC",
    bank: "HDFC",
    quarterSpendReq: 50000,
    domesticPerQtr: "2 / quarter (milestone)",
    intlSummary: "1 / quarter (Visa / Diners)",
    notes: "₹50,000 quarterly spend unlocks 2 domestic lounge vouchers per quarter.",
  },
  {
    id: "scapia-federal",
    name: "Scapia Federal",
    bank: "Federal Bank",
    quarterSpendReq: 10000,
    domesticPerQtr: "Unlimited (on ₹10k Visa / ₹15k RuPay monthly spend)",
    intlSummary: "0% forex markup abroad",
    notes: "Only ₹10,000 spend in previous billing cycle unlocks unlimited domestic airport lounges + free airport shopping perks.",
  },
  {
    id: "ixigo-au",
    name: "AU Ixigo RuPay",
    bank: "AU Small Finance Bank",
    quarterSpendReq: 20000,
    domesticPerQtr: "2 / quarter (16/yr railway + airport)",
    intlSummary: "1 / year Priority Pass",
    notes: "Lifetime free travel card — ₹20,000 spend per quarter unlocks airport lounges.",
  },
];

const UPGRADE_CARDS = [
  { id: "scapia-federal", name: "Scapia Federal", bank: "Federal Bank", badge: "Lifetime Free · Just ₹10k/mo for Unlimited" },
  { id: "ixigo-au", name: "AU Ixigo RuPay", bank: "AU Small Finance Bank", badge: "Lifetime Free · Flight & Train Lounges" },
  { id: "hdfc-regalia-gold", name: "HDFC Regalia Gold", bank: "HDFC", badge: "Zero Spend Lock · 12 Dom + 6 Intl" },
  { id: "axis-atlas", name: "Axis Atlas", bank: "Axis", badge: "Travel Miles + International Lounges" },
];

const fmtINR = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

export default function LoungeCheckerClient() {
  const [selectedId, setSelectedId] = useState("icici-coral");
  const [quarterSpend, setQuarterSpend] = useState(42000);

  const rule = useMemo(
    () => LOUNGE_RULES.find((r) => r.id === selectedId) ?? LOUNGE_RULES[0],
    [selectedId],
  );

  const status = useMemo(() => {
    if (rule.quarterSpendReq >= 9999999) {
      return {
        kind: "removed" as const,
        title: "Lounge Access Not Included on This Card",
        shortfall: 0,
      };
    }
    if (rule.quarterSpendReq === 0) {
      return {
        kind: "unlocked" as const,
        title: "Eligible! Zero Spend Lock on This Card",
        shortfall: 0,
      };
    }
    const diff = rule.quarterSpendReq - quarterSpend;
    if (diff <= 0) {
      return {
        kind: "unlocked" as const,
        title: "Eligible for Current / Next Quarter Lounge!",
        shortfall: 0,
      };
    }
    return {
      kind: "locked" as const,
      title: `Short by ${fmtINR(diff)} — Airport Entry Will Be Charged ₹2+ / Full Fee`,
      shortfall: diff,
    };
  }, [rule, quarterSpend]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-surface2 p-6 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
              1. Apna Credit Card Select Karo
            </label>
            <select
              value={selectedId}
              onChange={(e) => {
                const nextId = e.target.value;
                setSelectedId(nextId);
                track("lounge_check", { cardId: nextId, quarterSpend });
              }}
              className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm font-semibold text-fg focus:border-accent focus:outline-none"
            >
              {LOUNGE_RULES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.bank})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
              2. Pichle 3 Months / Quarter Spend (₹)
            </label>
            <input
              type="number"
              min={0}
              step={5000}
              value={quarterSpend}
              onChange={(e) => {
                const val = Math.max(0, Number(e.target.value) || 0);
                setQuarterSpend(val);
                track("lounge_check", { cardId: selectedId, quarterSpend: val });
              }}
              className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm font-bold text-fg focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        {/* Result banner */}
        <div
          className={`rounded-2xl border p-5 ${
            status.kind === "unlocked"
              ? "border-green/40 bg-green/10"
              : status.kind === "locked"
                ? "border-yellow/40 bg-yellow/10"
                : "border-pink/40 bg-pink/10"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`text-sm font-extrabold ${
                status.kind === "unlocked" ? "text-green" : status.kind === "locked" ? "text-yellow" : "text-pink"
              }`}
            >
              {status.kind === "unlocked" ? "✅ " : status.kind === "locked" ? "⚠️ " : "❌ "}
              {status.title}
            </span>
            <Link href={`/cards/${rule.id}`} className="text-xs font-bold text-accent hover:underline">
              Card Details →
            </Link>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3 text-xs">
            <div className="rounded-xl border border-border bg-surface p-3">
              <div className="text-muted">Spend Requirement</div>
              <div className="mt-1 font-bold text-fg">
                {rule.quarterSpendReq >= 9999999
                  ? "No Lounge"
                  : rule.quarterSpendReq === 0
                    ? "₹0 (No Lock)"
                    : `${fmtINR(rule.quarterSpendReq)} / qtr`}
              </div>
            </div>
            <div className="rounded-xl border border-border bg-surface p-3">
              <div className="text-muted">Domestic Access</div>
              <div className="mt-1 font-bold text-fg">{rule.domesticPerQtr}</div>
            </div>
            <div className="rounded-xl border border-border bg-surface p-3">
              <div className="text-muted">International Access</div>
              <div className="mt-1 font-bold text-fg">{rule.intlSummary}</div>
            </div>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-subtle">{rule.notes}</p>
        </div>
      </div>

      {/* Zero-spend / Easy-unlock Upgrade Cards */}
      <div className="rounded-2xl border border-border bg-surface2 p-6">
        <h2 className="text-lg font-extrabold">
          Airport Gate Pe Reject Nahi Hona? Easy-Lounge Cards ({new Date().getFullYear()})
        </h2>
        <p className="mt-1 text-xs text-subtle">
          Yeh cards ₹0 quarterly block ya sirf ₹10k–₹20k spend par confirmed domestic & international lounges dete hain:
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {UPGRADE_CARDS.map((u) => {
            const url = cardApplyUrl(u.bank, u.id);
            return (
              <div
                key={u.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4"
              >
                <div className="min-w-0">
                  <Link href={`/cards/${u.id}`} className="font-bold text-fg hover:text-accent">
                    {u.name}
                  </Link>
                  <div className="mt-0.5 text-[11px] text-green font-semibold">{u.badge}</div>
                </div>
                {url && (
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      track("affiliate_outbound_click", {
                        partner: "inrdeals",
                        placement: "lounge_checker",
                        cardId: u.id,
                      })
                    }
                    className="shrink-0 rounded-xl bg-accent px-3.5 py-2 text-xs font-bold text-onaccent hover:bg-blue"
                  >
                    Apply ↗
                  </a>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
