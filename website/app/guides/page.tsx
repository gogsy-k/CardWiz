import type { Metadata } from "next";
import Link from "next/link";
import { GUIDES } from "@/lib/guides";

export const metadata: Metadata = {
  title: "Credit Card Guides for India",
  description:
    "Plain answers to common credit card questions in India: raising your limit, closing a card, the minimum amount due and redeeming reward points, with the RBI rules that apply.",
  alternates: { canonical: "/guides" },
};

export default function GuidesIndex() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-14">
      <span className="text-[11px] font-bold uppercase tracking-wider text-muted">Guides</span>
      <h1 className="mt-1.5 text-3xl font-extrabold text-fg sm:text-4xl">Credit card guides</h1>
      <p className="mt-3 text-base leading-relaxed text-subtle">
        Short, plain answers to the credit card questions people in India ask most, with the RBI rules that apply.
      </p>
      <ul className="mt-8 space-y-3">
        {GUIDES.map((g) => (
          <li key={g.slug}>
            <Link
              href={`/guides/${g.slug}`}
              className="block rounded-2xl border border-border bg-surface2 p-4 transition-colors hover:border-accent"
            >
              <div className="font-bold text-fg">{g.short}</div>
              <div className="mt-1 text-sm text-subtle">{g.description}</div>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-8 text-sm text-subtle">
        More news and RBI updates are on <Link href="/news" className="underline hover:text-fg">CardWiz News</Link>.
      </p>
    </div>
  );
}
