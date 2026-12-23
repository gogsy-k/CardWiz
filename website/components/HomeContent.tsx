"use client";

/*
 * Homepage, "Ink and lime" design (picked by the owner on 23 Dec 2026).
 * Built from 15 web-design rules: no tiny pre-header label, no italics, one display
 * font (Anton), say what CardWiz does, a much bigger heading, a real colour instead of
 * beige, one big product shot, one clear button, three menu links (see HomeNav in
 * Navbar), the real logo, no made-up stats, no grid of matching cards, prices shown,
 * short copy, and reviews only when real ones exist.
 */

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLang } from "@/contexts/LangContext";
import { track } from "@/lib/analytics";
import { PLANS } from "@/lib/plans";
import { getFounderStatus, type FounderStatus } from "@/lib/payment-api";
import { getRecentReviews, type Review } from "@/lib/reviews-api";
import LanguageSwitcher from "@/components/LanguageSwitcher";

const INK = "#0A0A0A";
const LIME = "#C6F135";

const fmt = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

export default function HomeContent({ total }: { total: number }) {
  const { t } = useLang();
  const [founder, setFounder] = useState<FounderStatus | null>(null);
  const [reviews, setReviews] = useState<Review[] | null>(null);

  useEffect(() => {
    let live = true;
    getFounderStatus().then((s) => live && setFounder(s));
    getRecentReviews(3).then((r) => live && setReviews(r));
    return () => {
      live = false;
    };
  }, []);

  const premium = PLANS.find((p) => p.id === "premium");
  const founderOpen = !!founder?.open;

  return (
    <>
      {/* HERO: ink background, huge heading, one button, one big product shot */}
      <section className="overflow-hidden text-white" style={{ background: INK }}>
        <div className="mx-auto grid max-w-7xl gap-x-10 gap-y-12 px-5 pb-20 pt-6 sm:px-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:pb-28 lg:pt-12">
          <div className="min-w-0">
            <h1 className="whitespace-nowrap font-anton text-[clamp(3.4rem,14.5vw,6rem)] uppercase leading-[0.95] tracking-[-0.01em] lg:text-[min(9.4rem,9.5vw)]">
              {t("hm_h1a")}
              <br />
              {t("hm_h1b")}
            </h1>
            <p className="mt-7 max-w-[30ch] text-lg leading-snug text-[#B8B8B8] sm:text-[22px]">{t("hm_sub")}</p>
            <Link
              href="/statement-check"
              onClick={() => track("home_cta_click", { location: "home_hero" })}
              className="mt-9 block rounded-2xl px-8 py-5 text-center text-lg font-extrabold text-[#0A0A0A] transition-transform hover:-translate-y-0.5 sm:inline-block"
              style={{ background: LIME }}
            >
              {t("hm_cta")}
            </Link>
          </div>

          {/* One big product shot: the CardWiz popup at checkout (example numbers) */}
          <div className="w-full max-w-[520px] justify-self-center lg:justify-self-end" aria-label={t("hm_shot_alt")} role="img">
            <div className="rotate-2 rounded-[22px] bg-white p-5 text-[#14162a] shadow-[0_40px_80px_rgba(0,0,0,0.45)] sm:p-6">
              <div className="flex justify-between text-xl font-extrabold text-[#3A2BD8]">
                <span>CardWiz</span>
                <span className="font-semibold text-[#999]" aria-hidden>
                  ×
                </span>
              </div>
              <div className="mt-1.5 text-[15px] text-[#555]">On this ₹4,999 Amazon order:</div>
              <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border-2 border-[#30CC96] bg-[#ECFBF5] p-4">
                <div className="min-w-0">
                  <b className="block text-[17px]">HDFC Infinia</b>
                  <small className="whitespace-nowrap text-[13px] text-[#666]">ending 9012 · use this</small>
                </div>
                <div className="text-right text-2xl font-extrabold text-[#0d7a55]">
                  ≈₹665
                  <span className="mt-1.5 block whitespace-nowrap rounded-lg bg-[#1f3fb8] px-2 py-1 text-[13px] text-white">
                    +₹500 bank offer
                  </span>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border-2 border-[#e6e8f0] p-4">
                <div>
                  <b className="block text-[17px]">Axis Atlas</b>
                  <small className="whitespace-nowrap text-[13px] text-[#666]">ending 1234</small>
                </div>
                <div className="text-xl font-extrabold text-[#333]">≈₹100</div>
              </div>
              <div className="mt-3.5 text-xs text-[#888]">{t("hm_example")}</div>
            </div>
          </div>
        </div>
      </section>

      {/* WHAT IT DOES: one big line beside three short facts (no card grid) */}
      <div className="bg-surface">
      <section className="mx-auto grid max-w-7xl gap-8 px-5 py-20 sm:px-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-end lg:gap-16 lg:py-28">
        <h2 className="font-anton text-[clamp(2.6rem,6vw,4.6rem)] uppercase leading-none text-fg">{t("hm_does_h")}</h2>
        <ul className="text-lg leading-snug text-fg sm:text-[22px]">
          <li className="border-t-2 border-fg/15 py-4">
            <b className="font-extrabold">{t("hm_does_1a")}</b> {t("hm_does_1b")}
          </li>
          <li className="border-t-2 border-fg/15 py-4">
            <b className="font-extrabold">{t("hm_does_2a", { n: total })}</b> {t("hm_does_2b")}
          </li>
          <li className="border-t-2 border-fg/15 py-4">
            <b className="font-extrabold">{t("hm_does_3a")}</b> {t("hm_does_3b")}
          </li>
        </ul>
      </section>
      </div>

      {/* PRICES: big numbers, real plans from lib/plans and the live founders' offer */}
      <section className="py-20 text-[#0A0A0A] lg:py-28" style={{ background: LIME }}>
        <div className="mx-auto max-w-7xl px-5 sm:px-10">
          <h2 className="mb-10 font-anton text-[clamp(2.6rem,6vw,4.2rem)] uppercase leading-none">{t("hm_prices_h")}</h2>
          <PriceRow href="/pricing" name={t("hm_free")} desc={t("hm_free_d")} price="₹0" />
          {founderOpen && founder && (
            <PriceRow
              big
              href="/pricing#founders"
              onClick={() => track("founder_click", { placement: "home_prices" })}
              name={t("hm_founder")}
              desc={t("hm_founder_d", {
                seats: founder.seatsTotal,
                date: new Date(founder.endsAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }),
              })}
              price={fmt(founder.price)}
              per={t("hm_per_year")}
            />
          )}
          {premium && (
            <PriceRow
              href="/pricing"
              name={premium.name}
              desc={t("hm_premium_d")}
              price={fmt(premium.monthly)}
              per={t("hm_per_month")}
            />
          )}
        </div>
      </section>

      {/* REVIEWS: only real ones, straight from the reviews backend */}
      <div className="bg-surface">
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-10 lg:py-28">
        <h2 className="font-anton text-[clamp(2.6rem,6vw,4.2rem)] uppercase leading-none text-fg">{t("hm_rev_h")}</h2>
        {reviews && reviews.length > 0 ? (
          <div className="mt-9 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
            {reviews.slice(0, 2).map((r, i) => (
              <Link
                key={r.id}
                href={`/cards/${r.cardId}`}
                className={`block rounded-[22px] p-8 ${i === 0 ? "text-white" : "border-[3px] border-dashed border-fg/30 text-fg"}`}
                style={i === 0 ? { background: INK } : undefined}
              >
                <div className="font-anton text-[1.7rem] uppercase leading-tight sm:text-4xl">“{r.title || r.body.slice(0, 80)}”</div>
                {r.title && r.body && <p className="mt-3 line-clamp-3 text-base opacity-85">{r.body}</p>}
                <p className="mt-4 text-sm font-bold opacity-80">
                  {r.userName} · {"★".repeat(Math.max(0, Math.min(5, r.rating)))}
                </p>
              </Link>
            ))}
          </div>
        ) : (
          <div className="mt-9 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
            <div className="rounded-[22px] p-8 text-white" style={{ background: INK }}>
              <div className="font-anton text-[1.7rem] uppercase leading-tight sm:text-4xl">{t("hm_rev_none_h")}</div>
              <p className="mt-3.5 text-base opacity-85">{t("hm_rev_none_p")}</p>
            </div>
            <div className="rounded-[22px] border-[3px] border-dashed border-fg/30 p-8 text-fg">
              <div className="font-anton text-[1.7rem] uppercase leading-tight sm:text-4xl">{t("hm_rev_ask_h")}</div>
              <Link href="/cards" className="mt-4 inline-block font-extrabold underline">
                {t("hm_rev_ask_link")}
              </Link>
            </div>
          </div>
        )}
        <div className="mt-14 flex justify-center">
          <LanguageSwitcher />
        </div>
      </section>
      </div>
    </>
  );
}

function PriceRow({
  name,
  desc,
  price,
  per,
  href,
  big = false,
  onClick,
}: {
  name: string;
  desc: string;
  price: string;
  per?: string;
  href: string;
  big?: boolean;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="grid grid-cols-[1fr_auto] items-baseline gap-6 border-t-[3px] border-[#0A0A0A] py-7 last:border-b-[3px]"
    >
      <div className="min-w-0">
        <div className={`font-anton uppercase leading-none ${big ? "text-[2rem] sm:text-[3.4rem]" : "text-[1.7rem] sm:text-[2.6rem]"}`}>{name}</div>
        <div className="mt-2 text-[15px] text-[#3A4410] sm:text-[19px]">{desc}</div>
      </div>
      <div className="whitespace-nowrap font-anton text-[2.8rem] leading-none sm:text-[5.2rem]">
        {price}
        {per && <small className="font-sans text-base font-semibold sm:text-lg"> {per}</small>}
      </div>
    </Link>
  );
}
