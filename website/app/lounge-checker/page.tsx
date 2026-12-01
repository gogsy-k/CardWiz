import type { Metadata } from "next";
import Link from "next/link";
import LoungeCheckerClient from "@/components/LoungeCheckerClient";

export const metadata: Metadata = {
  title: "Airport Lounge Spend Criteria Checker India (2026 Rules) · CardWiz",
  description:
    "Check 2026 airport lounge quarterly spend requirements for HDFC Regalia Gold, Millennia, ICICI Coral/Sapphiro, Axis, SBI, and Scapia before reaching the airport.",
  alternates: { canonical: "/lounge-checker" },
};

const FAQS = [
  {
    q: "ICICI aur Axis credit cards pe 2026 lounge spend limit kya hai?",
    a: "ICICI Sapphiro/Coral/Rubyx cards par pichle calendar quarter mein ₹75,000 spend zaroori hai. Axis Flipkart aur ACE cards par pichle 3 months mein ₹50,000 spend requirement hai.",
  },
  {
    q: "Kaunse credit cards mein zero spend requirement lounge access milta hai?",
    a: "HDFC Regalia Gold (12 domestic + 6 international/yr), HDFC Infinia (unlimited), aur Axis Atlas (tier milestones) par ₹50k–₹75k quarterly spend lock nahi hota. Scapia Federal sirf ₹10k monthly spend par unlimited domestic lounges deta hai.",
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
        Flight se pehle check karo ki aapke card par quarter spend criteria poora hua ya lounge gate par decline hoga.
      </p>

      <div className="mt-8">
        <LoungeCheckerClient />
      </div>

      <section className="mt-12 space-y-3">
        <h2 className="text-xl font-extrabold">FAQs</h2>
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
