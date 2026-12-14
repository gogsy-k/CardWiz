"use client";

import { track } from "@/lib/analytics";
import { useLang } from "@/contexts/LangContext";
import { SHOP_LINKS } from "@/lib/affiliate";
import { ArrowUpRight } from "lucide-react";

export default function ShopAndEarn() {
  const { t } = useLang();

  return (
    <section className="mx-auto max-w-7xl px-6 pb-20">
      <div className="cw-card rounded-3xl p-6 sm:p-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-green">Verified Partner Stores</span>
            <h2 className="mt-1 text-2xl font-extrabold text-fg">{t("shop_h")}</h2>
            <p className="mt-1 max-w-xl text-sm text-subtle">{t("shop_sub")}</p>
          </div>
        </div>

        <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {SHOP_LINKS.map((s) => (
            <a
              key={s.name}
              href={s.url}
              target="_blank"
              rel="sponsored noopener noreferrer"
              onClick={() => track("shop_earn_click", { merchant: s.name })}
              className="group flex items-center gap-2 rounded-2xl border border-border bg-bg px-3.5 py-3 text-xs font-bold text-fg transition-all hover:border-obsidian hover:bg-surface sm:px-4 sm:text-sm"
            >
              <span aria-hidden className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-obsidian text-[11px] font-black text-white">{s.name.charAt(0)}</span>
              <span className="truncate">{s.name}</span>
              <ArrowUpRight className="ml-auto h-3.5 w-3.5 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-fg" />
            </a>
          ))}
        </div>

        <p className="mt-5 text-xs text-muted">{t("shop_disclosure")}</p>
      </div>
    </section>
  );
}
