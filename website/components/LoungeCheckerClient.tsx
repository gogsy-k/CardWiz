"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { cardApplyUrl } from "@/lib/affiliate";
import { track } from "@/lib/analytics";
import ShareResultBar from "@/components/ShareResultBar";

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
    notes: "HDFC moved Millennia lounge access to a milestone voucher unlocked on ₹1,00,000 quarterly spend (no direct walk-in free swipe).",
  },
  {
    id: "hdfc-regalia-gold",
    name: "HDFC Regalia Gold",
    bank: "HDFC",
    quarterSpendReq: 0,
    domesticPerQtr: "12 / calendar year (no spend lock)",
    intlSummary: "6 / year via Priority Pass",
    notes: "Zero quarterly spend condition on Regalia Gold (unlike older Regalia and Millennia cards).",
  },
  {
    id: "hdfc-infinia",
    name: "HDFC Infinia Metal",
    bank: "HDFC",
    quarterSpendReq: 0,
    domesticPerQtr: "Unlimited (no spend lock)",
    intlSummary: "Unlimited via Priority Pass",
    notes: "Complimentary unlimited domestic and international airport lounge access with no quarterly threshold.",
  },
  {
    id: "icici-coral",
    name: "ICICI Coral / Platinum",
    bank: "ICICI",
    quarterSpendReq: 75000,
    domesticPerQtr: "1 / quarter",
    intlSummary: "None",
    notes: "ICICI requires ₹75,000 spend in the preceding calendar quarter to unlock next quarter domestic lounge entry.",
  },
  {
    id: "icici-sapphiro",
    name: "ICICI Sapphiro",
    bank: "ICICI",
    quarterSpendReq: 75000,
    domesticPerQtr: "4 / quarter",
    intlSummary: "2 / year via Priority Pass",
    notes: "Requires ₹75,000 previous-quarter spend for complimentary domestic lounge access.",
  },
  {
    id: "axis-atlas",
    name: "Axis Atlas",
    bank: "Axis",
    quarterSpendReq: 0,
    domesticPerQtr: "8 to 18 / year (by milestone tier)",
    intlSummary: "4 to 12 / year",
    notes: "Silver tier starts with 8 domestic + 4 international visits with no ₹50k quarterly spend block.",
  },
  {
    id: "flipkart-axis",
    name: "Flipkart Axis Bank / Axis ACE",
    bank: "Axis",
    quarterSpendReq: 50000,
    domesticPerQtr: "4 / year",
    intlSummary: "None",
    notes: "Axis spend-based rule requires ₹50,000 spend in the preceding 3 calendar months.",
  },
  {
    id: "sbi-cashback",
    name: "SBI Cashback",
    bank: "SBI",
    quarterSpendReq: 9999999,
    domesticPerQtr: "0 (discontinued)",
    intlSummary: "None",
    notes: "Domestic lounge access was discontinued on SBI Cashback; pair it with Scapia or IDFC FIRST Wealth.",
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
    quarterSpendReq: 20000,
    domesticPerQtr: "Unlimited (on ₹20,000 billing-cycle spend)",
    intlSummary: "0% forex markup abroad",
    notes: "Spending ₹20,000 or more in the preceding billing cycle (pooled across Visa & RuPay variants) unlocks unlimited domestic airport lounges.",
  },
  {
    id: "au-vetta",
    name: "AU Bank Vetta",
    bank: "AU Small Finance Bank",
    quarterSpendReq: 0,
    domesticPerQtr: "4 / quarter (no spend lock)",
    intlSummary: "1 / quarter via Priority Pass",
    notes: "AU Bank Vetta includes complimentary domestic & railway lounge access without the ₹50k–₹75k quarterly spend lock.",
  },
  {
    id: "idfc-first-wealth",
    name: "IDFC FIRST Wealth",
    bank: "IDFC FIRST",
    quarterSpendReq: 20000,
    domesticPerQtr: "2 / quarter",
    intlSummary: "2 / quarter via DreamFolks",
    notes: "Lifetime free card — ₹20,000 spend in a month unlocks lounge access for the following month.",
  },
];

const UPGRADE_CARDS = [
  { id: "scapia-federal", name: "Scapia Federal", bank: "Federal Bank", badge: "Lifetime Free · Unlimited from ₹20k/cycle" },
  { id: "idfc-first-wealth", name: "IDFC FIRST Wealth", bank: "IDFC FIRST", badge: "Lifetime Free · Domestic + Intl Lounges" },
  { id: "hdfc-regalia-gold", name: "HDFC Regalia Gold", bank: "HDFC", badge: "Zero Spend Lock · 12 Dom + 6 Intl" },
  { id: "au-vetta", name: "AU Bank Vetta", bank: "AU Small Finance Bank", badge: "4 Domestic / Qtr + Priority Pass" },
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
      title: `Short by ${fmtINR(diff)} — Gate Entry Will Be Declined / Charged Full Fee`,
      shortfall: diff,
    };
  }, [rule, quarterSpend]);

  return (
    <div className="space-y-6">
      <div className="cw-card rounded-3xl p-6 sm:p-7 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
              1. Select Your Credit Card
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
              2. Previous 3 Months / Quarter Spend (₹)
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
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span
              className={`text-sm font-extrabold ${
                status.kind === "unlocked" ? "text-green" : status.kind === "locked" ? "text-yellow" : "text-pink"
              }`}
            >
              {status.kind === "unlocked" ? "✅ " : status.kind === "locked" ? "⚠️ " : "❌ "}
              {status.title}
            </span>
            <Link href={`/cards/${rule.id}`} className="shrink-0 text-xs font-bold text-accent hover:underline">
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

        <ShareResultBar
          tool="lounge"
          title="Warn friends before their flight"
          path="/lounge-checker"
          text={`Checked 2026 airport lounge rules on CardWiz: ${rule.name} (${rule.bank}) ${rule.quarterSpendReq > 0 && rule.quarterSpendReq < 9999999 ? `requires ${fmtINR(rule.quarterSpendReq)}/quarter spend` : rule.quarterSpendReq === 0 ? "has ₹0 spend lock" : "has no lounge access"}.`}
        />
      </div>

      {/* Zero-spend / Easy-unlock Upgrade Cards */}
      <div className="cw-card rounded-3xl p-6 sm:p-7">
        <h2 className="text-lg font-extrabold">
          Avoid Declines at the Lounge Gate — Easy-Access Cards ({new Date().getFullYear()})
        </h2>
        <p className="mt-1 text-xs text-subtle">
          These cards unlock domestic &amp; international airport lounges with ₹0 quarterly block or ₹20k milestone spend:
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
