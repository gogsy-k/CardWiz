"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { cardApplyUrl } from "@/lib/affiliate";
import { track } from "@/lib/analytics";

type Program = {
  id: string;
  cardId: string;
  bank: string;
  name: string;
  pointName: string;
  cashRate: number;
  portalRate: number;
  transferRate: number;
  transferLabel: string;
  tip: string;
};

const PROGRAMS: Program[] = [
  {
    id: "hdfc-infinia",
    cardId: "hdfc-infinia",
    bank: "HDFC",
    name: "HDFC Infinia / Diners Black",
    pointName: "Reward Points",
    cashRate: 0.30,
    portalRate: 1.0,
    transferRate: 1.0,
    transferLabel: "1:1 AirMiles (KrisFlyer / Finnair / Accor)",
    tip: "Never redeem for ₹0.30 statement cash! Use SmartBuy flights/hotels or 1:1 airline partners for ₹1.00+/pt.",
  },
  {
    id: "hdfc-regalia-gold",
    cardId: "hdfc-regalia-gold",
    bank: "HDFC",
    name: "HDFC Regalia Gold",
    pointName: "Reward Points",
    cashRate: 0.20,
    portalRate: 0.50,
    transferRate: 0.65,
    transferLabel: "SmartBuy Flights (₹0.50) / Exclusive Gold Catalogue (₹0.65)",
    tip: "Earns 5 RP per ₹200 base. Gold Catalogue & SmartBuy flights yield 2.5x–3x more value than ₹0.20 cash credit.",
  },
  {
    id: "hdfc-millennia",
    cardId: "hdfc-millennia",
    bank: "HDFC",
    name: "HDFC Millennia",
    pointName: "CashPoints",
    cashRate: 1.0,
    portalRate: 1.0,
    transferRate: 0.30,
    transferLabel: "1 CashPoint = ₹1 direct statement credit (up to 3,000/mo)",
    tip: "Redeem as statement cash (up to 3,000 CashPoints/month); avoid the product catalogue where value drops to ₹0.30.",
  },
  {
    id: "axis-atlas",
    cardId: "axis-atlas",
    bank: "Axis",
    name: "Axis Atlas",
    pointName: "EDGE Miles",
    cashRate: 0.20,
    portalRate: 1.0,
    transferRate: 0.90,
    transferLabel: "Travel EDGE (₹1.00/EM) · Group A / Accor 2:1 (~₹0.90/EM, 30k EM/yr cap)",
    tip: "Following Axis revisions, Accor / Group A transfers run at 2:1 (2 EM = 1 Accor pt, 30,000 EM/year cap). Compare Travel EDGE flights (₹1/EM) before transferring.",
  },
  {
    id: "tataneu-infinity",
    cardId: "tataneu-infinity-hdfc",
    bank: "HDFC",
    name: "Tata Neu Infinity / Plus",
    pointName: "NeuCoins",
    cashRate: 0,
    portalRate: 1.0,
    transferRate: 1.0,
    transferLabel: "1 NeuCoin = ₹1 on BigBasket / Tata 1mg / Air India / Croma",
    tip: "Zero devaluation on Tata Neu apps — 1 NeuCoin always equals ₹1 with no redemption fee.",
  },
  {
    id: "amex-mr",
    cardId: "amex-gold",
    bank: "American Express",
    name: "Amex Membership Rewards",
    pointName: "MR Points",
    cashRate: 0.25,
    portalRate: 0.58,
    transferRate: 0.75,
    transferLabel: "24k Gold Collection Taj / Marriott Bonvoy Transfers",
    tip: "Use the 18k / 24k Karat Gold Collection vouchers (Taj ₹14k–₹0.58/pt) or Marriott transfers during 30% bonus windows.",
  },
  {
    id: "sbi-rp",
    cardId: "sbi-bpcl-octane",
    bank: "SBI",
    name: "SBI Card Rewards",
    pointName: "Reward Points",
    cashRate: 0.25,
    portalRate: 0.25,
    transferRate: 0.25,
    transferLabel: "Amazon Pay Gift Card / Statement Cash (₹0.25/pt)",
    tip: "SBI standard points equal ₹0.25/pt cleanly (BPCL Octane gives ₹0.25 at pumps). Note ₹99+GST redemption fee.",
  },
];

const fmtINR = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

