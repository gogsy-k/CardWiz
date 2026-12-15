"use client";

import Link from "next/link";
import { partnerOffers } from "@/lib/affiliate";
import { useLang } from "@/contexts/LangContext";
import ApplyLink from "@/components/ApplyLink";
import BankLogo from "@/components/BankLogo";

/**
 * "Partner offers" — cards CardWiz earns a commission on, in their own clearly
 * labelled box. Never mixed into (or reordering) the spend-based rankings.
 */
export default function PartnerOffers({
  placement,
  exclude = [],
  className = "",
}: {
  placement: string;
  exclude?: string[];
  className?: string;
}) {
  const { t } = useLang();
  const offers = partnerOffers(exclude);
  if (offers.length === 0) return null;

  return (
    <section
      aria-label={t("po_title")}
      className={`rounded-2xl border border-border bg-surface p-4 sm:p-5 ${className}`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="text-sm font-extrabold uppercase tracking-wide text-fg">{t("po_title")}</h2>
        <p className="text-xs text-muted">
          {t("po_note")}{" "}
          <Link href="/how-we-make-money" className="font-semibold text-accent hover:underline">
            {t("po_how")}
          </Link>
        </p>
      </div>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {offers.map((o) => (
          <li
            key={o.cardId}
            className="flex flex-col rounded-xl border border-border bg-surface2 p-3.5"
          >
            <div className="flex items-center gap-2.5">
              <BankLogo bank={o.bank} name={o.name} size={32} />
              <Link
                href={`/cards/${o.cardId}`}
                className="text-sm font-extrabold leading-snug text-fg hover:text-accent"
              >
                {o.name}
              </Link>
            </div>
            <p className="mt-2 text-sm text-subtle">{o.headline}</p>
            <p className="mt-1 text-xs text-muted">{o.fee}</p>
            <div className="mt-3 flex items-center gap-3 pt-0.5 sm:mt-auto">
              <ApplyLink
                bank={o.bank}
                cardId={o.cardId}
                placement={`partner_${placement}`}
                className="rounded-lg bg-accent px-3.5 py-1.5 text-xs font-bold text-onaccent hover:bg-blue"
              />
              <Link href={`/cards/${o.cardId}`} className="text-xs font-bold text-accent hover:underline">
                {t("po_details")}
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
