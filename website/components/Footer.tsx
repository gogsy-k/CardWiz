"use client";

import Link from "next/link";
import { useLang } from "@/contexts/LangContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import ThemeToggle from "@/components/ThemeToggle";

export default function Footer() {
  const { t } = useLang();

  return (
    <footer className="mt-auto bg-[#0A0A0A] text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 sm:grid-cols-2 sm:px-10 lg:grid-cols-4">
        {/* Brand column */}
        <div>
          <Link href="/" className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/cardwiz-icon.svg" alt="" width={32} height={32} className="h-8 w-8 shrink-0" />
            <span className="font-anton text-2xl">CardWiz</span>
          </Link>
          <p className="mt-3 text-sm leading-relaxed text-white/70">
            The card that pays you most, at every checkout.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <LanguageSwitcher compact tone="ink" />
            <ThemeToggle tone="ink" />
          </div>
        </div>

        {/* Tools */}
        <div>
          <h3 className="font-anton text-lg uppercase text-[#C6F135]">Free Tools</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/statement-check" className="text-white/75 hover:text-white">Credit Card Statement Check</Link></li>
            <li><Link href="/which-card" className="text-white/75 hover:text-white">Which Card Should I Use?</Link></li>
            <li><Link href="/audit" className="text-white/75 hover:text-white">Portfolio Savings Audit</Link></li>
            <li><Link href="/lounge-checker" className="text-white/75 hover:text-white">2026 Lounge Spend Checker</Link></li>
            <li><Link href="/points-calculator" className="text-white/75 hover:text-white">Reward Points to ₹ Calculator</Link></li>
            <li><Link href="/find-my-card" className="text-white/75 hover:text-white">Best Card Finder Quiz</Link></li>
            <li><Link href="/compare" className="text-white/75 hover:text-white">Side-by-Side Comparison</Link></li>
            <li><Link href="/ai" className="text-white/75 hover:text-white">CardWiz AI Advisor</Link></li>
          </ul>
        </div>

        {/* Popular Hubs */}
        <div>
          <h3 className="font-anton text-lg uppercase text-[#C6F135]">Best Cards By Category</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/best-credit-cards" className="text-white/75 hover:text-white">Best Credit Cards in India</Link></li>
            <li><Link href="/best-card-for/online-shopping" className="text-white/75 hover:text-white">Best Online Shopping Cards</Link></li>
            <li><Link href="/best-card-for/amazon" className="text-white/75 hover:text-white">Best Cards for Amazon</Link></li>
            <li><Link href="/best-card-for/flipkart" className="text-white/75 hover:text-white">Best Cards for Flipkart</Link></li>
            <li><Link href="/best-card-for/swiggy" className="text-white/75 hover:text-white">Best Cards for Swiggy &amp; Zomato</Link></li>
            <li><Link href="/best-card-for/upi" className="text-white/75 hover:text-white">Best RuPay UPI Credit Cards</Link></li>
            <li><Link href="/best-card-for/rupay" className="text-white/75 hover:text-white">Best RuPay Credit Cards</Link></li>
            <li><Link href="/best-card-for/lifetime-free" className="text-white/75 hover:text-white">Best Lifetime-Free Cards</Link></li>
            <li><Link href="/best-card-for/travel" className="text-white/75 hover:text-white">Best Travel &amp; Flight Cards</Link></li>
            <li><Link href="/best-card-for/fuel" className="text-white/75 hover:text-white">Best Fuel Credit Cards</Link></li>
            <li><Link href="/offers" className="text-white/75 hover:text-white">Live Bank Offers</Link></li>
          </ul>
        </div>

        {/* Company & Legal */}
        <div>
          <h3 className="font-anton text-lg uppercase text-[#C6F135]">Company &amp; Legal</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/pricing" className="text-white/75 hover:text-white">Plans &amp; Pricing</Link></li>
            <li><Link href="/account/rewards" className="text-white/75 hover:text-white">Refer Friends, Earn Free Premium</Link></li>
            <li><Link href="/news" className="text-white/75 hover:text-white">News &amp; RBI Guides</Link></li>
            <li><Link href="/guides" className="text-white/75 hover:text-white">Credit Card Guides</Link></li>
            <li><Link href="/how-we-make-money" className="text-white/75 hover:text-white">How We Make Money</Link></li>
            <li><Link href="/privacy" className="text-white/75 hover:text-white">Privacy Policy</Link></li>
            <li><Link href="/terms" className="text-white/75 hover:text-white">Terms of Service</Link></li>
            <li><Link href="/refunds" className="text-white/75 hover:text-white">Cancellation &amp; Refunds</Link></li>
            <li><Link href="/contact" className="text-white/75 hover:text-white">Contact Support</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 px-14 pt-5 pb-24 text-center text-xs text-white/60 sm:px-6 sm:pb-5">
        © {new Date().getFullYear()} CardWiz · {t("footer_no_cvv")}
        <span className="mt-1 block">{t("aff_disclosure")}</span>
      </div>
    </footer>
  );
}
