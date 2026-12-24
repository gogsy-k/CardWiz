"use client";

/*
 * Site menu, "Ink and lime" (Dec 2026): one ink header on every page with the full menu
 * (Statement check, Best cards, Cards, Compare, Tools, Pricing), language and theme switches,
 * sign-in and Add to Chrome. Phones get the same items in a drawer.
 */

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, X, ArrowUpRight, ChevronDown } from "lucide-react";
import { track } from "@/lib/analytics";
import { useLang } from "@/contexts/LangContext";
import { useAuth } from "@/contexts/AuthContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import ThemeToggle from "@/components/ThemeToggle";
import AuthButton from "@/components/AuthButton";
import NotificationBell from "@/components/NotificationBell";
import { EXTENSION_PUBLISHED, CHROME_STORE_URL, INSTALL_CTA_KEY } from "@/lib/constants";

const NAV_CTA_HREF = EXTENSION_PUBLISHED ? CHROME_STORE_URL : "/#notify";

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const { t } = useLang();
  const { user } = useAuth();
  const pathname = usePathname();

  // Close the phone drawer and the Tools menu when the page changes.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(false);
    setToolsOpen(false);
  }, [pathname]);

  // Primary menu: the money path (statement check -> best card -> Apply) first.
  const links: { href: string; key?: string; label?: string }[] = [
    { href: "/statement-check", label: "Statement check" },
    { href: "/best-credit-cards", key: "nav_best_cards" },
    { href: "/cards", key: "nav_cards" },
    { href: "/compare", label: "Compare" },
  ];
  // Everything else lives under Tools.
  const tools: { href: string; label: string; sub: string }[] = [
    { href: "/which-card", label: "Which card should I use?", sub: "Pick the shop and amount" },
    { href: "/find-my-card", label: "Card finder quiz", sub: "8 questions, 2 minutes" },
    { href: "/audit", label: "Wallet audit", sub: "Type your spends, see missed ₹" },
    { href: "/lounge-checker", label: "Lounge checker", sub: "Spend rules for 2026" },
    { href: "/points-calculator", label: "Points to ₹ calculator", sub: "What your points are worth" },
    { href: "/offers", label: "Bank offers", sub: "Live instant discounts" },
    { href: "/card-changes", label: "Card changes", sub: "Devaluations and new rules" },
    { href: "/ai", label: "Ask CardWiz AI", sub: "Any card question" },
  ];
  const mobileLinks = [...links, { href: "/pricing", key: "nav_pricing" }];

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");
  const label = (l: { key?: string; label?: string }) => (l.key ? t(l.key) : l.label);
  const deskLink = (active: boolean) =>
    `whitespace-nowrap rounded-full px-3 py-1.5 text-[14px] font-semibold leading-5 transition-colors ${
      active ? "text-[#C6F135]" : "text-white/85 hover:bg-white/10 hover:text-white"
    }`;
  const drawerLink = (active: boolean) =>
    `rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
      active ? "bg-[#C6F135] text-[#0A0A0A]" : "border border-white/15 text-white hover:border-white/40"
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#0A0A0A] text-white">
      <nav className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-3.5 sm:px-8 xl:py-5">
        <Link href="/" className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/cardwiz-icon.svg" alt="" width={38} height={38} className="h-[30px] w-[30px] sm:h-[36px] sm:w-[36px]" />
          <span className="font-anton text-[20px] leading-none tracking-[0.005em] sm:text-[24px]">CardWiz</span>
        </Link>

        {/* Desktop menu */}
        <div className="hidden items-center gap-0.5 xl:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={isActive(l.href) ? "page" : undefined}
              className={deskLink(isActive(l.href))}
            >
              {label(l)}
            </Link>
          ))}
          <div className="relative" onMouseEnter={() => setToolsOpen(true)} onMouseLeave={() => setToolsOpen(false)}>
            <button
              type="button"
              onClick={() => setToolsOpen((v) => !v)}
              aria-expanded={toolsOpen}
              className={`flex items-center gap-1 ${deskLink(tools.some((x) => isActive(x.href)))}`}
            >
              Tools <ChevronDown className={`h-3.5 w-3.5 transition-transform ${toolsOpen ? "rotate-180" : ""}`} />
            </button>
            {toolsOpen && (
              <div className="absolute left-1/2 top-full z-50 w-[30rem] -translate-x-1/2 pt-2">
                <div className="grid grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-[#141414] p-2 shadow-2xl">
                  {tools.map((x) => (
                    <Link
                      key={x.href}
                      href={x.href}
                      onClick={() => setToolsOpen(false)}
                      className={`rounded-xl px-3 py-2.5 transition-colors hover:bg-white/10 ${isActive(x.href) ? "bg-white/10" : ""}`}
                    >
                      <div className={`text-[14px] font-semibold ${isActive(x.href) ? "text-[#C6F135]" : "text-white"}`}>{x.label}</div>
                      <div className="mt-0.5 text-[12px] text-white/55">{x.sub}</div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
          <Link
            href="/pricing"
            aria-current={isActive("/pricing") ? "page" : undefined}
            className={deskLink(isActive("/pricing"))}
          >
            {t("nav_pricing")}
          </Link>
        </div>

        {/* Desktop right side */}
        <div className="hidden shrink-0 items-center gap-2.5 xl:flex">
          <LanguageSwitcher compact tone="ink" />
          <ThemeToggle tone="ink" />
          {user && <NotificationBell />}
          <AuthButton tone="ink" />
          <Link
            href={NAV_CTA_HREF}
            target={EXTENSION_PUBLISHED ? "_blank" : undefined}
            onClick={() => track("install_click", { location: "navbar_desktop", path: pathname })}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#C6F135] px-4 py-2 text-[14px] font-bold leading-5 text-[#0A0A0A] transition-colors hover:bg-[#B4E01C]"
          >
            <span>Add to Chrome</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Phone and tablet */}
        <div className="flex shrink-0 items-center gap-2.5 xl:hidden">
          {user && <NotificationBell />}
          <AuthButton tone="ink" />
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:border-white/50"
            aria-label="Menu"
            aria-expanded={open}
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </nav>

      {/* Phone drawer */}
      {open && (
        <div className="max-h-[calc(100dvh-64px)] overflow-y-auto border-t border-white/10 bg-[#0A0A0A] px-5 pb-5 pt-4 xl:hidden">
          <div className="grid grid-cols-2 gap-1.5">
            {mobileLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                aria-current={isActive(l.href) ? "page" : undefined}
                className={drawerLink(isActive(l.href))}
              >
                {label(l)}
              </Link>
            ))}
          </div>
          <div className="mt-4 text-xs font-semibold uppercase tracking-[0.08em] text-white/50">Tools</div>
          <div className="mt-1.5 grid grid-cols-2 gap-1.5">
            {tools.map((x) => (
              <Link
                key={x.href}
                href={x.href}
                onClick={() => setOpen(false)}
                aria-current={isActive(x.href) ? "page" : undefined}
                className={drawerLink(isActive(x.href))}
              >
                {x.label}
              </Link>
            ))}
          </div>
          {user && (
            <Link
              href="/account"
              onClick={() => setOpen(false)}
              className="mt-3 block rounded-xl border border-white/15 px-3 py-2.5 text-sm font-semibold text-white"
            >
              {t("nav_account")}
            </Link>
          )}
          {user?.isAdmin && (
            <Link
              href="/admin"
              onClick={() => setOpen(false)}
              className="mt-1.5 block rounded-xl border border-[#C6F135]/40 px-3 py-2.5 text-sm font-bold text-[#C6F135]"
            >
              {t("nav_admin")}
            </Link>
          )}
          <div className="mt-4 flex flex-col gap-3 border-t border-white/10 pt-4">
            <div className="flex items-center justify-between">
              <LanguageSwitcher compact tone="ink" />
              <ThemeToggle tone="ink" />
            </div>
            <Link
              href={NAV_CTA_HREF}
              target={EXTENSION_PUBLISHED ? "_blank" : undefined}
              onClick={() => {
                track("install_click", { location: "navbar_mobile", path: pathname });
                setOpen(false);
              }}
              className="flex w-full items-center justify-center rounded-full bg-[#C6F135] px-4 py-3 text-[15px] font-bold text-[#0A0A0A] transition-colors hover:bg-[#B4E01C]"
            >
              {t(INSTALL_CTA_KEY)}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
