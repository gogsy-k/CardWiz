"use client";

import Link from "next/link";
import { useLang } from "@/contexts/LangContext";
import { ArrowRight, Compass } from "lucide-react";

export default function QuizTeaser() {
  const { t } = useLang();

  return (
    <section className="mx-auto max-w-7xl px-6 pb-4">
      <div className="cw-card relative overflow-hidden rounded-3xl p-8 sm:p-10">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-accent/5 blur-3xl" />
        <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/20 bg-accent/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-accent">
              <Compass className="h-3.5 w-3.5" /> Personalized Recommendation
            </span>
            <h2 className="mt-3 text-2xl font-extrabold text-fg sm:text-3xl">{t("quiz_teaser_title")}</h2>
            <p className="mt-2 text-sm leading-relaxed text-subtle">
              {t("quiz_teaser_sub")}
            </p>
          </div>
          <Link href="/find-my-card" className="cw-btn-primary shrink-0 px-6 py-3.5 text-sm">
            <span>{t("quiz_teaser_cta").replace(" →", "")}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
