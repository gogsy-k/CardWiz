import type { Metadata } from "next";
import Link from "next/link";
import LoungeCheckerClient from "@/components/LoungeCheckerClient";

export const metadata: Metadata = {
  title: "Airport Lounge Spend Criteria Checker India (2026 Rules)",
  description:
    "Check 2026 airport lounge quarterly spend requirements for HDFC Regalia Gold, Millennia, ICICI Coral/Sapphiro, Axis, SBI, and Scapia before reaching the airport.",
  alternates: { canonical: "/lounge-checker" },
};

const FAQS = [
  {
    q: "What is the 2026 lounge spend limit on ICICI and Axis credit cards?",
    a: "ICICI Sapphiro, Coral, and Rubyx cards require ₹75,000 spend in the preceding calendar quarter to unlock next-quarter domestic lounge access. Flipkart Axis and Axis ACE require ₹50,000 spend across the prior 3 calendar months.",
  },
  {
    q: "Which Indian credit cards have zero quarterly spend lock for airport lounges?",
    a: "HDFC Regalia Gold (12 domestic + 6 international visits/year), HDFC Infinia (unlimited), AU Bank Vetta (4/quarter), and Axis Atlas (tier-based) do not enforce the ₹50k–₹75k quarterly spend lock. Scapia Federal unlocks unlimited domestic lounges from ₹20,000 spend in the preceding billing cycle.",
  },
];

export default function LoungeCheckerPage() {
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />

      <nav className="text-xs text-muted">
        <Link href="/" className="hover:text-subtle">Home</Link> ·{" "}
        <span className="text-subtle">Airport Lounge Checker</span>
      </nav>

      <h1 className="mt-3 text-3xl font-black sm:text-4xl">
        2026 <span className="text-accent">Airport Lounge</span> Spend Checker
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-subtle">
        Check before your flight whether your credit card meets its quarterly spend threshold or will be declined at the lounge gate.
      </p>

      <div className="mt-8">
        <LoungeCheckerClient />
      </div>

      <section className="mt-12 space-y-3">
        <h2 className="text-xl font-extrabold">Frequently Asked Questions</h2>
        {FAQS.map((f) => (
          <div key={f.q} className="rounded-2xl border border-border bg-surface2 p-5">
            <h3 className="font-bold">{f.q}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-subtle">{f.a}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
