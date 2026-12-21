"use client";

import Link from "next/link";
import { useLang } from "@/contexts/LangContext";
import BrandMark from "@/components/BrandMark";

export default function Footer() {
  const { t } = useLang();

  return (
    <footer className="mt-auto border-t border-border bg-surface">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-12 sm:grid-cols-2 lg:grid-cols-4">
        {/* Brand column */}
        <div>
          <Link href="/" className="flex items-center gap-2.5 text-base font-extrabold text-fg">
            <BrandMark className="h-6 w-6 shrink-0" size={24} />
            <span>CardWiz</span>
          </Link>
          <p className="mt-3 text-xs leading-relaxed text-subtle">
            India&apos;s privacy-first credit &amp; debit card intelligence engine. Compare 195+ cards, check real cap math, and earn maximum rewards at checkout.
          </p>
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-green/25 bg-green/10 px-3 py-1 text-[11px] font-semibold text-green">
            Zero Card Numbers / CVV Stored
          </div>
        </div>

        {/* Tools */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted">Free Tools</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/statement-check" className="text-subtle hover:text-fg">Credit Card Statement Check</Link></li>
            <li><Link href="/which-card" className="text-subtle hover:text-fg">Which Card Should I Use?</Link></li>
            <li><Link href="/audit" className="text-subtle hover:text-fg">Portfolio Savings Audit</Link></li>
            <li><Link href="/lounge-checker" className="text-subtle hover:text-fg">2026 Lounge Spend Checker</Link></li>
            <li><Link href="/points-calculator" className="text-subtle hover:text-fg">Reward Points to ₹ Calculator</Link></li>
            <li><Link href="/find-my-card" className="text-subtle hover:text-fg">Best Card Finder Quiz</Link></li>
            <li><Link href="/compare" className="text-subtle hover:text-fg">Side-by-Side Comparison</Link></li>
            <li><Link href="/ai" className="text-subtle hover:text-fg">CardWiz AI Advisor</Link></li>
          </ul>
        </div>

        {/* Popular Hubs */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted">Best Cards By Category</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/best-credit-cards" className="text-subtle hover:text-fg">Best Credit Cards in India</Link></li>
            <li><Link href="/best-card-for/online-shopping" className="text-subtle hover:text-fg">Best Online Shopping Cards</Link></li>
            <li><Link href="/best-card-for/amazon" className="text-subtle hover:text-fg">Best Cards for Amazon</Link></li>
            <li><Link href="/best-card-for/flipkart" className="text-subtle hover:text-fg">Best Cards for Flipkart</Link></li>
            <li><Link href="/best-card-for/swiggy" className="text-subtle hover:text-fg">Best Cards for Swiggy &amp; Zomato</Link></li>
            <li><Link href="/best-card-for/upi" className="text-subtle hover:text-fg">Best RuPay UPI Credit Cards</Link></li>
            <li><Link href="/best-card-for/rupay" className="text-subtle hover:text-fg">Best RuPay Credit Cards</Link></li>
            <li><Link href="/best-card-for/lifetime-free" className="text-subtle hover:text-fg">Best Lifetime-Free Cards</Link></li>
            <li><Link href="/best-card-for/travel" className="text-subtle hover:text-fg">Best Travel &amp; Flight Cards</Link></li>
            <li><Link href="/best-card-for/fuel" className="text-subtle hover:text-fg">Best Fuel Credit Cards</Link></li>
            <li><Link href="/offers" className="text-subtle hover:text-fg">Live Bank Offers</Link></li>
          </ul>
        </div>

        {/* Company & Legal */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted">Company &amp; Legal</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/pricing" className="text-subtle hover:text-fg">Plans &amp; Pricing</Link></li>
            <li><Link href="/account/rewards" className="text-subtle hover:text-fg">Refer Friends, Earn Free Premium</Link></li>
            <li><Link href="/news" className="text-subtle hover:text-fg">News &amp; RBI Guides</Link></li>
            <li><Link href="/guides" className="text-subtle hover:text-fg">Credit Card Guides</Link></li>
            <li><Link href="/how-we-make-money" className="text-subtle hover:text-fg">How We Make Money</Link></li>
            <li><Link href="/privacy" className="text-subtle hover:text-fg">Privacy Policy</Link></li>
            <li><Link href="/terms" className="text-subtle hover:text-fg">Terms of Service</Link></li>
            <li><Link href="/refunds" className="text-subtle hover:text-fg">Cancellation &amp; Refunds</Link></li>
            <li><Link href="/contact" className="text-subtle hover:text-fg">Contact Support</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border bg-bg/70 px-14 pt-5 pb-24 text-center text-xs text-muted sm:px-6 sm:pb-5">
        © {new Date().getFullYear()} CardWiz · {t("footer_no_cvv")}
        <span className="mt-1 block">{t("aff_disclosure")}</span>
      </div>
    </footer>
  );
}