export default function PointsCalcClient() {
  const [progId, setProgId] = useState("hdfc-infinia");
  const [points, setPoints] = useState(25000);

  const prog = useMemo(
    () => PROGRAMS.find((p) => p.id === progId) ?? PROGRAMS[0],
    [progId],
  );

  const cashVal = points * prog.cashRate;
  const portalVal = points * prog.portalRate;
  const bestVal = points * Math.max(prog.cashRate, prog.portalRate, prog.transferRate);
  const worstVal = prog.cashRate > 0 ? cashVal : portalVal * 0.5;
  const hiddenGap = Math.max(0, bestVal - worstVal);

  const sbiCbApply = cardApplyUrl("SBI", "sbi-cashback");
  const atlasApply = cardApplyUrl("Axis", "axis-atlas");
  const regaliaApply = cardApplyUrl("HDFC", "hdfc-regalia-gold");

  return (
    <div className="space-y-6">
      <div className="cw-card rounded-3xl p-6 sm:p-7 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
              1. Reward Program / Card
            </label>
            <select
              value={progId}
              onChange={(e) => {
                setProgId(e.target.value);
                track("points_calc_change", { program: e.target.value, points });
              }}
              className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm font-semibold text-fg focus:border-accent focus:outline-none"
            >
              {PROGRAMS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
              2. Points Balance ({prog.pointName})
            </label>
            <input
              type="number"
              min={0}
              step={1000}
              value={points}
              onChange={(e) => {
                const v = Math.max(0, Number(e.target.value) || 0);
                setPoints(v);
                track("points_calc_change", { program: progId, points: v });
              }}
              className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm font-bold text-fg focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        {/* 3 Redemption paths */}
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-border bg-surface p-4">
            <div className="text-xs text-muted">Statement Cash / Basic</div>
            <div className="mt-1 text-2xl font-black text-fg">
              {prog.cashRate > 0 ? fmtINR(cashVal) : "N/A"}
            </div>
            <div className="mt-1 text-[11px] text-subtle">
              {prog.cashRate > 0 ? `₹${prog.cashRate.toFixed(2)} / pt` : "Portal only"}
            </div>
          </div>

          <div className="rounded-xl border border-accent/40 bg-surface p-4">
            <div className="text-xs text-muted">Travel Portal / Vouchers</div>
            <div className="mt-1 text-2xl font-black text-blue">{fmtINR(portalVal)}</div>
            <div className="mt-1 text-[11px] text-subtle">₹{prog.portalRate.toFixed(2)} / pt</div>
          </div>

          <div className="rounded-xl border border-green/40 bg-green/10 p-4">
            <div className="text-xs font-semibold text-green">Best Transfer / Max Value</div>
            <div className="mt-1 text-2xl font-black text-green">{fmtINR(bestVal)}</div>
            <div className="mt-1 text-[11px] text-subtle">{prog.transferLabel}</div>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4 text-xs leading-relaxed text-subtle">
          <b className="text-fg">Pro Tip:</b> {prog.tip}
          {hiddenGap > 500 && (
            <span className="ml-1 font-semibold text-pink">
              (Choosing smart redemption unlocks +{fmtINR(hiddenGap)} extra!)
            </span>
          )}
        </div>
      </div>

      {/* Monetization cards */}
      <div className="cw-card rounded-3xl p-6 sm:p-7">
        <h2 className="text-lg font-extrabold">Zero-Confusion Cashback & High-Transfer Alternatives</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            { id: "sbi-cashback", title: "SBI Cashback (5% Online)", desc: "Direct statement credit — up to ₹2,000/cycle online (₹4,000 total cap)", url: sbiCbApply },
            { id: "axis-atlas", title: "Axis Atlas (Travel Miles)", desc: "5 EM/₹100 on travel; Travel EDGE & Group A/B airline transfers", url: atlasApply },
            { id: "hdfc-regalia-gold", title: "HDFC Regalia Gold", desc: "Balanced SmartBuy + airline partner value", url: regaliaApply },
          ].map((c) => (
            <div key={c.id} className="flex flex-col justify-between rounded-xl border border-border bg-surface p-4">
              <div>
                <Link href={`/cards/${c.id}`} className="font-bold text-fg hover:text-accent">
                  {c.title}
                </Link>
                <p className="mt-1 text-xs text-muted">{c.desc}</p>
              </div>
              {c.url && (
                <a
                  href={c.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    track("affiliate_outbound_click", {
                      partner: "inrdeals",
                      placement: "points_calculator",
                      cardId: c.id,
                    })
                  }
                  className="mt-3 block rounded-lg bg-accent px-3 py-2 text-center text-xs font-bold text-onaccent hover:bg-blue"
                >
                  Apply ↗
                </a>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
