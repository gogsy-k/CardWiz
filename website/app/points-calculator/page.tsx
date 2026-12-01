import type { Metadata } from "next";
import Link from "next/link";
import PointsCalcClient from "@/components/PointsCalcClient";

export const metadata: Metadata = {
  title: "Credit Card Reward Points to Rupees (₹) Value Calculator India (2026) · CardWiz",
  description:
    "Convert HDFC Infinia/Regalia points, Axis EDGE Miles, Amex MR, Tata NeuCoins, and SBI Reward Points into exact INR (₹) value across cash, SmartBuy, and airline transfers.",
  alternates: { canonical: "/points-calculator" },
};

const FAQS = [
  {
    q: "HDFC Reward Point ki ₹ value kitni hoti hai?",
    a: "Statement cash par Regalia Gold ₹0.20 aur Infinia ₹0.30 deta hai, jabki SmartBuy flights ya 1:1 AirMiles transfer par Regalia Gold ₹0.50 aur Infinia ₹1.00+ per point value deta hai.",
  },
  {
    q: "Axis EDGE Miles ki sabse high value kaise milti hai?",
    a: "Axis Atlas par 1 EDGE Mile = 2 Accor ALL Points milte hain (~₹3.60 value per EDGE Mile), jo statement cashback (₹0.20) se 18x zyada hai.",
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
        Bank points cash mein redeem karke 60–80% value mat khona. Apne HDFC, Axis, Amex, SBI ya NeuCoins ka exact INR value compare karo.
      </p>

      <div className="mt-8">
        <PointsCalcClient />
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
