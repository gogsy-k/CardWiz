"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function NotFound() {
  useEffect(() => {
    // Fix malformed query paths from email alerts (e.g. /best-card-for/upi&source=alertsmail)
    const p = window.location.pathname;
    const ampIdx = p.indexOf("&");
    if (ampIdx > 0) {
      const cleanPath = p.slice(0, ampIdx);
      const extraQuery = p.slice(ampIdx + 1);
      const existing = window.location.search ? window.location.search.slice(1) : "";
      const joined = [extraQuery, existing].filter(Boolean).join("&");
      window.location.replace(`${cleanPath}${joined ? `?${joined}` : ""}`);
    }
  }, []);

  return (
    <main className="mx-auto max-w-2xl px-6 py-24 text-center">
      <div className="cw-card rounded-3xl p-8 sm:p-12">
        <span className="inline-block rounded-full bg-surface2 px-3 py-1 tabular-nums text-xs font-bold text-muted">
          404 · PAGE NOT FOUND
        </span>
        <h1 className="mt-4 text-3xl font-extrabold text-fg sm:text-4xl">
          We couldn&apos;t find that page
        </h1>
        <p className="mt-3 text-sm text-subtle">
          Jump straight into our free tools to maximize your credit and debit card rewards:
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/audit" className="cw-btn-primary px-5 py-3 text-sm">
            Audit Your Cards Free →
          </Link>
          <Link href="/cards" className="cw-btn-secondary px-5 py-3 text-sm">
            Browse 197+ Cards
          </Link>
          <Link href="/find-my-card" className="cw-btn-secondary px-5 py-3 text-sm">
            Card Finder Quiz
          </Link>
        </div>
      </div>
    </main>
  );
}
