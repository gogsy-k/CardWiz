"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { track } from "@/lib/analytics";
import { Menu, X, ArrowUpRight } from "lucide-react";
import BrandMark from "@/components/BrandMark";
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
  const [scrolled, setScrolled] = useState(false);
  const { t } = useLang();
  const { user } = useAuth();
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links: { href: string; key?: string; label?: string }[] = [
    { href: "/which-card", label: "Which card?" },
    { href: "/cards", key: "nav_cards" },
    { href: "/audit", label: "Audit" },
    { href: "/lounge-checker", label: "Lounges" },
    { href: "/compare", label: "Compare" },
    { href: "/find-my-card", label: "Card Finder" },
    { href: "/ai", key: "nav_ai" },
    { href: "/offers", key: "nav_offers" },
    { href: "/pricing", key: "nav_pricing" },
  ];

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");

  return (
    <header
      className={`sticky top-0 z-50 border-b backdrop-blur-xl transition-all duration-200 ${
        scrolled
          ? "border-border bg-bg/95 shadow-[0_4px_20px_-10px_rgba(15,23,42,0.12)]"
          : "border-border/70 bg-bg/85"
      }`}
    >
      <nav className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3 sm:px-6">
        {/* Wordmark */}
        <Link href="/" className="flex shrink-0 items-center gap-2.5 text-lg font-extrabold tracking-tight text-fg">
          <BrandMark className="h-7 w-7" size={28} />
          <span className="flex items-baseline gap-1">
            <span>CardWiz</span>
            <span className="hidden rounded bg-surface2 px-1.5 py-0.5 font-mono text-[10px] font-bold text-muted sm:inline">
              IN
            </span>
          </span>
        </Link>

        {/* Clean Desktop Navigation */}
        <div className="hidden items-center gap-1 lg:flex">
          {links.map((l) => {
            const active = isActive(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-full px-3 py-1.5 text-[13px] transition-colors ${
                  active
                    ? "bg-surface font-bold text-fg shadow-xs ring-1 ring-border"
                    : "font-medium text-subtle hover:bg-surface2/80 hover:text-fg"
                }`}
              >
                {l.key ? t(l.key) : l.label}
              </Link>
            );
          })}
        </div>

        {/* Right Actions */}
        <div className="hidden shrink-0 items-center gap-2 lg:flex">
          <LanguageSwitcher compact />
          <ThemeToggle />
          <NotificationBell />
          <AuthButton />
          <Link
            href={NAV_CTA_HREF}
            target={EXTENSION_PUBLISHED ? "_blank" : undefined}
            onClick={() => track("install_click", { location: "navbar_desktop", path: pathname })}
            className="cw-btn-primary px-4 py-2 text-xs"
          >
            <span>Add to Chrome</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Mobile cluster */}
        <div className="flex shrink-0 items-center gap-2 lg:hidden">
          <NotificationBell />
          <AuthButton />
          <button
            onClick={() => setOpen((v) => !v)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface text-fg transition-colors hover:border-fg/40"
            aria-label="Menu"
            aria-expanded={open}
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </nav>

      {/* Mobile Drawer */}
      {open && (
        <div className="flex flex-col gap-1 border-t border-border bg-surface px-5 py-4 lg:hidden">
          <div className="grid grid-cols-2 gap-1.5">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                aria-current={isActive(l.href) ? "page" : undefined}
                className={`rounded-xl px-3 py-2.5 text-sm transition-colors ${
                  isActive(l.href)
                    ? "bg-obsidian font-bold text-white"
                    : "border border-border/70 bg-bg font-medium text-fg hover:border-fg/30"
                }`}
              >
                {l.key ? t(l.key) : l.label}
              </Link>
            ))}
          </div>
          {user && (
            <Link
              href="/account"
              onClick={() => setOpen(false)}
              className="mt-2 rounded-xl border border-border bg-bg px-3 py-2.5 text-sm font-semibold text-fg"
            >
              {t("nav_account")}
            </Link>
          )}
          {user?.isAdmin && (
            <Link
              href="/admin"
              onClick={() => setOpen(false)}
              className="mt-1 rounded-xl border border-pink/30 bg-pink/5 px-3 py-2.5 text-sm font-bold text-pink"
            >
              {t("nav_admin")}
            </Link>
          )}
          <div className="mt-3 flex flex-col gap-3 border-t border-border pt-3">
            <div className="flex items-center justify-between">
              <LanguageSwitcher />
              <ThemeToggle />
            </div>
            <Link
              href={NAV_CTA_HREF}
              target={EXTENSION_PUBLISHED ? "_blank" : undefined}
              onClick={() => {
                track("install_click", { location: "navbar_mobile", path: pathname });
                setOpen(false);
              }}
              className="cw-btn-primary w-full px-4 py-3 text-sm"
            >
              {t(INSTALL_CTA_KEY)}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
