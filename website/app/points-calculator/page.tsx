import type { Metadata } from "next";
import Link from "next/link";
import PointsCalcClient from "@/components/PointsCalcClient";

export const metadata: Metadata = {
  title: "Credit Card Reward Points to Rupees (₹) Value Calculator India (2026)",
  description:
    "Convert HDFC Infinia/Regalia points, Axis EDGE Miles, Amex MR, Tata NeuCoins, and SBI Reward Points into exact INR (₹) value across cash, SmartBuy, and airline transfers.",
  alternates: { canonical: "/points-calculator" },
};

const FAQS = [
  {
    q: "What is the ₹ value of 1 HDFC Reward Point?",
    a: "Redeemed as statement cash, Regalia Gold pays ₹0.20/pt and Infinia pays ₹0.30/pt. On SmartBuy flights/hotels or 1:1 airline partners, Regalia Gold yields ₹0.50+/pt and Infinia yields ₹1.00+/pt.",
  },
  {
    q: "How do you get the highest value from Axis EDGE Miles?",
    a: "Transferring Axis Atlas EDGE Miles at 1:2 to Accor Live Limitless unlocks ~₹3.60+ value per EDGE Mile on hotel stays—18x higher than ₹0.20 statement credit.",
  },
];

export default function PointsCalculatorPage() {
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
        <span className="text-subtle">Points to ₹ Calculator</span>
      </nav>

      <h1 className="mt-3 text-3xl font-black sm:text-4xl">
        Reward Points to <span className="text-accent">True ₹ Value</span> Calculator
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-subtle">
        Stop losing 60–80% of your points by cashing them out on statements. Compare the exact INR value of your HDFC, Axis, Amex, SBI, or NeuCoins across every redemption route.
      </p>

      <div className="mt-8">
        <PointsCalcClient />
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
