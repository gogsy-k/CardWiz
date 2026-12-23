"use client";

/*
 * Site menu, "Ink and lime" (Dec 2026): the real logo and three links on every page.
 * Account and admin live in the sign-in menu (AuthButton); every tool is linked from
 * the footer; language and theme switches are in the footer too.
 */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLang } from "@/contexts/LangContext";
import { useAuth } from "@/contexts/AuthContext";
import AuthButton from "@/components/AuthButton";
import NotificationBell from "@/components/NotificationBell";

export default function Navbar() {
  const { t } = useLang();
  const { user } = useAuth();
  const pathname = usePathname();

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");
  const linkClass = (href: string) =>
    `whitespace-nowrap transition-opacity hover:opacity-80 ${isActive(href) ? "text-[#C6F135]" : ""}`;

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#0A0A0A] text-white">
      <nav className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-4 sm:px-10 sm:py-6">
        <Link href="/" className="flex shrink-0 items-center gap-2 sm:gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/cardwiz-icon.svg" alt="" width={42} height={42} className="h-[30px] w-[30px] sm:h-[42px] sm:w-[42px]" />
          <span className="font-anton text-[19px] tracking-[-0.01em] sm:text-[26px]">CardWiz</span>
        </Link>
        <div className="flex items-center gap-3.5 text-[13px] font-semibold sm:gap-9 sm:text-[15px]">
          <Link
            href="/best-credit-cards"
            aria-current={isActive("/best-credit-cards") ? "page" : undefined}
            className={linkClass("/best-credit-cards")}
          >
            {t("nav_best_cards")}
          </Link>
          <Link href="/pricing" aria-current={isActive("/pricing") ? "page" : undefined} className={linkClass("/pricing")}>
            {t("nav_pricing")}
          </Link>
          {user && <NotificationBell />}
          <AuthButton tone="ink" />
        </div>
      </nav>
    </header>
  );
}
