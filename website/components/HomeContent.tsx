"use client";

import Link from "next/link";
import { useLang } from "@/contexts/LangContext";
import PartnerOffers from "@/components/PartnerOffers";
import FounderOffer from "@/components/FounderOffer";
import QuizTeaser from "@/components/QuizTeaser";
import PostCard from "@/components/PostCard";
import Reveal from "@/components/motion/Reveal";
import CountUp from "@/components/motion/CountUp";
import { pickPostsForLang, type Post } from "@/lib/posts";
import type { Card } from "@/lib/cards";
import NotifyCTA from "@/components/NotifyCTA";
import InstallAppButton from "@/components/InstallAppButton";
import SavingsCalculator from "@/components/SavingsCalculator";
import VisualCreditCard from "@/components/VisualCreditCard";
import { ShoppingCart, CreditCard, Landmark, Bell, Lock, Star, ArrowRight, PlaneTakeoff, Coins, Scale, Tag, ShieldCheck, Sparkles, X, Check } from "lucide-react";

const FEAT_ICONS = [ShoppingCart, CreditCard, Landmark, Bell, Lock, Star];

export default function HomeContent({
  total,
  credit,
  banks,
  posts = [],
  calcCards = [],
}: {
  total: number;
  credit: number;
  banks: number;
  posts?: Post[];
  calcCards?: Card[];
}) {
  const { t, lang } = useLang();
  const newsPosts = pickPostsForLang(posts, lang).slice(0, 3);

  const features = FEAT_ICONS.map((Icon, i) => ({
    Icon,
    title: t(`feat_${i}_title`),
    desc: t(`feat_${i}_desc`),
  }));

  const steps = [
    { n: "01", title: t("step_1_title"), desc: t("step_1_desc") },
    { n: "02", title: t("step_2_title"), desc: t("step_2_desc") },
    { n: "03", title: t("step_3_title"), desc: t("step_3_desc") },
  ];

  const privBadges = [
    t("priv_0"),
    t("priv_1"),
    t("priv_2"),
    t("priv_3"),
    t("priv_4"),
  ];

  return (
    <>
      {/* 1. ARCHITECTURAL SPLIT HERO */}
      <section className="relative overflow-hidden border-b border-border cw-grid-bg">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_70%_55%_at_50%_0%,rgba(30,64,175,0.06),transparent_70%)]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 py-12 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:py-20">
          {/* Left Column — Editorial Value Prop */}
          <div className="min-w-0 lg:col-span-6 text-left">
            <div className="cw-rise inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-semibold text-subtle shadow-2xs">
              <span className="h-2 w-2 rounded-full bg-green" />
              <span>{total} Indian cards · rewards worked out after caps and fees</span>
            </div>

            <h1
              className="cw-rise mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-fg sm:text-5xl lg:text-[3.4rem]"
              style={{ animationDelay: "0.06s" }}
            >
              Stop paying with the{" "}
              <span className="font-editorial italic font-semibold text-accent">wrong</span>{" "}
              card.
            </h1>

            <p
              className="cw-rise mt-5 max-w-xl text-base leading-relaxed text-subtle sm:text-lg"
              style={{ animationDelay: "0.11s" }}
            >
              CardWiz reads how you actually spend and shows which credit card pays you the most: at every
              checkout, and for the next card you get.
            </p>

            {/* Primary Dual CTAs */}
            <div
              id="notify"
              className="cw-rise mt-8 flex flex-wrap items-center gap-3"
              style={{ animationDelay: "0.16s" }}
            >
              <Link href="/statement-check" className="cw-btn-primary px-6 py-3.5 text-sm">
                <span>Check my statement free</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              {/* Phones can't run the extension: offer the home-screen app there, falling back to desktop-link capture when PWA install isn't exposed. */}
              <span className="hidden sm:inline-flex">
                <NotifyCTA variant="secondary" />
              </span>
              <InstallAppButton className="sm:hidden" fallback={<NotifyCTA variant="secondary" />} />
            </div>

            {/* Quick tools: phone-friendly, no install needed */}
            <div
              className="cw-rise mt-4 grid gap-2 sm:grid-cols-2"
              style={{ animationDelay: "0.18s" }}
            >
              <Link
                href="/which-card"
                className="group flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3 transition-colors hover:border-fg/30"
              >
                <span>
                  <span className="block text-sm font-bold text-fg">Which card should I use?</span>
                  <span className="block text-xs text-subtle">Pick the shop and amount, get the answer</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-accent transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="/find-my-card"
                className="group flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3 transition-colors hover:border-fg/30"
              >
                <span>
                  <span className="block text-sm font-bold text-fg">Find my next card</span>
                  <span className="block text-xs text-subtle">8 questions, matched to how you spend</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-accent transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
            <Link
              href="/cards"
              className="mt-2 inline-flex items-center gap-1 px-1 py-2 text-sm font-semibold text-subtle underline-offset-4 hover:text-fg hover:underline"
            >
              {t("home_browse", { n: total })}
            </Link>

            {/* Trust Micro-Badges */}
            <div
              className="cw-rise mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border/80 pt-5 text-xs font-medium text-muted"
              style={{ animationDelay: "0.21s" }}
            >
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-green" /> Zero Card Numbers Stored
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-4 w-4 text-accent" /> Read-Only, No Bank Login
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-yellow" /> {banks} Indian Banks
              </span>
            </div>
          </div>

          {/* Right Column — Interactive Fintech Savings Calculator */}
          <div className="cw-rise min-w-0 lg:col-span-6" style={{ animationDelay: "0.18s" }}>
            {calcCards.length > 0 && <SavingsCalculator cards={calcCards} />}
          </div>
        </div>
      </section>

      {/* 2. METRIC AUTHORITY STRIP */}
      <section className="border-b border-border bg-surface">
        <div className="mx-auto grid max-w-7xl grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-border sm:grid-cols-4">
          {[
            { to: total, suffix: "", label: "Verified Indian Cards" },
            { to: banks, suffix: "", label: "Banks & Issuers" },
            { to: 17, suffix: "", label: "Checkout Sites Supported" },
            { to: 0, suffix: "", label: "Card Numbers Stored" },
          ].map((s) => (
            <div key={s.label} className="px-6 py-7 text-center">
              <CountUp
                to={s.to}
                suffix={s.suffix}
                className="font-mono text-3xl font-extrabold text-fg"
              />
              <div className="mt-1 text-xs font-semibold uppercase tracking-wider text-muted">
                {s.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2b. PARTNER OFFERS — labelled, separate from any ranking */}
      <div className="mx-auto max-w-7xl px-6 pt-10">
        <FounderOffer placement="home" className="mb-6" />
        <PartnerOffers placement="home" />
      </div>

      {/* 3. ASYMMETRIC FINTECH BENTO WORKSPACE */}
      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-accent">Financial Toolkit</span>
            <h2 className="mt-1.5 text-3xl font-extrabold text-fg sm:text-4xl">
              Built for every decision a cardholder makes
            </h2>
          </div>
          <Link href="/cards" className="inline-flex items-center gap-1.5 text-sm font-bold text-accent hover:underline">
            Explore full directory <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid gap-5 lg:grid-cols-12">
          {/* Featured Obsidian Bento Anchor Card: Portfolio Audit */}
          <Reveal className="lg:col-span-6">
            <Link
              href="/audit"
              className="group relative flex h-full flex-col justify-between overflow-hidden rounded-3xl bg-obsidian p-7 text-white shadow-xl transition-transform duration-200 hover:-translate-y-0.5 sm:p-8"
            >
              <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-emerald-500/15 blur-3xl" />
              <div className="relative">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  Most Popular · Free 30s
                </span>
                <h3 className="mt-4 text-2xl font-extrabold leading-tight sm:text-3xl">
                  Credit Card Portfolio &amp; Missed Savings Audit
                </h3>
                <p className="mt-2.5 max-w-md text-sm leading-relaxed text-slate-300">
                  Enter your monthly Amazon, Swiggy, Grocery &amp; Fuel spends to see exact ₹ rewards left behind — cap-adjusted across {total} cards.
                </p>
              </div>

              {/* Layered Miniature Metallic Cards Visual */}
              <div className="relative mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <VisualCreditCard
                  name="Swiggy HDFC Bank"
                  bank="HDFC Bank"
                  network="Mastercard"
                  rateText="10% Swiggy"
                  finish="crimson"
                  compact
                />
                <VisualCreditCard
                  name="SBI Cashback"
                  bank="SBI Card"
                  network="VISA"
                  rateText="5% Online"
                  finish="emerald"
                  compact
                />
              </div>

              <div className="relative mt-6 inline-flex items-center gap-2 text-sm font-bold text-emerald-300 group-hover:translate-x-0.5 transition-transform">
                <span>Run free portfolio audit</span>
                <ArrowRight className="h-4 w-4" />
              </div>
            </Link>
          </Reveal>

          {/* Right 2x2 Bento Grid */}
          <div className="grid gap-5 sm:grid-cols-2 lg:col-span-6">
            <Reveal delay={0.05}>
              <Link
                href="/lounge-checker"
                className="cw-card group flex h-full flex-col justify-between rounded-3xl p-6 transition-all hover:border-fg/30 hover:-translate-y-0.5"
              >
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface2 text-accent">
                    <PlaneTakeoff className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-extrabold text-fg">2026 Airport Lounge Checker</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-subtle">
                    Verify HDFC, ICICI ₹75k &amp; Axis ₹50k quarterly spend rules before getting declined at the gate.
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-accent group-hover:translate-x-0.5 transition-transform">
                  Check lounge eligibility <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            </Reveal>

            <Reveal delay={0.09}>
              <Link
                href="/points-calculator"
                className="cw-card group flex h-full flex-col justify-between rounded-3xl p-6 transition-all hover:border-fg/30 hover:-translate-y-0.5"
              >
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface2 text-yellow">
                    <Coins className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-extrabold text-fg">Points to True ₹ Calculator</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-subtle">
                    Compare Statement Cash vs SmartBuy Flights vs Airline/Accor 1:2 transfers across HDFC, Axis &amp; Amex.
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-accent group-hover:translate-x-0.5 transition-transform">
                  Calculate point value <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            </Reveal>

            <Reveal delay={0.13}>
              <Link
                href="/compare"
                className="cw-card group flex h-full flex-col justify-between rounded-3xl p-6 transition-all hover:border-fg/30 hover:-translate-y-0.5"
              >
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface2 text-green">
                    <Scale className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-extrabold text-fg">Side-by-Side Comparison</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-subtle">
                    Compare any 2–3 Indian cards head-to-head on effective rates, waivers, exclusions &amp; caps.
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-accent group-hover:translate-x-0.5 transition-transform">
                  Compare cards <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            </Reveal>

            <Reveal delay={0.17}>
              <Link
                href="/offers"
                className="cw-card group flex h-full flex-col justify-between rounded-3xl p-6 transition-all hover:border-fg/30 hover:-translate-y-0.5"
              >
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface2 text-pink">
                    <Tag className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-extrabold text-fg">Live Instant Bank Offers</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-subtle">
                    Stack real-time merchant promo discounts on Amazon, Flipkart &amp; MakeMyTrip with your best card.
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-accent group-hover:translate-x-0.5 transition-transform">
                  Browse bank offers <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            </Reveal>
          </div>
        </div>

        {/* High-Intent Category Strip */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-5 py-4">
          <span className="text-xs font-bold uppercase tracking-wider text-muted">Curated 2026 Hubs</span>
          <div className="flex flex-wrap gap-2">
            {[
              { href: "/best-card-for/upi", label: "RuPay UPI Cards" },
              { href: "/best-card-for/lifetime-free", label: "Lifetime-Free (₹0)" },
              { href: "/best-card-for/online-shopping", label: "Online Shopping" },
              { href: "/best-card-for/travel", label: "Travel & Flights" },
              { href: "/best-card-for/fuel", label: "Fuel Cashback" },
              { href: "/ai", label: "Ask CardWiz AI" },
            ].map((hub) => (
              <Link
                key={hub.href}
                href={hub.href}
                className="rounded-full border border-border bg-bg px-3.5 py-1.5 text-xs font-semibold text-fg transition-colors hover:border-obsidian hover:bg-obsidian hover:text-white"
              >
                {hub.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. SIGNATURE OBSIDIAN HOW-IT-WORKS BAND */}
      <section id="how" className="bg-obsidian py-20 text-white">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                Browser Extension + Web Engine
              </span>
              <h2 className="mt-2 text-3xl font-extrabold leading-tight sm:text-4xl">
                {t("home_how_h")}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                {t("home_how_sub")}
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <NotifyCTA variant="primary" className="!bg-white !text-[#0B0F17] hover:!bg-slate-100" />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3 lg:col-span-7">
              {steps.map((s, i) => (
                <Reveal key={s.n} delay={i * 0.04}>
                  <div className="h-full rounded-2xl border border-slate-700/80 bg-slate-900/90 p-5 shadow-sm">
                    <span className="font-mono text-xs font-bold text-emerald-400">{s.n}</span>
                    <h3 className="mt-3 text-base font-bold text-white">{s.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-200">{s.desc}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>

          {/* Privacy Guarantee Strip */}
          <div className="mt-14 rounded-2xl border border-white/10 bg-white/[0.03] px-6 py-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold text-emerald-300">{t("home_priv_h")}</h3>
                <p className="mt-0.5 text-xs text-slate-400">{t("home_priv_p")}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {privBadges.map((p, i) => (
                  <span
                    key={p}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-medium text-slate-200"
                  >
                    {i < 3 ? (
                      <X className="h-3 w-3 text-rose-300" aria-hidden />
                    ) : (
                      <Check className="h-3 w-3 text-emerald-300" aria-hidden />
                    )}
                    {p}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. CORE CAPABILITIES GRID */}
      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="max-w-2xl">
          <span className="text-xs font-bold uppercase tracking-wider text-accent">Why CardWiz</span>
          <h2 className="mt-1.5 text-3xl font-extrabold text-fg sm:text-4xl">{t("home_feat_h")}</h2>
          <p className="mt-2 text-subtle">{t("home_feat_sub")}</p>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => {
            const Icon = f.Icon;
            return (
              <Reveal key={f.title} delay={i * 0.04} className="h-full">
                <div className="cw-card h-full rounded-2xl p-6">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface2 text-accent">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-fg">{f.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-subtle">{f.desc}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* 6. QUIZ BANNER */}
      <QuizTeaser />

      {/* 7. LATEST EDITORIAL INTELLIGENCE */}
      {newsPosts.length > 0 && (
        <section className="mx-auto max-w-7xl px-6 py-20">
          <div className="flex items-end justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-accent">Editorial &amp; Guides</span>
              <h2 className="mt-1 text-2xl font-extrabold text-fg sm:text-3xl">{t("home_news_h")}</h2>
              <p className="mt-1.5 text-sm text-subtle">{t("home_news_sub")}</p>
            </div>
            <Link href="/news" className="shrink-0 text-sm font-bold text-accent hover:underline">
              {t("home_news_all")} →
            </Link>
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {newsPosts.map((p, i) => (
              <Reveal key={p.id} delay={i * 0.05} className="h-full">
                <PostCard post={p} />
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* 7b. VISIBLE FAQS (matches Home FAQPage JSON-LD) */}
      <section className="mx-auto max-w-4xl px-6 pb-16">
        <h2 className="text-center text-2xl font-extrabold text-fg sm:text-3xl">
          Frequently Asked Questions
        </h2>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="cw-card rounded-2xl p-5">
            <h3 className="text-sm font-bold text-fg">Does CardWiz ask for my card number, CVV, or bank login?</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-subtle">
              Never. You select cards by name or pick categories in the free audit and quiz — zero card numbers, CVVs, OTPs, or net-banking credentials are ever requested.
            </p>
          </div>
          <div className="cw-card rounded-2xl p-5">
            <h3 className="text-sm font-bold text-fg">How many Indian credit and debit cards does CardWiz compare?</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-subtle">
              CardWiz tracks {total} Indian credit and debit cards across {banks} banks and issuers including HDFC, SBI, ICICI, Axis, Amex, IDFC, Kotak, and RuPay UPI cards.
            </p>
          </div>
          <div className="cw-card rounded-2xl p-5">
            <h3 className="text-sm font-bold text-fg">Can I check 2026 airport lounge spend rules and missed cashback for free?</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-subtle">
              Yes. Our 2026 Airport Lounge Spend Checker, Portfolio Cashback Audit, Reward Points to ₹ Calculator, and Card Finder Quiz are 100% free with no sign-in required.
            </p>
          </div>
          <div className="cw-card rounded-2xl p-5">
            <h3 className="text-sm font-bold text-fg">How is CardWiz different from generic blog lists?</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-subtle">
              CardWiz computes net effective ₹ return after reward caps, exclusions, and point transfer values (such as SmartBuy and EDGE Miles) rather than headline multipliers.
            </p>
          </div>
        </div>
      </section>

      {/* 8. BOTTOM CALL TO ACTION */}
      <section className="mx-auto max-w-4xl px-6 pb-20 text-center">
        <div className="cw-card rounded-3xl p-8 sm:p-12">
          <h2 className="text-2xl font-extrabold text-fg sm:text-3xl">
            {t("home_cta_h")}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-subtle">
            {t("home_cta_sub", { credit, total })}
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/statement-check" className="cw-btn-primary px-6 py-3.5 text-sm">
              Check my statement free →
            </Link>
            <NotifyCTA variant="secondary" />
          </div>
        </div>
      </section>
    </>
  );
}
