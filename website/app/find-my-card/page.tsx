import type { Metadata } from "next";
import Link from "next/link";
import CardQuiz from "@/components/CardQuiz";
import JsonLd from "@/components/JsonLd";

export const metadata: Metadata = {
  title: "Best Credit Card Finder Quiz India (2026)",
  description:
    "Answer 8 quick questions to find the best Indian credit card for your exact spending. Privacy-first — your answers never leave your browser.",
  alternates: { canonical: "/find-my-card" },
};

const FAQS = [
  {
    q: "How does the CardWiz Best Card Finder work?",
    a: "It matches your top spending categories, monthly spend, fee preference, and travel habits against 195+ verified Indian credit and debit cards directly in your browser.",
  },
  {
    q: "Is my financial data uploaded anywhere?",
    a: "No. Your quiz answers never leave your browser — CardWiz only fetches the public card catalog and runs the scoring locally.",
  },
];

export default function FindMyCardPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-10 sm:py-14">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQS.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://cardwiz.in/" },
            { "@type": "ListItem", position: 2, name: "Best Card Finder", item: "https://cardwiz.in/find-my-card" },
          ],
        }}
      />
      <nav className="text-xs text-muted">
        <Link href="/" className="hover:text-subtle">Home</Link> ·{" "}
        <span className="text-subtle">Best Card Finder</span>
      </nav>
      <div className="mt-3 mb-8 text-center">
        <h1 className="text-3xl font-black sm:text-4xl">
          Find Your <span className="text-accent">Best Credit Card</span> in 2 Minutes
        </h1>
        <p className="mt-2 text-sm text-subtle">
          8 quick questions scored across 195+ Indian cards — zero login, privacy-first.
        </p>
      </div>
      <CardQuiz />
    </div>
  );
}
